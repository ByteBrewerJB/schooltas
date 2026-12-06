"""Leest config/school.config.json (niet in Git). Zie config/school.config.example.json voor uitleg."""
import base64
import json
import os
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
BESTAND = Path(os.environ.get('SCHOOL_CONFIG', REPO / 'config' / 'school.config.json'))
VOORBEELD = REPO / 'config' / 'school.config.example.json'

VERPLICHT = [
    ('server', 'host'), ('server', 'beheerMap'), ('server', 'dataRoot'), ('server', 'backupMap'),
    ('portainer', 'url'), ('portainer', 'stack'),
    ('web', 'domein'), ('web', 'hostPoort'), ('web', 'lanCidr'), ('web', 'proxyGateway'),
]


class ConfigFout(Exception):
    pass


def _zonder_uitleg(d):
    if isinstance(d, dict):
        return {k: _zonder_uitleg(v) for k, v in d.items() if not k.startswith('_')}
    return d


def laad():
    if not BESTAND.exists():
        raise ConfigFout(f'Configuratie ontbreekt: {BESTAND}\n'
                         f'Kopieer {VOORBEELD.name} naar {BESTAND.name} (in de map config) en vul je eigen waarden in.')
    try:
        c = _zonder_uitleg(json.loads(BESTAND.read_text(encoding='utf-8')))
    except ValueError as e:
        raise ConfigFout(f'{BESTAND} is geen geldige JSON: {e}') from e
    ontbreekt = [f'{a}.{b}' for a, b in VERPLICHT if (c.get(a) or {}).get(b) in (None, '')]
    if ontbreekt:
        raise ConfigFout(f'In {BESTAND.name} ontbreekt: ' + ', '.join(ontbreekt))
    c.setdefault('site', {})
    c['server'].setdefault('backupsBewaren', 14)
    c['server'].setdefault('imageNaam', 'school')
    c['server'].setdefault('minVrijGB', 2)
    c['portainer'].setdefault('apiKeyVariabele', 'PORTAINER_API_KEY')
    c['web'].setdefault('traefik', True)
    return c


def stack_variabelen(c, image):
    """De variabelen voor de Portainer-stack (zie deploy/docker-compose.yml)."""
    return {
        'SCHOOL_IMAGE': image,
        'HOST_PORT': str(c['web']['hostPoort']),
        'DATA_ROOT': c['server']['dataRoot'],
        'TRAEFIK_ENABLED': 'true' if c['web']['traefik'] else 'false',
        'WEB_DOMAIN': c['web']['domein'],
        'PROXY_CLIENT_CIDR': c['web']['lanCidr'],
        'PROXY_HOST_GATEWAY': c['web']['proxyGateway'],
        'SCHOOL_TITEL': c['site'].get('titel') or 'School',
        # Gebruikers, inlog-instellingen en de eigenaar van oude data, als base64-JSON (zie lib/config.js).
        'SCHOOL_SITE_B64': base64.b64encode(json.dumps(c['site'], ensure_ascii=False).encode()).decode(),
    }
