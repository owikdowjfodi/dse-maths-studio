"""Assemble this GitHub checkout into the original static website."""
from pathlib import Path
import shutil
from zipfile import ZipFile

root = Path(__file__).resolve().parent
dist = root / 'dist'
dist.mkdir(exist_ok=True)

for filename in ('app.js', 'data.js', 'index.html', 'lessons.js', 'style.css', 'chevron.svg'):
    shutil.copyfile(root / filename, dist / filename)

archives = sorted(root.glob('assets-*.zip'))
if not archives:
    raise FileNotFoundError('Missing assets-*.zip. Download the complete repository.')
for part in archives:
    with ZipFile(part) as archive:
        archive.extractall(dist)

print('Website ready at dist/index.html')
