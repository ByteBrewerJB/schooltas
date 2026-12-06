# School-menu: starten, stoppen, openen en deployen. De knoppen komen uit tools\menu.json,
# dus een nieuwe knop = één regel erbij. Wordt geopend via "School.vbs" (zonder zwart venster).
#   actie "start" / "stop"  lokale server (node server.js) starten of stoppen
#   actie "open"            url (of bestand) openen; {lokaleUrl}, {serverUrl} en {configBestand}
#                           worden ingevuld uit config\school.config.json
#   actie "taak"            commando in de repo-map draaien en de uitvoer hieronder tonen
#                           (optioneel "bevestig": eerst een ja/nee-vraag)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$Repo = Split-Path -Parent $PSScriptRoot
$ConfigBestand = Join-Path $Repo 'config\school.config.json'
if (-not (Test-Path $ConfigBestand)) {
  [void][System.Windows.Forms.MessageBox]::Show(
    "De configuratie ontbreekt:`n$ConfigBestand`n`nKopieer config\school.config.example.json naar school.config.json en vul je eigen waarden in.",
    'School', 'OK', 'Warning')
  exit 1
}
$Config = Get-Content -Raw -Encoding UTF8 $ConfigBestand | ConvertFrom-Json
$Poort = if ($Config.lokaal.poort) { $Config.lokaal.poort } else { 8800 }
$Waarden = @{
  lokaleUrl     = "http://localhost:$Poort/"
  serverUrl     = "https://$($Config.web.domein)/"
  configBestand = $ConfigBestand
}
function Expand-Waarden([string]$tekst) {
  foreach ($k in $Waarden.Keys) { $tekst = $tekst.Replace("{$k}", [string]$Waarden[$k]) }
  $tekst
}
$Items = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'menu.json') | ConvertFrom-Json
$ServerJs = Join-Path $Repo 'server.js'
$Titel = if ($Config.site.titel) { $Config.site.titel } else { 'School' }

function Get-LokaleServer {
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($ServerJs) }
}
function Start-LokaleServer {
  if (Get-LokaleServer) { return "Lokale server draait al op $($Waarden.lokaleUrl)" }
  $data = Join-Path $Repo 'data'
  New-Item -ItemType Directory -Force $data | Out-Null
  $log = Join-Path $data 'server.log'
  Start-Process -FilePath 'cmd.exe' -WorkingDirectory $Repo -WindowStyle Hidden `
    -ArgumentList "/c node `"$ServerJs`" >> `"$log`" 2>&1"
  Start-Sleep -Milliseconds 1500
  if (Get-LokaleServer) { "Lokale server gestart: $($Waarden.lokaleUrl)" } else { "Starten lukte niet, kijk in $log" }
}
function Stop-LokaleServer {
  $p = @(Get-LokaleServer)
  if (-not $p) { return 'Lokale server was al gestopt.' }
  $p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  'Lokale server gestopt.'
}

$form = New-Object System.Windows.Forms.Form
$form.Text = $Titel
$form.StartPosition = 'CenterScreen'
$form.Size = New-Object System.Drawing.Size(760, 560)
$form.MinimumSize = New-Object System.Drawing.Size(560, 420)
$form.BackColor = [System.Drawing.Color]::FromArgb(246, 243, 255)
$ico = Join-Path $PSScriptRoot 'school.ico'
if (Test-Path $ico) { $form.Icon = New-Object System.Drawing.Icon($ico) }

$titel = New-Object System.Windows.Forms.Label
$titel.Text = $Titel
$titel.Font = New-Object System.Drawing.Font('Segoe UI', 20, [System.Drawing.FontStyle]::Bold)
$titel.ForeColor = [System.Drawing.Color]::FromArgb(123, 97, 255)
$titel.AutoSize = $true
$titel.Location = New-Object System.Drawing.Point(16, 10)
$form.Controls.Add($titel)

$status = New-Object System.Windows.Forms.Label
$status.AutoSize = $true
$status.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$status.Location = New-Object System.Drawing.Point(20, 52)
$form.Controls.Add($status)

$knoppen = New-Object System.Windows.Forms.FlowLayoutPanel
$knoppen.Location = New-Object System.Drawing.Point(14, 80)
$knoppen.Size = New-Object System.Drawing.Size(720, 140)
$knoppen.Anchor = 'Top, Left, Right'
$form.Controls.Add($knoppen)

$uitvoer = New-Object System.Windows.Forms.TextBox
$uitvoer.Multiline = $true
$uitvoer.ReadOnly = $true
$uitvoer.ScrollBars = 'Vertical'
$uitvoer.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$uitvoer.BackColor = [System.Drawing.Color]::White
$uitvoer.Location = New-Object System.Drawing.Point(16, 228)
$uitvoer.Size = New-Object System.Drawing.Size(712, 280)
$uitvoer.Anchor = 'Top, Bottom, Left, Right'
$form.Controls.Add($uitvoer)

function Write-Uitvoer([string]$tekst) {
  $uitvoer.AppendText(($tekst -replace "`r?`n", "`r`n") + "`r`n")
}
function Update-Status {
  $lokaal = if (Get-LokaleServer) { "draait ($($Waarden.lokaleUrl))" } else { 'gestopt' }
  $commit = (& git -C $Repo log -1 --format='%h %s' 2>$null)
  $status.Text = "Lokaal: $lokaal     Laatste commit: $commit"
}

$script:taak = $null
$script:lezen = $null
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 150
$timer.Add_Tick({
  if (-not $script:taak) { return }
  while ($script:lezen -and $script:lezen.IsCompleted) {
    $regel = $script:lezen.Result
    if ($null -eq $regel) { $script:lezen = $null; break }
    Write-Uitvoer $regel
    $script:lezen = $script:taak.StandardOutput.ReadLineAsync()
  }
  if (-not $script:lezen -and $script:taak.HasExited) {
    Write-Uitvoer ("--- klaar (code {0}) ---" -f $script:taak.ExitCode)
    $script:taak = $null
    $knoppen.Enabled = $true
    Update-Status
  }
})
$timer.Start()

function Start-Taak([string]$commando) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'cmd.exe'
  $psi.Arguments = "/c $commando 2>&1"
  $psi.WorkingDirectory = $Repo
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
  $psi.EnvironmentVariables['PYTHONIOENCODING'] = 'utf-8'
  $psi.EnvironmentVariables['PYTHONUNBUFFERED'] = '1'
  $uitvoer.Clear()
  Write-Uitvoer "> $commando"
  $knoppen.Enabled = $false
  $script:taak = [System.Diagnostics.Process]::Start($psi)
  $script:lezen = $script:taak.StandardOutput.ReadLineAsync()
}

foreach ($item in $Items) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = Expand-Waarden $item.tekst
  $b.Size = New-Object System.Drawing.Size(230, 40)
  $b.Font = New-Object System.Drawing.Font('Segoe UI', 10.5)
  $b.FlatStyle = 'Flat'
  $b.BackColor = if ($item.actie -eq 'taak') { [System.Drawing.Color]::FromArgb(255, 216, 77) } else { [System.Drawing.Color]::White }
  $b.Tag = $item
  $b.Add_Click({
    param($sender)
    $i = $sender.Tag
    try {
      switch ($i.actie) {
        'start' { Write-Uitvoer (Start-LokaleServer) }
        'stop'  { Write-Uitvoer (Stop-LokaleServer) }
        'open'  { $u = Expand-Waarden $i.url; Start-Process $u; Write-Uitvoer "Geopend: $u" }
        'taak'  {
          if ($i.bevestig) {
            $ok = [System.Windows.Forms.MessageBox]::Show((Expand-Waarden $i.bevestig), $Titel, 'YesNo', 'Question')
            if ($ok -ne 'Yes') { Write-Uitvoer 'Niet gedaan.'; return }
          }
          Start-Taak (Expand-Waarden $i.commando)
        }
        default { Write-Uitvoer "Onbekende actie: $($i.actie)" }
      }
    } catch { Write-Uitvoer "Fout: $($_.Exception.Message)" }
    Update-Status
  })
  $knoppen.Controls.Add($b)
}

Update-Status
Write-Uitvoer 'Kies hierboven wat je wilt doen.'
[void]$form.ShowDialog()
