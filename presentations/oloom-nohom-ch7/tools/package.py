#!/usr/bin/env python3
"""Make a deterministic, one-root-folder ZIP without dev environments or itself."""
from pathlib import Path
import hashlib
import json
import zipfile
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'releases/Oloom_Nohom_Chapter_7_Offline_Presentation.zip'
EXCLUDE={'releases','node_modules','.venv','.cache','__pycache__','.git'}
OUT.parent.mkdir(parents=True,exist_ok=True)
files=[p for p in sorted(ROOT.rglob('*')) if p.is_file() and not (set(p.relative_to(ROOT).parts)&EXCLUDE) and not p.name.endswith(('.pyc','.DS_Store','.tmp'))]
with zipfile.ZipFile(OUT,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for path in files:
        name=ROOT.name+'/'+path.relative_to(ROOT).as_posix()
        info=zipfile.ZipInfo(name,date_time=(2026,12,5,0,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED
        info.external_attr=0o644 << 16
        z.writestr(info,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(OUT) as z:
    assert z.testzip() is None
    assert {name.split('/')[0] for name in z.namelist()}=={ROOT.name}
    assert ROOT.name+'/index.html' in z.namelist()
    assert not any('/releases/' in name for name in z.namelist())
report={'file':str(OUT.relative_to(ROOT)),'entries':len(files),'oneRootFolder':ROOT.name,'bytes':OUT.stat().st_size,'sha256':hashlib.sha256(OUT.read_bytes()).hexdigest(),'crcCheck':'PASS'}
# Keep this beside, but outside, the ZIP to avoid self-referential hashes.
(OUT.parent/'package-manifest.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
