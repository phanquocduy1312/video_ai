#!/usr/bin/env python3
"""Offline regression test: no Node dependencies, no Remotion render, no CapCut.
Tests data pipeline and measured voice windows using synthetic tones only.
"""
import array, json, math, os, shutil, subprocess, sys, tempfile, wave
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]


def run(cmd,cwd,ok=True):
    r=subprocess.run([str(c) for c in cmd],cwd=cwd,text=True,capture_output=True,encoding='utf-8',errors='replace')
    if (r.returncode==0)!=ok:
        raise RuntimeError(f'Unexpected exit {r.returncode}: {cmd}\n{r.stdout}\n{r.stderr}')
    return r


def main():
    for exe in ('node','ffmpeg','ffprobe'):
        if not shutil.which(exe): raise SystemExit('Missing: '+exe)
    with tempfile.TemporaryDirectory(prefix='film-test-') as tmp:
        root=Path(tmp)/'film-kit'
        shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('node_modules','__pycache__','.venv','.git','out','qa','synced'))
        eng=root/'engine'; film=root/'films/demo'; subs=film/'subs'
        srt=root/'.agents/skills/voice-srt/scripts/srt_tool.py'; sync=srt.with_name('sync_voice.py'); py=sys.executable
        build=[py,srt,'build',film/'lines.json','--voices',root/'profiles/demo-voices.json','--fix-numbers','--out-dir',subs]
        run(build,root,False); print('PASS demo profile rejected without explicit opt-in')
        run(build+['--allow-demo','--strict'],root)
        tl=json.loads((subs/'timeline.json').read_text()); assert len(tl['lines'])==10 and tl['duration']>30
        assert all(x['end']<=y['start'] for x,y in zip(tl['lines'],tl['lines'][1:])); print('PASS SRT/timeline build; 10 non-overlapping cues')
        prep=['node','scripts/prepare.mjs','--film','demo','--strict']; run(prep,eng)
        data=eng/'public/film/data.json'; d=json.loads(data.read_text()); assert d['width']==1920 and d['fps']==30 and len(d['scenes'])==3
        assert not d['voiceTracks']; assert all((eng/'public'/v['closed']).exists() for c in d['characters'].values() for p in c['poses'].values() for v in p['expressions'].values()); print('PASS prepare (strict), asset paths and three scene runs')
        run(['node','scripts/render.mjs','--dry-run','--final'],eng,False); print('PASS final guard (no measured voice)')
        run(['node','scripts/qa.mjs','--dry-run'],eng); run(['node','scripts/render.mjs','--dry-run'],eng); print('PASS QA and render command generation (dry run only)')
        # Create a voice-only stem per role with synthetic tones in the expected SRT windows.
        voice=film/'voice'; voice.mkdir(exist_ok=True); sr=16000; n=math.ceil(tl['duration']*sr); mapping={}
        for role in tl['speakers']:
            samples=array.array('h',[0])*n
            for l in tl['lines']:
                if l['speaker']!=role: continue
                start=int((l['start']+.045)*sr); end=int(min(l['end']-.12,l['start']+l['predicted_speech']*.90)*sr)
                for i in range(start,end): samples[i]=int(5000*math.sin(2*math.pi*220*i/sr))
            name=role+'.wav'; mapping[role]=name
            with wave.open(str(voice/name),'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(samples.tobytes())
        stems=voice/'stems.json'; stems.write_text(json.dumps(mapping)); cmd=[py,sync,film,'--stems',stems]; run(cmd,root)
        result=json.loads((subs/'voice-sync.json').read_text()); assert len(result['windows'])==10 and len(result['tracks'])==3
        run(prep+['--voice'],eng); d=json.loads(data.read_text()); assert len(d['voiceTracks'])==3 and len(d['speaking'])>=10
        run(['node','scripts/render.mjs','--dry-run','--final'],eng); print('PASS real-window path and voice-stem prepare (synthetic tones only)')
        # A silent stem is not accepted; stale voice manifest removed.
        first=next(iter(mapping.values())); p=voice/first
        with wave.open(str(p),'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(bytes(n*2))
        run(cmd,root,False); assert not (subs/'voice-sync.json').exists(); run(prep+['--voice'],eng,False); assert not data.exists(); print('PASS missing speech blocks sync and invalidates old render data')
        run(prep,eng); p=film/'lines.json'; p.write_text(p.read_text()+'\n',encoding='utf-8')
        run(['node','scripts/render.mjs','--dry-run'],eng,False); run(prep,eng,False); assert not data.exists(); print('PASS stale source prevents render and prepare')
        run(build+['--allow-demo','--strict'],root); f=film/'film.json'; cfg=json.loads(f.read_text()); cfg['format']['fps']=60; f.write_text(json.dumps(cfg));run(prep,eng,False); print('PASS FPS mismatch rejected')
    print('OFFLINE TEST PASS. Still required: npm ci, typecheck, browser QA, real render and CapCut voice audition.')

if __name__=='__main__': main()
