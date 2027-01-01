#!/usr/bin/env python3
"""Master every raw file: trim silence, bring to a common level through a limiter, fade the end. Args: optional file ids."""
import json,os,re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
D=os.path.dirname(os.path.abspath(__file__))
LEVEL={'music':-18,'ambience':-28,'sfx':-20}
QUIET={'ui-hover':-30,'ui-tick':-26,'ui-type':-28,'car-step':-25,'car-step-timber':-25,'timer-tick':-25,'money-count':-25,'camera-move':-25,'honour-touch-2':-21}  # the last is one sword with the first touch, which is no louder to the ear
FADE={'honour-letter':.6,'honour-draw':.6,'honour-applause':1.2}  # seconds, for what would otherwise end while it still sounds
CURVE={'honour-letter':'hsin','honour-applause':'hsin'}  # a fade that also slows down at its end, for a noise that is loud until then
LEAD={'honour-touch-1':.185,'honour-touch-2':.415}  # seconds of rustling taken off before the touch itself, which has to fall with the sword on the board
SOFTLY={'honour-touch':.01,'honour-draw':.02,'honour-letter':.01,'honour-applause':.35}  # seconds to come in, for what begins in the middle of a noise
def run(*a): return subprocess.run(a,capture_output=True,text=True)
def dur(p): return float(run('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p).stdout or 0)
def lufs(p):
    e=run('ffmpeg','-hide_banner','-nostats','-i',p,'-af','apad=whole_dur=3,ebur128=peak=true','-f','null','-').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS',e)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS',e)[-1])
def one(a):
    m,f=a; ty=m['type']; tmp=f'{D}/tmp-{f}.wav'; out=f'{D}/final/{ty}/{f}.mp3'; os.makedirs(os.path.dirname(out),exist_ok=True)
    pk0=lufs(f'{D}/raw/{f}.mp3')[1]; pre=f'volume={-1-pk0:.2f}dB'  # level first, or quiet effects get trimmed away
    trim='anull'
    if ty!='ambience':
        th='-45dB' if ty=='sfx' else '-50dB'
        s=f'silenceremove=start_periods=1:start_threshold={th}:start_silence=0.01'
        trim=f'{pre},{s},areverse,{s.replace("-45dB","-62dB")},areverse'
    start=f',atrim=start={LEAD[f]},asetpts=PTS-STARTPTS' if f in LEAD else ''
    if m['id'] in SOFTLY: start+=f',afade=t=in:d={SOFTLY[m["id"]]}'
    run('ffmpeg','-y','-v','error','-i',f'{D}/raw/{f}.mp3','-af',trim+start,'-ar','44100',tmp)
    L=dur(tmp); tgt=QUIET.get(f,QUIET.get(m['id'],LEVEL[ty])); g=tgt-lufs(tmp)[0]
    d=FADE.get(m['id'],.05 if ty=='sfx' else .4); fade='' if ty=='ambience' else f',afade=t=out:st={max(0,L-d):.3f}:d={d}:curve={CURVE.get(m["id"],"tri")}'
    for _ in range(4):
        af=f'volume={g:.2f}dB,alimiter=limit=0.8:attack=1:release=60:level=disabled{fade}'
        run('ffmpeg','-y','-v','error','-i',tmp,'-af',af,'-ar','44100','-c:a','libmp3lame','-b:a','96k' if ty=='ambience' else '128k','-map_metadata','-1','-map','0:a',out)
        i,p=lufs(out)
        if abs(i-tgt)<.7: break
        g+=min(6,tgt-i)
    os.remove(tmp)
    return f,dur(out),i,p,tgt
# Args: file ids, or shard=i/n to master a share of the effects.
shard=[a for a in sys.argv[1:] if a.startswith('shard=')]; want=set(sys.argv[1:])-set(shard); jobs=[]
for m in json.load(open(D+'/spec.json')):
    for t in range(1,m.get('takes',1)+1):
        if not want or m['id'] in want: jobs.append((m,m['id']+(f'-{t}' if m.get('takes',1)>1 else '')))
if shard:
    i,n=map(int,shard[0][6:].split('/')); jobs=[j for j in jobs if j[0]['type']=='sfx'][i::n]
with ThreadPoolExecutor(3) as ex: R=list(ex.map(one,jobs))
S={m['id']:m['secs'] for m in json.load(open(D+'/spec.json'))}
bad=[r for r in R if r[1]<.35*S.get(r[0],S.get(re.sub(r'-\d$','',r[0]),0)) or abs(r[2]-r[4])>2 or r[3]>-.5 or r[1]<.12]
print(len(R),'mastered; outliers:'); [print(' %s %.2fs %.1f LUFS peak %.1f target %d'%r) for r in bad]
