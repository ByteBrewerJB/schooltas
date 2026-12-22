"""Toegang tot de server (SSH) en Portainer, via een private beheermap.

Welke map dat is staat in config/school.config.json (server.beheerMap). Die map bevat dashboard.py
met build_ssh_command, ssh_environment en CONFIG (user, host, password), en een .env met de
Portainer-API-sleutel. Alles wordt alleen ingelezen, nooit gekopieerd of geprint.
Wachtwoorden gaan alleen via stdin/omgeving, nooit als argument op de opdrachtregel.
"""
import base64
import json
import os
import runpy
import shlex
import subprocess
import sys
import urllib.request
from pathlib import Path

import schoolconfig

_scope = None
_config = None


def config():
    global _config
    if _config is None:
        _config = schoolconfig.laad()
    return _config


def scope():
    global _scope
    if _scope is None:
        beheer = Path(config()['server']['beheerMap'])
        if not (beheer / 'dashboard.py').exists():
            raise schoolconfig.ConfigFout(f'Geen dashboard.py in de beheermap uit de configuratie (server.beheerMap)')
        # dashboard.py gebruikt modules die ernaast staan; achteraan, zodat ze niets van de deploy vervangen.
        sys.path.append(str(beheer))
        _scope = runpy.run_path(str(beheer / 'dashboard.py'), run_name='school_deploy')
    return _scope


def _ssh_args(remote):
    args = scope()['build_ssh_command'](remote)
    if os.name == 'nt':
        args[0] = str(Path(os.environ['WINDIR']) / 'System32/OpenSSH/ssh.exe')
    # Alleen een al bekende host key accepteren.
    return ['StrictHostKeyChecking=yes' if a == 'StrictHostKeyChecking=accept-new' else a for a in args]


def gebruiker():
    return scope()['CONFIG'].user


def host():
    return config()['server']['host']


def python_op_server(script, *, sudo=False, variabelen=None, timeout=300):
    """Draait een Python-script op de server. Geeft (returncode, uitvoer) terug."""
    s = scope()
    bootstrap = ("import sys,json,subprocess,base64; p=json.load(sys.stdin); s=base64.b64decode(p['script']).decode(); "
                 "a=['python3','-c',s]; a=(['sudo','-S','-p','']+a) if p['sudo'] else a; "
                 "r=subprocess.run(a,input=(p['password']+'\\n' if p['sudo'] else '')+json.dumps(p['variables']),text=True); "
                 "sys.exit(r.returncode)")
    payload = {'script': base64.b64encode(script.encode()).decode(), 'sudo': sudo,
               'password': s['CONFIG'].password if sudo else '', 'variables': variabelen or {}}
    p = subprocess.run(_ssh_args(['python3 -c ' + shlex.quote(bootstrap)]), input=json.dumps(payload), text=True,
                       encoding='utf-8', errors='replace', env=s['ssh_environment'](), timeout=timeout,
                       capture_output=True)
    return p.returncode, (p.stdout or '') + (p.stderr or '')


def upload(bron, doel, timeout=600):
    """Kopieert een bestand naar de home-map van de SSH-gebruiker."""
    s = scope()
    if not doel.startswith(f'/home/{gebruiker()}/') or '..' in doel:
        raise ValueError('Uploaden mag alleen naar de home-map van de SSH-gebruiker')
    args = _ssh_args([])[:-1]
    args[0] = str(Path(os.environ['WINDIR']) / 'System32/OpenSSH/scp.exe') if os.name == 'nt' else 'scp'
    args[args.index('-p')] = '-P'
    args += [str(Path(bron).resolve()), f'{gebruiker()}@{s["CONFIG"].host}:{doel}']
    p = subprocess.run(args, env=s['ssh_environment'](), timeout=timeout, capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError('Uploaden mislukt: ' + (p.stderr or '').strip()[-300:])


def portainer(route, body=None, method=None):
    scope()  # laadt de .env met de API-sleutel in de omgeving
    pc = config()['portainer']
    key = os.environ.get(pc['apiKeyVariabele'])
    if not key:
        raise schoolconfig.ConfigFout(f'Geen Portainer-API-sleutel gevonden ({pc["apiKeyVariabele"]})')
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(pc['url'].rstrip('/') + route, data=data, method=method,
                                 headers={'X-API-Key': key, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=240) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def portainer_endpoint():
    if config()['portainer'].get('endpointId'):
        return int(config()['portainer']['endpointId'])
    return int(next(e['Id'] for e in portainer('/api/endpoints') if e['URL'].startswith('unix://')))
