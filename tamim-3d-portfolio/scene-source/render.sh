#!/bin/sh
set -eu
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
for kind in "$@"; do
  blender -b -t 4 -P "$dir/render-islands.py" -- "$kind"
  python3 - "$dir/../assets" "$kind" <<'PY'
from pathlib import Path
from PIL import Image
import sys
base=Path(sys.argv[1]);kind=sys.argv[2]
p=base/(kind+'-render.png')
im=Image.open(p).convert('RGBA');im.save(base/(kind+'.webp'),quality=92,method=4)
p.unlink()
PY
done
