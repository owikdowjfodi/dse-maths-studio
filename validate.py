"""Verify the shipped data/asset references and known sample papers."""
import hashlib
import itertools
import json
from pathlib import Path

root = Path(__file__).resolve().parent
dist = root / 'dist'
payload = (dist / 'data.js').read_text().removeprefix('window.MATH_BANK = ').strip().removesuffix(';')
data = json.loads(payload)
files = {f['id']: f for f in data['files']}
qs = data['questions']
report = data['report']
assert len(files) == report['imported']
assert len(qs) == report['questions'] == len({q['id'] for q in qs})
for source in files.values():
    pdf = dist / source['pdf']
    assert hashlib.sha256(pdf.read_bytes()).hexdigest() == source['sha'], source['name']
    assert source['pages'] > 0, source['name']
def image(im, file):
    assert (dist / im['src']).is_file(), im
    assert 0 < im['page'] <= file['pages'], im
def level(scores):
    total = sum(scores)
    if total >= 10: return 'challenge'
    if total >= 7 or 3 in scores: return 'advanced'
    return 'foundation'
for q in qs:
    f = files[q['file']]
    assert q['images'], q['id']
    assert q['scores'] in [list(x) for x in itertools.product(range(1,4), repeat=4)], q['id']
    assert level(q['scores']) == q['level'], q['id']
    assert [im['page'] for im in q['images']] == sorted(set(im['page'] for im in q['images'])), q['id']
    for im in q['images']:
        image(im, f)
    a = q['answer']
    if not a: continue
    if 'file' not in a:
        assert a.get('sourceLabel') and q['type'] == 'mc' and a.get('key') in q['choices']
        assert set(q['choices']) == set('ABCD')
        continue
    af = files[a['file']]
    if a.get('page'):
        assert 0 < a['page'] <= af['pages']
    if a.get('key'):
        assert q['type'] == 'mc' and a['key'] in q['choices'] and set('ABCD') <= set(q['choices'])
    for im in a.get('images',[]):
        image(im,af)
for group in data['notes'].values():
    for entry in group:
        image({'src':entry['image'],'page':entry['page']},files[entry['file']])
assert sum(bool(q['answer'] and q['answer'].get('key')) for q in qs) == report['scoredMC']
rules = {'challenge':0,'advanced':0,'foundation':0}
for scores in itertools.product(range(1,4), repeat=4):
    rules[level(scores)] += 1
assert rules == {'challenge':15,'advanced':55,'foundation':11}, rules
known = {'Variation.pdf':9,'Junior Topic - Percentage.pdf':8,'more about equation.pdf':25,
         'Transformation of Graphs MCQ.pdf':10,'2526_S5_Ma_Exam_T1_Paper II_MS.pdf':40}
for name, count in known.items():
    fid = next(f['id'] for f in files.values() if f['name']==name)
    assert [q['num'] for q in qs if q['file']==fid] == list(range(1,count+1)), name
    if name == 'more about equation.pdf':
        sample = {q['num']:q for q in qs if q['file']==fid}
        assert sample[16]['answer']['worked'] and sample[18]['answer']['key']=='D'
assert any(len(q['images'])>1 for q in qs)
hkdse = [source for source in files.values() if source.get('collection') == 'hkdse']
if hkdse:
    expected_sessions = {str(y) for y in range(2012,2025)} | {'Practice Paper', 'Sample Paper'}
    assert {(f['session'], f['paperNumber']) for f in hkdse} == {
        (session, paper) for session in expected_sessions for paper in (1,2)}
    assert len(hkdse) == 30
    for paper in hkdse:
        expected = 45 if paper['paperNumber'] == 2 else 20 if paper['session'] == '2016' else 19
        own = [q for q in qs if q['file'] == paper['id']]
        assert [q['num'] for q in own] == list(range(1,expected+1)), paper['name']
    assert sum(q['file'] in {f['id'] for f in hkdse} for q in qs)==report['hkdseQuestions']==961
print('Verified',len(files),'PDFs,',len(qs),'question IDs, image/page references, and all 81 difficulty combinations.')
