"""Package the exact static worker inventory. Exclude unused source textures."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root=Path('dist/optimized')
inventory=next(line for line in (root/'sw.js').read_text().splitlines() if line.startswith('const files='))
files=json.loads(inventory.split('=',1)[1])+['sw.js','.nojekyll']
target=Path('dist/velocity-pages.zip')
with ZipFile(target,'w',ZIP_DEFLATED) as archive:
    for f in files:
        archive.write(root/f,f)
with ZipFile(target) as archive:
    assert archive.testzip() is None
print(target, target.stat().st_size, 'bytes', len(files), 'files')
