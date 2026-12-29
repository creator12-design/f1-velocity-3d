"""Read the public PyPI advisory records for this project's installed Python dependencies."""
from importlib.metadata import version
from urllib.request import urlopen
import json
for name in 'Flask Werkzeug Jinja2 MarkupSafe itsdangerous blinker click numpy Pillow'.split():
    v=version(name)
    with urlopen(f'https://pypi.org/pypi/{name}/{v}/json',timeout=12) as response:
        records=json.load(response)['vulnerabilities']
    print(name,v,[item['id'] for item in records if not item.get('withdrawn')])
