import sys
import fitz, json, subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

source_dir=Path(sys.argv[1] if len(sys.argv)>1 else '../input').resolve()
(source_dir/'ocr').mkdir(exist_ok=True)

def recognize(entry):
    fid, n = entry
    target = source_dir / 'ocr' / f'{fid}-{n}.tsv'
    if target.exists(): return
    with fitz.open(source_dir / f'{fid}.pdf') as doc:
        pix = doc[n].get_pixmap(dpi=175, colorspace=fitz.csGRAY)
        result = subprocess.run(['tesseract','stdin','stdout','--psm','3','tsv'],input=pix.tobytes('png'),capture_output=True,timeout=25,env={'PATH':'/usr/bin:/bin','OMP_THREAD_LIMIT':'1'})
        if result.returncode == 0: target.write_bytes(result.stdout)
fs=json.loads((source_dir/'sources.json').read_text())
entries=[]
for i, f in enumerate(fs):
    loc=source_dir / (f['id']+'.pdf')
    if not loc.exists() or any(s in f['title'] for s in ('_F4_',)): continue
    with fitz.open(loc) as d:
        scant = [n for n,p in enumerate(d) if len(p.get_text().strip())<55 and (p.get_images() or p.get_xobjects())]
        if scant and (i in [24,25,26] or len(scant)>2):
            entries.extend((f['id'],n) for n in scant)
with ThreadPoolExecutor(5) as exe:
    for _ in exe.map(recognize,entries): pass
print('OCR pages',len(entries))
