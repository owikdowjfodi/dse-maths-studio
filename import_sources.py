"""Build the private static question bank from downloaded Form5 paper PDFs."""
import collections
import concurrent.futures
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

import fitz
from PIL import Image

source_dir = Path(sys.argv[1] if len(sys.argv) > 1 else '../input').resolve()
dist = Path(__file__).resolve().parent / 'dist'
assets = dist / 'assets'
assets.mkdir(parents=True, exist_ok=True)
records = json.loads((source_dir / 'sources.json').read_text())
note_map = {
    15: ('variation', [1,10,19,26]), 17: ('transform', [1,9,13,20,23,25]),
    18: ('inequality', [1,3]), 19: ('equations', [1,4,6,11]),
}
practice = {2:'transform',3:'variation',6:'transform',7:'polynomial',9:'percentage',11:'inequality',14:'equations'}
practice_answers = {3:4,6:5,7:8,9:10,11:12,14:13,15:16}
excluded = [f for f in records if '_F4_' in f['title']]
docs, original_index, positions, raw_pages = {}, {}, {}, {}
report = {'discovered':len(records), 'excluded_form4':[f['title'] for f in excluded], 'files':[]}

def coded_title(idx, title):
    if idx in note_map: return 'worksheet'
    if idx in practice: return 'practice'
    if idx in [0,1,20,21,22,23,24,25,26]: return 'mixed' if idx in [0,1,20,21,22,23,24,26] else 'paper'
    if 'solution' in title.lower() or '_Sol_' in title or re.search(r'MS(?=[.(])',title): return 'answers'
    return 'paper'

def first_lines(page, fid, p):
    lines = []
    for block in page.get_text('dict',flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']:
        for line in block.get('lines',[]):
            if abs(line['dir'][0]-1) > .1: continue
            x,y,u,v = line['bbox']
            text = ''.join(span['text'] for span in line['spans']).strip()
            if text: lines.append((x,y,u,v,text))
    ocr = source_dir / 'ocr' / f'{fid}-{p}.tsv'
    if len(''.join(l[4] for l in lines)) < 55 and ocr.exists():
        groups = collections.defaultdict(list)
        for row in ocr.read_text(errors='replace').splitlines()[1:]:
            cols = row.split('\t',11)
            if len(cols)==12 and cols[0]=='5' and cols[-1].strip():
                groups[tuple(cols[2:5])].append(cols)
        scale=72/175
        for g in groups.values():
            x=min(int(c[6]) for c in g)*scale
            y=min(int(c[7]) for c in g)*scale
            u=max(int(c[6])+int(c[8]) for c in g)*scale
            v=max(int(c[7])+int(c[9]) for c in g)*scale
            lines.append((x,y,u,v,' '.join(c[-1] for c in g)))
    return sorted(lines,key=lambda l:(l[1],l[0]))

heading = re.compile(r'^(?:(?:solution to )?question\s+)?(\d{1,2})(?:[.)]\s*|\s+(?:solution\b)|(?<=\d)(?=\s+\()|$)(.*)',re.I)
topics = [
 ('percentage','百分率',r'percentage (?:profit|loss|discount|change|increase|decrease)|discount|marked price|selling price|cost price|tuition fee|% (?:higher|lower|less|more)|depreciat|compound interest'),
 ('probability','概率',r'probabilit|at random|equally likely|randomly selected|randomly drawn|fair dice'),
 ('count','排列與組合',r'permutations?|combinations?|how many different (?:ways|arrangements|committees)|number of ways|how many ways'),
 ('dispersion','統計',r'standard deviation|standard score|box.and.whisker|interquartile|quartile|cumulative frequency|stem.and.leaf|median|histogram|variance'),
 ('statistics','統計',r'unbiased|sample size|survey results|misleading|representative sample'),
 ('trig','三角',r'\b(?:sin|cos|tan)\s*[(\w]|trigonometr|angle of (?:depression|elevation)|bearing|true bearing'),
 ('variation','比例',r'varies|variation|directly proportional|inversely proportional'),
 ('sequence','數列',r'arithmetic sequence|geometric sequence|arithmetic progression|geometric progression|common ratio|common difference|consecutive terms|nth term'),
 ('circleeq','圓方程',r'equation of (?:the |a )?circle|centre.*radius|radius.*centre'),
 ('circles','圓',r'\bcyclic\b|\bchord\b|inscribed|arc of|\bconcyclic\b|tangent to (?:the|a) circle|\bcircle\b'),
 ('locus','軌跡',r'\blocus\b|\bloci\b|moves such that|moving such that'),
 ('log','對數',r'\blog\s*\w|logarithm|exponential function'),
 ('polynomial','多項式',r'polynomial|remainder theorem|factor theorem|quotient and the remainder|\bfactoriz|\bfactoris'),
 ('inequality','不等式',r'inequalit|greatest negative integer|range of (?:possible )?values of .*satisf'),
 ('transform','圖像',r'translat|reflect|transformation|stretch|compress|horizontal shift|vertical shift'),
 ('quadratic','二次方程',r'quadratic equation|discriminant|distinct real roots|complex number|real roots|completing the square'),
 ('equations','聯立方程',r'simultaneous equation|intersect at (?:only|one|two)|solve the (?:following )?equation'),
 ('line','坐標幾何',r'straight line|gradient|mid.point|perpendicular bisector'),
 ('measurement','度量',r'volume|surface area|prism|sphere|cone|cylinder|significant figures|decimal places|round off'),
 ('geometry','幾何',r'\btriangle\b|parallelogram|trapezium|similarity|congruen|area of'),
 ('functions','圖像',r'function|parabola|vertex|x.intercept|y.intercept|graph of'),
 ('algebra','代數',r'make .* the subject|positive indices|express .* in terms|simplify|expand|indices|index laws'),
]
tag_rules = {
 '距離':r'\bdistance\b|\blength\b|mid.point|equidistant','面積':r'\barea\b|\barea of\b',
 '體積':r'\bvolume\b','三角':r'trigonometr|\b(?:sin|cos|tan)\s*[(\w]|bearing|depression|elevation',
 '比例':r'\bratio\b|proportion|varies|variation','圖像':r'\bgraph|diagram|horizontal shift|vertical shift',
 '最值':r'maximum|minimum|greatest|least|smallest|largest','證明':r'\bprove\b|show that|explain why',
 '概率':r'probabilit|at random','統計':r'standard deviation|standard score|quartile|median|survey|frequency',
 '百分率':r'percentage|discount|profit|loss','幾何':r'triangle|circle|angle|perpendicular|tangent',
}
label = {k:v for k,v,_ in topics} | {'review':'待核對'}
bounds={0:(1,18),1:(1,13),2:(0,4),20:(1,16),21:(2,14),22:(1,7),23:(1,12),24:(1,10),25:(1,25),26:(1,42)}

def section_bounds(i, pages):
    if i==26:
        for p, ls in enumerate(pages):
            s=' '.join(l[4] for l in ls)
            if p>8 and re.search(r'Paper\s*2|Paper\s*II', s,re.I) and re.search(r'instruction|time allowed|candidate', s,re.I):
                return [(1,p,'1'), (p+1,42,'2')]
    if i in bounds:
        a,b=bounds[i]
        return [(a,min(len(pages),b),'2' if i in [1,2,22,23,24] else '1')]
    if i in practice or i in [4,5,8,10,12,13]:
        return [(0,2 if i==13 else len(pages),'2' if i==2 else '1')]
    return [(0,len(pages),'2' if re.search(r'Paper2|SectionAMS?\(MC\)|SectionAMC',records[i]['title'],re.I) else '1')]

def get_positions(i, doc, pages, role):
    if i in note_map or i==16: return []
    candidates=[]
    for start,end,paper in section_bounds(i,pages):
        current=[]
        for p in range(start,end):
            page=doc[p]
            limit=page.rect.width*.162
            for x,y,u,v,line in pages[p]:
                if x > limit or y < 23 or y > page.rect.height-33: continue
                hit=heading.match(line)
                if not hit or not 1<=int(hit[1])<=77: continue
                if i in (7,8,9,10) and not re.search(r'question',line,re.I): continue
                num=int(hit[1])
                prefix=line[:hit.start(2)]
                if not hit[2] and not any(z in prefix for z in '.):') and 'question' not in prefix.lower(): continue
                if re.match(r'(?:\d|%|M\b|A\b|cm\b)',hit[2].strip()) and ('.' not in prefix and ')' not in prefix): continue
                if ('marks' in line.lower() and len(line)<17) or (paper=='2' and re.fullmatch(r'[A-E]',hit[2].strip())): continue
                current.append((p,num,x,y,v,paper))
        # Keep an increasing sequence within each paper. Same-number captions are skipped.
        last=0
        for h in current:
            if h[1]<=last: continue
            if h[1] > last+4 and last:
                if any(k[1]==last+1 and k[0] <= h[0]+1 for k in current[current.index(h)+1:]):
                    continue
            last=h[1]
            candidates.append(h)
    return candidates

def get_text_for(pages, clips):
    return ' '.join(l[4] for p,top,bottom in clips for l in pages[p]
                    if top-2 <= (l[1]+l[3])/2 < bottom+1 and 32 <= l[0])

def rects_for(doc, pages, h, next_h):
    p,num,x,y,v,paper=h
    top=max(20,y-8)
    bottom=doc[p].rect.height-37
    if next_h and next_h[0]==p: bottom=max(v+1,next_h[3]-6)
    clips=[(p,top,bottom)]
    if next_h and next_h[0]>p and next_h[-1]==paper:
        for extra in range(p+1,min(next_h[0]+1,p+6)):
            stop=next_h[3]-6 if next_h[0]==extra else doc[extra].rect.height-37
            lines=[l for l in pages[extra] if 52<l[1]<stop and l[0]<doc[extra].rect.width*.88]
            text=' '.join(l[4] for l in lines)
            if stop>118 and len(text)>45 and not re.match(r'^\s*(?:End of|Answer all|Section [AB])',text,re.I):
                if next_h[0]!=extra or re.search(r'\([a-ziv]{1,3}\)|marks\)',text,re.I):
                    clips.append((extra,45,stop))
            elif next_h[0]!=extra and not lines and not doc[extra].get_text().strip() and doc[extra].get_images():
                clips.append((extra,37,stop))
    return clips

def answer_map(i, doc):
    if not len(doc): return {}
    pages=list(doc)
    if i in [1,22,23,24,26]: pages=[doc[-1]]
    out={}
    for p in pages:
        t=p.get_text(sort=True)
        if i==1:
            for m in re.finditer(r'^\s*(0|10|20|30)\s+((?:[ABCD]\s+){9}[ABCD])\b',t,re.M):
                out.update({int(m[1])+n+1:(c,p.number+1) for n,c in enumerate(m[2].split())})
        elif i==22:
            # Resolve each printed tick by the row number and nearest A–D column.
            words=p.get_text('words')
            ticks=[w for w in words if w[4]=='√']
            for x,y,_,_,value,*_ in words:
                if not value.isdecimal() or not 1<=int(value)<=40 or y<220: continue
                n=int(value)
                first=n<=20
                left=155 if first else 395
                right=300 if first else 540
                if not ((x < 146) if first else (320 < x < 392)): continue
                at=[w for w in ticks if left<w[0]<right and abs(w[1]-y)<5]
                if len(at)==1:
                    centers=[161.3,200.2,239.0,277.9] if first else [402.8,442.8,482.7,522.9]
                    option=min(range(4),key=lambda k:abs(centers[k]-at[0][0]))
                    out[n]=('ABCD'[option],p.number+1)
        elif i==24:
            for m in re.finditer(r'Question\s+([0-9 \t]+)\s*\n\s*Answer\s+([A-D? \t]+)',t):
                out.update({int(q):(a,p.number+1) for q,a in zip(m[1].split(),m[2].split()) if a!='?'})
        elif i==26:
            for line in t.splitlines():
                if re.fullmatch(r'\s*(?:\d{1,2}\s+[A-E]\s*){2,4}',line):
                    out.update({int(q):(a,p.number+1) for q,a in re.findall(r'(\d{1,2})\s+([A-E])',line)})
        elif i==12:
            for m in re.finditer(r'(?ms)^\s*(\d{1,2})\.\s+(.+?)(?=^\s*\d{1,2}\.\s|\Z)',t):
                a=re.search(r'Correct Option:\s*([A-E])',m[2],re.I)
                if a: out[int(m[1])]=(a[1].upper(),p.number+1)
        else:
            for q,a in re.findall(r'(?<!\w)(\d{1,2})\s*[.)]\s*([A-E])(?![A-Za-z0-9.])',t):
                out[int(q)]=(a,p.number+1)
    return out

def group(f, paper):
    title=f['title']
    year=re.search(r'(?<!\d)(20\d\d)[-_](20\d\d)',title)
    year=year[1] if year else ''
    term=re.search(r'_T([12])_',title)
    section=re.search(r'Sec+c?tion([AB][12]?)',title,re.I)
    return (f['school'],year,term[1] if term else '',paper,section[1].upper() if section else '')

def render_page(doc,p,top,bottom,path):
    page=doc[p]
    clip=fitz.Rect(26,top,page.rect.width-26,bottom)
    pix=page.get_pixmap(matrix=fitz.Matrix(1.55,1.55),clip=clip,alpha=False)
    im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    im.save(path,'WEBP',quality=82,method=4)

def style_for(text, key, kind, marks):
    tags=[t for t,r in tag_rules.items() if re.search(r,text,re.I)]
    sub=len(set(re.findall(r'\(([a-g])\)',text)))
    concepts=sum(bool(re.search(r,text,re.I)) for _,_,r in topics)
    a=min(3,max(1,concepts))
    b=3 if sub>=3 or re.search(r'\b(?:prove|show that)\b',text,re.I) else 2 if sub>=2 or re.search(r'terms of|explain|range|coordinates',text,re.I) else 1
    c=3 if (marks or 0)>=9 or len(text)>850 else 2 if (marks or 0)>=5 or len(text)>290 else 1
    d=3 if re.search(r'extraneous|domain|distinct real|for all real|possible values of',text,re.I) else 2 if re.search(r'positive|negative|degree|range|integer|nearest',text,re.I) else 1
    level='challenge' if a+b+c+d>=10 else 'advanced' if max(a,b,c,d)==3 or a+b+c+d>=7 else 'foundation'
    reasons=[['題幹顯示單一主要概念','題幹涉及兩組概念用語','題幹涉及多組概念用語'][a-1],
             ['可由題設直接起步','題幹涉及分步或常規變形','多小題或要求證明'][b-1],
             ['題幹及分值顯示運算較短','題幹或分值顯示有數步運算','題幹較長或分值較高'][c-1],
             ['題幹沒有明顯額外限制','留意正負、整數、範圍或精度','留意定義域、根的情況或參數條件'][d-1]]
    return tags, [a,b,c,d], level, reasons

for i,f in enumerate(records):
    if f in excluded: continue
    fid=f['id']; local=source_dir / f'{fid}.pdf'
    if not local.exists():
        report['files'].append({'name':f['title'],'status':'原檔未取得'})
        continue
    doc=fitz.open(local)
    role=coded_title(i,f['title'])
    pages=[first_lines(p,fid,p.number) for p in doc]
    pos=get_positions(i,doc,pages,role)
    docs[i]=doc
    raw_pages[i]=pages
    positions[i]=pos
    sha=hashlib.sha256(local.read_bytes()).hexdigest()
    shutil.copyfile(local,assets / f'{fid}.pdf')
    year=re.search(r'(20\d\d)[-_](20\d\d)|(?<!\d)(\d\d)(\d\d)_S5|^(\d\d)-\d\d',f['title'])
    year=(int(year[1]) if year[1] else 2000+int(year[3] or year[5])) if year else None
    original_index[i]={'id':fid,'name':f['title'].replace('_副本',''),'school':f['school'],'url':f['url'],
                       'role':role,'pages':len(doc),'year':year,'pdf':f'./assets/{fid}.pdf','sha':sha,'topic':(note_map[i][0] if i in note_map else practice.get(i))}

key_groups={}
written_groups={}
for i,doc in docs.items():
    f=records[i]
    if original_index[i]['role']=='answers':
        g=group(f,'2')
        if re.search(r'Paper2|\(MC\)',f['title']):
            a=answer_map(i,doc)
            if g[1] and g[2] and len(a)>=10: key_groups[g]=(i,a)
        elif g[1] and g[2] and g[4] and positions[i]:
            written_groups[group(f,'1')]=i

tasks=[]
questions=[]
source_notes={}
for i,(topic,ps) in note_map.items():
    if i not in docs: continue
    f=original_index[i]
    for p in ps:
        name=f"{f['id']}-note-{p}.webp"
        tasks.append((i,p-1,0,docs[i][p-1].rect.height,name))
        source_notes.setdefault(topic,[]).append({'file':f['id'],'page':p,'image':f'./assets/{name}'})

def solution_images(i,num,only_page=None):
    if i not in docs: return []
    f=original_index[i]; d=docs[i]; ps=positions[i]
    match=next((n for n,h in enumerate(ps) if h[1]==num),None)
    if only_page:
        pslice=[(only_page-1,0,d[only_page-1].rect.height)]
    elif match is None:
        return []
    else:
        pslice=rects_for(d,raw_pages[i],ps[match],ps[match+1] if match+1<len(ps) else None)
    out=[]
    for p,t,b in pslice:
        name=f"{f['id']}-ans-{num}-{p+1}-{round(t)}.webp"
        tasks.append((i,p,t,b,name))
        out.append({'page':p+1,'src':f'./assets/{name}'})
    return out

for i,doc in docs.items():
    f=original_index[i]
    if f['role']=='answers' or i in note_map: continue
    ps=positions[i]
    for j,h in enumerate(ps):
        p,num,x,y,v,paper=h
        clips=rects_for(doc,raw_pages[i],h,ps[j+1] if j+1<len(ps) else None)
        if i==20 and num==14:
            clips=[(pg,clips[0][1] if pg==p else 43,doc[pg].rect.height-36)
                   for pg in range(p,15)]
        if i==0 and num in (1,2):
            end=132 if num==1 else 367
            clips=[(p,clips[0][1],end)]
        text=get_text_for(raw_pages[i],clips)
        if len(text)<9: continue
        clean=re.sub(r'\s+',' ',text).strip()
        g=group(records[i],paper)
        answer_idx=None; key={}
        if i in [1,22,23,24] or i==26 and paper=='2': answer_idx=i; key=answer_map(i,doc)
        elif i==11: answer_idx=12; key=answer_map(12,docs[12])
        elif paper=='2' and g in key_groups: answer_idx,key=key_groups[g]
        is_paper2=(paper=='2' and i!=2)
        options=sorted(set(re.findall(r'(?:^|\s)([A-E])\.[ \t]',clean)))
        if i==24:
            options=sorted(set(re.findall(r'(?:^|\s)([A-D])[.)](?:\s|$)',clean)))
        mc=i==2 or is_paper2 or set('ABCD').issubset(options)
        verified=mc and set('ABCD').issubset(options) and num in key and key[num][0] in options
        topic=practice.get(i)
        if not topic:
            topic=next((k for k,_,r in topics if re.search(r,clean,re.I)),'review')
        if i==14 and num in (15,16,17,18): topic='quadratic'
        if i==14 and num==18:
            mc=True
            options=list('ABCD')
        if i==1 and num==5: topic='percentage'
        score_marks=[int(s) for s in re.findall(r'\((\d{1,2})\s+marks?\)',clean,re.I)]
        marks=sum(score_marks) if score_marks else None
        tags,scores,level,reasons=style_for(clean,topic,'mc' if mc else 'long',marks)
        task_patterns=[
            ('證明與解釋',r'\bprove\b|show that|explain why'),
            ('求參數範圍',r'range of (?:possible )?values|range of x'),
            ('求交點或座標',r'coordinates of|point of intersection|intersect at (?:only |exactly )?one point'),
            ('求面積或體積',r'find (?:the |its )?(?:volume|area|surface area)'),
            ('判讀圖像',r'which of the following (?:may represent|graphs)|refer to the graph'),
            ('求概率',r'find (?:the )?probability'),
            ('求高度或距離',r'find (?:the |its )?(?:height|distance)'),
            ('求根或解方程',r'find the (?:real )?roots?|solve (?:the (?:following )?)?equations?'),
            ('代數化簡',r'make .* the subject|\bsimplify\b|\bexpand\b'),
        ]
        skill=next((label for label,pattern in task_patterns if re.search(pattern,clean,re.I)),label[topic])
        explicit=False
        if i==14 and num==16:
            scores=[2,2,1,2];level='advanced'
            reasons=['聯立方程及判別式','先消去 y，再以唯一交點列式','展開判別式後求 c','唯一交點對應重根']
            explicit=True
        qid=f"{f['id']}-p{paper}-q{num}"
        images=[]
        for pg,t,b in clips:
            name=f'{qid}-{pg+1}.webp'
            tasks.append((i,pg,t,b,name))
            images.append({'page':pg+1,'src':f'./assets/{name}'})
        ans=None
        if verified:
            a,page=key[num]
            ans={'key':a,'file':original_index[answer_idx]['id'],'page':page}
        elif i in practice_answers and practice_answers[i] in docs and not mc:
            ai=practice_answers[i]
            matched=solution_images(ai,num)
            if i==14: matched=[]
            if matched: ans={'file':original_index[ai]['id'],'images':matched,'page':matched[0]['page']}
        elif i==0 and num in (1,2):
            name=f'{qid}-solution.webp'
            tasks.append((i,p,132 if num==1 else 367,328 if num==1 else 478,name))
            ans={'file':f['id'],'images':[{'page':p+1,'src':f'./assets/{name}'}],'page':p+1}
        elif not mc and g in written_groups and written_groups[g]!=i:
            ai=written_groups[g]
            # Keep the same-number candidate as a paper-level reference until the stems are checked.
            if positions[ai]:
                ans={'file':original_index[ai]['id'],'refOnly':True}
        if explicit:
            ans={'file':f['id'],'page':p+1,'worked':[
              '唯一交點表示消去 $y$ 後只有一個相異實根。',
              '聯立得 $x^2-2x+1=4x+c$，即 $x^2-6x+1-c=0$。',
              '令判別式為零：$36-4(1-c)=0$，所以 $c=-8$。',
              '代回驗算得 $(x-3)^2=0$，交點為 $(3,4)$。'
            ],'refOnly':False}
        if i==14 and num==18:
            ans={'key':'D','file':f['id'],'page':p+1,'worked':[
                '聯立兩個圖像，得 $x^2-5x-k=0$。',
                '由根與係數的關係，$p+q=5$、$pq=-k$。',
                '所以 $(p-q)^2=(p+q)^2-4pq=25+4k$。'
            ]}
        if i in (20,21) and not mc and not ans:
            ans={'file':f['id'],'page':18 if i==20 else 15,'refOnly':True}
        mixed=(i==0 and num not in [1,2])
        questions.append({'id':qid,'file':f['id'],'num':num,'paper':paper,'topic':topic,
                          'skill':skill,'type':'mc' if mc else 'long','marks':marks,'tags':tags,
                          'scores':scores,'reasons':reasons,'level':level,'images':images,'answer':ans,
                          'choices':options if set('ABCD').issubset(options) else [],
                          'draftReview':not explicit,'mixed':mixed,'preview':re.sub('[\ue000-\uf8ff]', '',clean)[:240],
                          'text':clean[:1650],'ocr':len(doc[p].get_text().strip())<55})
    if original_index[i]['role']=='worksheet': f['topic']=note_map[i][0]
    if i in practice: f['topic']=practice[i]

# Reopen per thread to avoid sharing a PyMuPDF document across threads.
dedup={t[-1]:t for t in tasks}
def build_img(t):
    i,p,a,b,name=t
    output=assets/name
    with fitz.open(source_dir / f"{original_index[i]['id']}.pdf") as doc:
        render_page(doc,p,a,b,output)

with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
    for _ in executor.map(build_img,dedup.values()): pass
counts=collections.Counter(q['file'] for q in questions)
for i,f in original_index.items():
    qs=[q for q in questions if q['file']==f['id']]
    report['files'].append({'name':f['name'],'id':f['id'],'school':f['school'],'kind':f['role'],
                            'pages':f['pages'],'questions':len(qs),
                            'numbers':{p:[q['num'] for q in qs if q['paper']==p] for p in sorted({q['paper'] for q in qs})},
                            'answerKeys':sum(bool(q['answer'] and q['answer'].get('key')) for q in qs)})
report.update({'imported':len(original_index),'questions':len(questions),
               'scoredMC':sum(bool(q['answer'] and q['answer'].get('key')) for q in questions),
               'matchedLong':sum(bool(q['type']=='long' and q['answer'] and not q['answer'].get('refOnly')) for q in questions),
               'ocrQuestions':sum(q['ocr'] for q in questions), 'notePages':sum(map(len,source_notes.values()))})
encoded=json.dumps({'files':list(original_index.values()),'questions':questions,'notes':source_notes,'report':{k:v for k,v in report.items() if k!='files'}},ensure_ascii=False,separators=(',',':'))
(dist/'data.js').write_text('window.MATH_BANK = '+encoded+';\n')
(Path(__file__).resolve().parent/'import-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print({k:v for k,v in report.items() if k!='files'})
