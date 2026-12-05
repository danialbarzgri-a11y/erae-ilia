#!/usr/bin/env python3
"""Offline development audit. Python stdlib + Node, no package installation needed."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import hashlib
import json
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
checked = []
def check_path(base, ref):
    if ref.startswith(('#', 'data:')):
        return
    assert not urlsplit(ref).scheme and not ref.startswith('//'), f'External runtime reference: {ref}'
    p=(base/unquote(ref.split('#')[0].split('?')[0])).resolve()
    assert p.is_relative_to(ROOT) and p.is_file(), f'Missing or unsafe local path: {ref}'
    checked.append(str(p.relative_to(ROOT)))
class HTMLAudit(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=set(); self.idrefs=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, f'Duplicate id {a["id"]}'
            self.ids.add(a['id'])
        for key in ('src','href'):
            if key in a:check_path(ROOT,a[key])
        if 'aria-labelledby' in a:self.idrefs.extend(a['aria-labelledby'].split())
        if tag=='button':assert a.get('type')=='button','Button missing explicit type'
        assert not (tag=='script' and a.get('type')=='module'),'file:// must not need ES modules'
parser=HTMLAudit();parser.feed((ROOT/'index.html').read_text())
assert set(parser.idrefs).issubset(parser.ids)
for path in (ROOT/'css').glob('*.css'):
    css=path.read_text()
    assert '@import' not in css
    for ref in re.findall(r'url\([\'"]?([^\)\'\"]+)',css):check_path(path.parent,ref)
for path in (ROOT/'js').glob('*.js'):
    js=path.read_text()
    assert not re.search(r'\b(fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|import\s*\()',js),f'Network or module API: {path}'
    subprocess.run(['node','--check',str(path)],check=True,capture_output=True)
script="global.window={};require("+json.dumps(str(ROOT/'js/slides.js'))+");require("+json.dumps(str(ROOT/'js/diagrams.js'))+");console.log(JSON.stringify({slides:window.SLIDES,diagrams:window.DIAGRAMS,comparison:window.COMPARISON}));"
data=json.loads(subprocess.check_output(['node','-e',script],text=True))
slides=data['slides'];assert len(slides)==13
assert len({s['title'] for s in slides})==13
assert len(data['comparison'])==6
for s in slides:
    assert all(s.get(k) for k in ('title','lead','detail','note','next','page'))
    assert s.get('image') or s.get('diagram')
    assert len(s['note'])>200
    for prohibited in ('دایناسور','خود را بیازمایید','فکر کنید','Quiz','Scoring','Answer Submission'):
        assert prohibited not in json.dumps(s,ensure_ascii=False),f'Prohibited lesson content: {prohibited}'
    if 'image' in s:check_path(ROOT,'assets/images/fossils/'+s['image']+'.jpg')
    if 'diagram' in s:assert s['diagram'] in data['diagrams']
images=[s['image'] for s in slides if 'image' in s]
assert len(images)==len(set(images))==6
svg_names=[]
for path in (ROOT/'assets/images/diagrams').glob('*.svg'):
    svg=path.read_text();ET.fromstring(svg)
    assert data['diagrams'][path.stem]==svg,'Stale diagram bundle; rerun build_diagrams.py'
    assert '<title ' in svg and '<desc ' in svg
    svg_names.append(path.stem)
assert len(svg_names)==10
hashes=[]
for item in json.loads((ROOT/'reports/asset-manifest.json').read_text()):
    path=ROOT/item['file'];blob=path.read_bytes()
    assert len(blob)==item['bytes']
    assert blob[:2]==b'\xff\xd8'
    digest=hashlib.sha256(blob).hexdigest();assert digest==item['sha256']
    hashes.append(digest)
assert len(set(hashes))==6
for path in (ROOT/'assets/fonts').glob('*.woff2'):assert path.read_bytes()[:4]==b'wOF2'
assert (ROOT/'assets/fonts/OFL.txt').stat().st_size>3000
result={'result':'PASS','slides':13,'photos':6,'diagrams':10,'localReferencesChecked':len(checked),'javascriptSyntax':'PASS','diagramBundle':'synchronized','assetHashes':'PASS','externalRuntimeReferences':0}
(ROOT/'reports/static-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
