#!/usr/bin/env python3
"""Cross-platform first run. Run --install only on your computer with Internet."""
import argparse, shutil, subprocess, sys, venv
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; ENGINE=ROOT/'engine'


def call(args,cwd=ROOT):
    print('>', ' '.join(str(x) for x in args),flush=True)
    subprocess.run([str(x) for x in args],cwd=cwd,check=True)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--install',action='store_true',help='npm ci and local .venv for character-kit')
    p.add_argument('--render-demo',action='store_true',help='typecheck, render QA frames and demo draft after setup')
    p.add_argument('--browser',help='absolute path of local Chrome/Chromium (optional)')
    a=p.parse_args()
    for exe in ['node','npm','ffmpeg','ffprobe']:
        if not shutil.which(exe): p.error('Missing '+exe+' in PATH')
    call(['node','--version']); call(['ffmpeg','-version'])
    npm=shutil.which('npm'); py=sys.executable
    if a.install:
        call([npm,'ci','--no-audit','--no-fund'],ENGINE)
        vp=ROOT/'.venv'
        if not vp.exists(): venv.EnvBuilder(with_pip=True).create(vp)
        py=vp/('Scripts/python.exe' if sys.platform=='win32' else 'bin/python')
        call([py,'-m','pip','install','-r',ROOT/'.agents/skills/character-kit/scripts/requirements.txt'])
    call([py,ROOT/'tools/self-test.py'])
    call(['node','scripts/prepare.mjs','--film','demo','--strict'],ENGINE)
    if a.render_demo:
        call([npm,'run','typecheck'],ENGINE)
        browser=['--browser',a.browser] if a.browser else []
        call(['node','scripts/qa.mjs','--concurrency','2',*browser],ENGINE)
        call(['node','scripts/render.mjs','--draft','--concurrency','2',*browser],ENGINE)
        print('Open films/demo/qa/ and films/demo/out/demo-nhap.mp4 for visual/audio QA. The demo has placeholder art, not real CapCut speech.')
    else:
        print('Offline prep OK. To verify Remotion on this computer, run: python tools/bootstrap.py --render-demo')

if __name__=='__main__': main()
