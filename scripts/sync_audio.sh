#!/usr/bin/env bash
# Copies newly mastered audio into the frontend, keeps the approved sounds already there, and writes manifest.json. Run after audio/master.py.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import hashlib, json, shutil
from pathlib import Path

source, target = Path('audio/final'), Path('frontend/public/audio')
cues = {cue['id']: cue for cue in json.loads(Path('audio/spec.json').read_text())}
kept, manifest = {target / 'manifest.json'}, {}

for cue_id, cue in cues.items():
    takes = cue.get('takes', 1)
    names = [f'{cue_id}-{n}' for n in range(1, takes + 1)] if takes > 1 else [cue_id]
    files = []
    for name in names:
        path = source / cue['type'] / f'{name}.mp3'
        copy = target / cue['type'] / path.name
        if path.exists():
            copy.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, copy)
        elif not copy.exists():
            continue
        kept.add(copy)
        # The hash lets browsers cache files for good and still pick up a new take.
        version = hashlib.sha256(copy.read_bytes()).hexdigest()[:8]
        files.append(f"{cue['type']}/{path.name}?v={version}")
    if files:
        manifest[cue_id] = {'type': cue['type'], 'name': cue['name'], 'files': files}

target.mkdir(parents=True, exist_ok=True)
for old in target.rglob('*.mp3'):
    if old not in kept:
        old.unlink()
(target / 'manifest.json').write_text(json.dumps(manifest, indent=1))
missing = [cue_id for cue_id in cues if cue_id not in manifest]
print(f'{len(manifest)} of {len(cues)} cues copied' + (f"; missing: {', '.join(missing)}" if missing else ''))
PY
