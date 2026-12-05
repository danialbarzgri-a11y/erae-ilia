#!/usr/bin/env python3
"""Rebuild the file://-safe photo registry from the attribution manifest."""
from pathlib import Path
import json
ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'reports/asset-manifest.json').read_text())
registry = {
    photo['id']: {'file': photo['file'], 'credit': photo['author'] + ' · ' + photo['license']}
    for photo in manifest
}
assert len(registry) == len(manifest)
(ROOT / 'js/photos.js').write_text(
    '"use strict";\n// Generated from reports/asset-manifest.json by tools/build_assets.py.\n'
    'window.PHOTOS = ' + json.dumps(registry, ensure_ascii=False, indent=2) + ';\n'
)
print(f'Built registry for {len(registry)} local photographs.')
