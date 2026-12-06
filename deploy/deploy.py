"""Zet de huidige Git-versie van School op de server.

    python deploy/deploy.py --dry-run    alleen controleren, niets veranderen
    python deploy/deploy.py              deployen (vraagt eerst om bevestiging)
    python deploy/deploy.py --ja         deployen zonder vraag (gebruikt door het School-menu)

Alle server-gegevens komen uit config/school.config.json (zie de .example.json).
Stappen: controles (ook de publiek-check) -> code uploaden -> image <naam>:<commit> bouwen
-> back-up van de datamap -> Portainer-stack naar de nieuwe image -> controleren.
Gaat er na het wisselen iets mis, dan gaat de stack automatisch terug naar de vorige image
en de data terug naar de back-up. Logboek: deploy/runs/<tijd>-<commit>.log (niet in Git).
"""
import argparse
import datetime
import json
import re
import ssl
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import schoolconfig  # noqa: E402
import servertoegang as srv  # noqa: E402

REPO = Path(__file__).resolve().parents[1]
WACHTEN_SEC = 150
NU = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
RUNS = REPO / 'deploy' / 'runs'
_logbestand = None


def log(regel=''):
    print(regel, flush=True)
    if _logbestand:
        with open(_logbestand, 'a', encoding='utf-8') as f:
            f.write(regel + '\n')


class Stop(Exception):
    pass


def git(*args):
    return subprocess.run(['git', *args], cwd=REPO, capture_output=True, text=True, check=True).stdout.strip()


def op_server(script, *, sudo=True, variabelen=None, timeout=300, stap=''):
    code, uit = srv.python_op_server(script, sudo=sudo, variabelen=variabelen, timeout=timeout)
    for r in uit.strip().splitlines():
        log('    ' + r)
    if code:
        raise Stop(f'{stap} mislukt op de server (code {code})')
    return uit


def http(url, timeout=10):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'Cache-Control': 'no-cache'}),
                                    timeout=timeout, context=ssl.create_default_context()) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b''
    except Exception as e:  # noqa: BLE001
        return 0, str(e).encode()


def compose_voor_portainer():
    tekst = (REPO / 'deploy' / 'docker-compose.yml').read_text(encoding='utf-8')
    tekst = re.sub(r'    build:\n      context: \.\.\n      dockerfile: Dockerfile\n', '', tekst)
    if 'build:' in tekst:
        raise Stop('Kon het build-blok niet uit deploy/docker-compose.yml halen')
    return tekst


# ---------- scripts die op de server draaien (python3, als root via sudo) ----------
# Ze krijgen hun paden en namen als variabelen mee (stdin), niets is hier vast ingevuld.

SCRIPT_STATUS = r'''
import json, os, shutil, subprocess, glob, sys
v = json.load(sys.stdin); d = v['data']
r = {'data': os.path.isdir(d)}
r['strips'] = len(glob.glob(d + '/**/strips/*.meta.json', recursive=True))
r['vrij_gb'] = round(shutil.disk_usage(os.path.dirname(d) if os.path.isdir(os.path.dirname(d)) else '/').free / 1e9, 1)
r['images'] = subprocess.run(['docker', 'image', 'ls', v['image'], '--format', '{{.Tag}}'], capture_output=True, text=True).stdout.split()
r['backups'] = len(glob.glob(v['backups'] + '/school-*.tar.gz'))
print('STATUS ' + json.dumps(r))
'''

SCRIPT_BOUW = r'''
import json, os, shutil, subprocess, sys
v = json.load(sys.stdin)
src = v['map'] + '/src-' + v['sha']
shutil.rmtree(src, ignore_errors=True); os.makedirs(src)
subprocess.run(['tar', '-xzf', v['archief'], '-C', src], check=True)
p = subprocess.run(['docker', 'build', '-q', '-t', v['image'] + ':' + v['sha'], '-t', v['image'] + ':latest', src], capture_output=True, text=True)
print((p.stdout + p.stderr).strip()[-2000:])
shutil.rmtree(src, ignore_errors=True); os.remove(v['archief'])
sys.exit(p.returncode)
'''

SCRIPT_BACKUP = r'''
import json, glob, os, subprocess, sys, time
v = json.load(sys.stdin)
os.makedirs(v['backups'], mode=0o700, exist_ok=True)
doel = v['backups'] + '/school-' + v['tijd'] + '-voor-' + v['sha'] + '.tar.gz'
# Slaat een kind net een strip op terwijl tar leest, dan meldt tar "file changed as we read it". Dan even wachten
# en opnieuw (tot 5 keer); elke andere fout van tar stopt meteen.
for poging in range(1, 6):
    p = subprocess.run(['tar', '-czf', doel, '-C', os.path.dirname(v['data']), os.path.basename(v['data'])], capture_output=True, text=True)
    if p.returncode == 0: break
    regels = [r for r in p.stderr.splitlines() if r.strip()]
    veranderd = bool(regels) and all('file changed as we read it' in r for r in regels)
    print(p.stderr.strip()[-1000:])
    if not veranderd or poging == 5: raise subprocess.CalledProcessError(p.returncode, p.args, p.stdout, p.stderr)
    print(f'er werd net iets opgeslagen; over 3 seconden opnieuw (poging {poging + 1} van 5)'); time.sleep(3)
os.chmod(doel, 0o600)
n = len(subprocess.run(['tar', '-tzf', doel], capture_output=True, text=True, check=True).stdout.splitlines())
print(f'BACKUP {doel} ({n} items, {os.path.getsize(doel)//1024} KB)')
for f in sorted(glob.glob(v['backups'] + '/school-*.tar.gz'))[:-v['bewaren']]:
    os.remove(f); print('oude back-up weg: ' + os.path.basename(f))
'''

SCRIPT_GEZONDHEID = r'''
import json, subprocess, sys
v = json.load(sys.stdin)
ids = subprocess.run(['docker', 'ps', '-aq', '--filter', 'label=com.docker.compose.project=' + v['project']], capture_output=True, text=True).stdout.split()
uit = []
for i in ids:
    d = json.loads(subprocess.run(['docker', 'inspect', i], capture_output=True, text=True).stdout)[0]
    uit.append({'naam': d['Name'].lstrip('/'), 'image': d['Config']['Image'], 'status': d['State']['Status'],
                'health': (d['State'].get('Health') or {}).get('Status', '')})
print('CONTAINERS ' + json.dumps(uit))
'''

SCRIPT_HERSTEL = r'''
import json, os, subprocess, sys
v = json.load(sys.stdin); d = v['data']
ids = subprocess.run(['docker', 'ps', '-aq', '--filter', 'label=com.docker.compose.project=' + v['project']], capture_output=True, text=True).stdout.split()
for i in ids: subprocess.run(['docker', 'stop', i], check=True)
apart = d + '-mislukt-' + v['tijd']
os.rename(d, apart)
subprocess.run(['tar', '-xzf', v['backup'], '-C', os.path.dirname(d)], check=True)
for i in ids: subprocess.run(['docker', 'start', i], check=True)
print('data teruggezet uit ' + v['backup'] + '; de mislukte data staat apart in ' + apart)
'''


def nieuws_check(vorige_commit):
    """Waarschuwt (stopt niet) als er iets zichtbaars voor de kinderen veranderd is zonder nieuw berichtje
    in apps/nieuws.json. Zichtbaar = het startscherm of de browserkant van een app."""
    try:
        namen = git('diff', '--name-only', f'{vorige_commit}..HEAD').splitlines()
    except Exception:
        log(f'    (nieuws-check overgeslagen: vorige versie {vorige_commit} niet gevonden in Git)')
        return
    zichtbaar = [n for n in namen if n.startswith('start/') or (n.startswith('apps/') and '/public/' in n)]
    if zichtbaar and 'apps/nieuws.json' not in namen:
        log('LET OP: er is iets veranderd dat de kinderen zien, maar er staat geen nieuw berichtje in apps/nieuws.json:')
        for n in zichtbaar[:8]:
            log('    ' + n)
        log('    (zie AGENTS.md, "Wat is er nieuw?". De deploy gaat gewoon door.)')


def main():
    global _logbestand
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    ap = argparse.ArgumentParser(description='Deploy School naar de server')
    ap.add_argument('--dry-run', action='store_true', help='alleen controleren, niets veranderen')
    ap.add_argument('--ja', action='store_true', help='niet om bevestiging vragen')
    args = ap.parse_args()

    c = srv.config()
    S, P, W = c['server'], c['portainer'], c['web']
    RUNS.mkdir(parents=True, exist_ok=True)
    sha = git('rev-parse', '--short=7', 'HEAD')
    _logbestand = RUNS / f'{NU}-{sha}{"-dryrun" if args.dry_run else ""}.log'
    log(f'== School deploy {"(DRY-RUN) " if args.dry_run else ""}{NU}, commit {sha}: {git("log", "-1", "--format=%s")}')
    nieuw = f'{S["imageNaam"]}:{sha}'
    domein, poort = W['domein'], W['hostPoort']
    ctx = {'data': S['dataRoot'], 'backups': S['backupMap'], 'image': S['imageNaam'], 'project': P['stack']}

    # 1. Controles op de laptop
    vuil = git('status', '--porcelain')
    if vuil:
        msg = 'Er zijn nog wijzigingen die niet gecommit zijn; alleen gecommitte code gaat naar de server:\n' + vuil
        if not args.dry_run:
            raise Stop(msg)
        log('LET OP: ' + msg)
    log('-- Publiek-check (geen privégegevens in Git)')
    p = subprocess.run(['node', str(REPO / 'tools' / 'check-publiek.js')], cwd=REPO, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    for r in (p.stdout + p.stderr).strip().splitlines():
        log('    ' + r)
    if p.returncode:
        raise Stop('De publiek-check vond privégegevens in de repo; eerst oplossen')
    log('-- Vertaal-check (alle teksten in locales/, zie docs/vertalen.md)')
    p = subprocess.run(['node', str(REPO / 'tools' / 'check-i18n.js')], cwd=REPO, capture_output=True, text=True,
                       encoding='utf-8', errors='replace')
    for r in (p.stdout + p.stderr).strip().splitlines():
        log('    ' + r)
    if p.returncode:
        raise Stop('De vertaal-check vond ontbrekende sleutels in locales/nl.json (of HTML die er niet mee klopt); eerst oplossen')
    if 'Vaste tekst in de code' in p.stdout:
        log('LET OP: er staat nog vaste tekst in de code (zie hierboven); zet die in locales/nl.json')

    # 2. Huidige stack in Portainer
    log('-- Portainer: huidige stack')
    endpoint = srv.portainer_endpoint()
    stack = next((s for s in srv.portainer('/api/stacks') if s['Name'] == P['stack'] and s['EndpointId'] == endpoint), None)
    if not stack:
        raise Stop(f'Stack "{P["stack"]}" niet gevonden in Portainer (eerste keer: zie docs/DEPLOY.md)')
    oude_env = {e['name']: e['value'] for e in stack.get('Env') or []}
    vorige = oude_env.get('SCHOOL_IMAGE', '?')
    nieuwe_env = schoolconfig.stack_variabelen(c, nieuw)
    log(f'    nu live: {vorige}  ->  nieuw: {nieuw}   (poort {poort}, https://{domein})')
    veranderd = sorted(k for k in nieuwe_env if k != 'SCHOOL_IMAGE' and oude_env.get(k) != nieuwe_env[k])
    if veranderd:
        log('    stackvariabelen die veranderen: ' + ', '.join(veranderd))
    if vorige == nieuw and not veranderd:
        raise Stop(f'{nieuw} is al live. Eerst iets veranderen en committen.')
    nieuws_check(vorige.split(':')[-1])

    # 3. Status van de server
    log('-- Server: status')
    st = json.loads(next(r for r in op_server(SCRIPT_STATUS, variabelen=ctx, stap='Status', timeout=60).splitlines()
                         if r.startswith('STATUS '))[7:])
    log(f'    data aanwezig: {st["data"]}, strips: {st["strips"]}, vrij: {st["vrij_gb"]} GB, '
        f'back-ups: {st["backups"]}, images: {", ".join(st["images"])}')
    if not st['data']:
        raise Stop(f'{S["dataRoot"]} bestaat niet op de server')
    if st['vrij_gb'] < S['minVrijGB']:
        raise Stop(f'Minder dan {S["minVrijGB"]} GB vrij op de server')
    compose = compose_voor_portainer()

    if args.dry_run:
        log('-- DRY-RUN klaar. Bij een echte deploy zou ik:')
        log(f'    1. code van {sha} uploaden en image {nieuw} bouwen')
        log(f'    2. back-up maken in {S["backupMap"]} (laatste {S["backupsBewaren"]} bewaren)')
        log(f'    3. stack "{P["stack"]}" van {vorige} naar {nieuw} zetten')
        log(f'    4. controleren: healthy, /health, https://{domein}/, /api/site, apps achter login, {st["strips"]} strips')
        log(f'    5. bij problemen: terug naar {vorige} en data uit de back-up')
        return 0

    if not args.ja:
        if input(f'{nieuw} live zetten op https://{domein}? Typ ja: ').strip().lower() != 'ja':
            raise Stop('Niet bevestigd, er is niets veranderd')

    # 4. Uploaden en bouwen
    log(f'-- Code uploaden en image {nieuw} bouwen')
    map_ = f'/home/{srv.gebruiker()}/school-deploy'
    with tempfile.TemporaryDirectory() as tmp:
        archief = Path(tmp) / f'school-{sha}.tar.gz'
        subprocess.run(['git', 'archive', '--format=tar.gz', '-o', str(archief), 'HEAD'], cwd=REPO, check=True)
        op_server(f"import os; os.makedirs({map_!r}, exist_ok=True)", sudo=False, stap='Map maken', timeout=30)
        srv.upload(archief, f'{map_}/school-{sha}.tar.gz')
    op_server(SCRIPT_BOUW, variabelen={**ctx, 'map': map_, 'sha': sha, 'archief': f'{map_}/school-{sha}.tar.gz'},
              stap='Image bouwen', timeout=900)

    # 5. Back-up
    log(f'-- Back-up van {S["dataRoot"]}')
    uit = op_server(SCRIPT_BACKUP, variabelen={**ctx, 'tijd': NU, 'sha': sha, 'bewaren': S['backupsBewaren']},
                    stap='Back-up')
    backup = next(r for r in uit.splitlines() if r.startswith('BACKUP ')).split()[1]

    # 6. Wisselen
    log(f'-- Portainer: stack naar {nieuw}')
    oude_file = srv.portainer(f"/api/stacks/{stack['Id']}/file")['StackFileContent']
    (RUNS / f'{NU}-{sha}-vorige-stack.json').write_text(json.dumps({'file': oude_file, 'env': oude_env}, indent=2),
                                                        encoding='utf-8')

    def zet_stack(inhoud, omgeving):
        srv.portainer(f"/api/stacks/{stack['Id']}?endpointId={endpoint}",
                      {'StackFileContent': inhoud, 'Env': [{'name': k, 'value': str(v)} for k, v in omgeving.items()],
                       'Prune': False, 'PullImage': False}, 'PUT')

    def containers():
        code, uit = srv.python_op_server(SCRIPT_GEZONDHEID, sudo=True, variabelen=ctx, timeout=60)
        regel = next((r for r in uit.splitlines() if r.startswith('CONTAINERS ')), None)
        return json.loads(regel[11:]) if (code == 0 and regel) else []

    def controleer():
        eind = time.time() + WACHTEN_SEC
        problemen = ['nog niet gecontroleerd']
        while time.time() < eind:
            problemen = []
            cs = containers()
            if not cs or any(x['image'] != nieuw for x in cs):
                problemen.append(f'container draait niet op {nieuw}: {cs}')
            elif any(x['health'] != 'healthy' for x in cs):
                problemen.append('container is nog niet healthy: ' + ', '.join(x['health'] or x['status'] for x in cs))
            for url in (f'http://{srv.host()}:{poort}/health', f'https://{domein}/', f'https://{domein}/strip/app.js'):
                code, _ = http(url)
                if code != 200:
                    problemen.append(f'{url} gaf {code or "geen antwoord"}')
            code, body = http(f'https://{domein}/api/site')
            try:
                info = json.loads(body) if code == 200 else None
            except ValueError:
                info = None
            if not isinstance(info, dict):
                problemen.append(f'/api/site niet leesbaar (code {code})')
            code, _ = http(f'https://{domein}/strip/api/strips')
            if code != 401:
                problemen.append(f'/strip/api/strips zonder inloggen gaf {code}, verwacht 401')
            # De apps zitten achter een login; tel de strips daarom op de server zelf.
            if not problemen:
                na = json.loads(next(r for r in op_server(SCRIPT_STATUS, variabelen=ctx, stap='Status', timeout=60)
                                     .splitlines() if r.startswith('STATUS '))[7:])
                if na['strips'] < st['strips']:
                    problemen.append(f'{na["strips"]} strips op de server, vóór de deploy {st["strips"]}')
            if not problemen:
                log(f'    alles in orde: {na["strips"]} strips op de server, {len(info.get("gebruikers", []))} gebruikers, '
                    f'setup nodig: {info.get("setupNodig")}')
                return []
            time.sleep(6)
        return problemen

    try:
        zet_stack(compose, nieuwe_env)
        log('-- Controleren')
        problemen = controleer()
    except Exception as e:  # noqa: BLE001
        problemen = [f'fout bij wisselen: {e}']
    if not problemen:
        log(f'== GELUKT: {nieuw} is live op https://{domein}/  (vorige: {vorige}, back-up: {backup})')
        return 0

    # 7. Terugdraaien
    log('!! Controle mislukt:')
    for p in problemen:
        log('    - ' + p)
    log(f'-- Terugdraaien naar {vorige}')
    zet_stack(oude_file, oude_env)
    op_server(SCRIPT_HERSTEL, variabelen={**ctx, 'tijd': NU, 'backup': backup}, stap='Data terugzetten', timeout=180)
    time.sleep(10)
    log('    containers: ' + json.dumps(containers()))
    code, _ = http(f'https://{domein}/')
    log(f'    https://{domein}/ geeft nu {code}')
    log(f'== MISLUKT, teruggezet naar {vorige}. Logboek: {_logbestand}')
    return 2


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (Stop, schoolconfig.ConfigFout) as e:
        log(f'== GESTOPT: {e}')
        sys.exit(1)
    except Exception as e:  # noqa: BLE001
        log(f'== FOUT: {type(e).__name__}: {e}')
        sys.exit(1)
