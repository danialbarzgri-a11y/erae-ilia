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
script="global.window={};require("+json.dumps(str(ROOT/'js/slides.js'))+");require("+json.dumps(str(ROOT/'js/diagrams.js'))+");require("+json.dumps(str(ROOT/'js/photos.js'))+");console.log(JSON.stringify({slides:window.SLIDES,diagrams:window.DIAGRAMS,comparison:window.COMPARISON,photos:window.PHOTOS}));"
data=json.loads(subprocess.check_output(['node','-e',script],text=True))
slides=data['slides'];assert len(slides)==13
assert len({s['title'] for s in slides})==13
assert len(data['comparison'])==6
for s in slides:
    assert all(s.get(k) for k in ('title','lead','detail','note','next','page'))
    assert s.get('type')=='cover' or s.get('image') or s.get('diagram')
    assert len(s['note'])>200
    for prohibited in ('دایناسور','خود را بیازمایید','فکر کنید','Quiz','Scoring','Answer Submission'):
        assert prohibited not in json.dumps(s,ensure_ascii=False),f'Prohibited lesson content: {prohibited}'
    assert s.get('explanation',{}).get('text'), 'Scientific explanations must be visible on each slide'
    for photo in ([s] if s.get('image') else []) + s.get('gallery',[]):
        assert photo['image'] in data['photos']
        check_path(ROOT,data['photos'][photo['image']]['file'])
    if 'diagram' in s:assert s['diagram'] in data['diagrams']
images=[p['image'] for s in slides for p in ([s] if s.get('image') else []) + s.get('gallery',[])]
assert len(images)==len(set(images))==15
assert set(images)==set(data['photos'])
assert all(s.get('image') or s.get('gallery') for s in slides[1:12]), 'Every teaching slide between the classic cover and concept map needs real photographic evidence'
svg_names=[]
for path in (ROOT/'assets/images/diagrams').glob('*.svg'):
    svg=path.read_text();ET.fromstring(svg)
    assert data['diagrams'][path.stem]==svg,'Stale diagram bundle; rerun build_diagrams.py'
    assert '<title ' in svg and '<desc ' in svg
    svg_names.append(path.stem)
assert len(svg_names)==10
hashes=[]
manifest=json.loads((ROOT/'reports/asset-manifest.json').read_text())
assert len(manifest)==15
for item in manifest:
    assert data['photos'][item['id']]=={'file':item['file'],'credit':item['author']+' · '+item['license']}, 'Stale photo registry; rerun build_assets.py'
    path=ROOT/item['file'];blob=path.read_bytes()
    assert len(blob)==item['bytes']
    assert blob[:2]==b'\xff\xd8'
    digest=hashlib.sha256(blob).hexdigest();assert digest==item['sha256']
    hashes.append(digest)
assert len(set(hashes))==15
for path in (ROOT/'assets/fonts').glob('*.woff2'):assert path.read_bytes()[:4]==b'wOF2'
assert (ROOT/'assets/fonts/OFL.txt').stat().st_size>3000
result={'result':'PASS','slides':13,'photos':15,'diagrams':10,'localReferencesChecked':len(checked),'javascriptSyntax':'PASS','diagramBundle':'synchronized','assetHashes':'PASS','externalRuntimeReferences':0}
(ROOT/'reports/static-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
