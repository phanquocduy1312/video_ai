#!/usr/bin/env python3
"""Optional final loudness mastering; preserves video stream and timeline. FFmpeg required."""
import argparse,json,math,re,shutil,subprocess
from pathlib import Path


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('input',type=Path);ap.add_argument('output',type=Path)
    ap.add_argument('--lufs',type=float,default=-16.0);ap.add_argument('--peak',type=float,default=-1.5)
    a=ap.parse_args(); ff=shutil.which('ffmpeg'); fp=shutil.which('ffprobe')
    if not ff or not fp: ap.error('ffmpeg and ffprobe required')
    if a.input.resolve()==a.output.resolve() or a.output.exists(): ap.error('Choose a new output file; never overwrite original')
    if not -24<=a.lufs<=-12 or not -3<=a.peak<=-1: ap.error('Use reasonable web mastering targets')
    def probe(p):
        return json.loads(subprocess.check_output([fp,'-v','error','-show_format','-show_streams','-of','json',str(p)]))
    before=probe(a.input)
    if not any(s['codec_type']=='audio' for s in before['streams']): ap.error('Input has no audio stream')
    if not any(s['codec_type']=='video' for s in before['streams']): ap.error('Input has no video stream')
    base=f'loudnorm=I={a.lufs}:TP={a.peak}:LRA=11'
    r=subprocess.run([ff,'-hide_banner','-nostats','-i',str(a.input),'-map','0:a:0','-af',base+':print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
    blocks=re.findall(r'\{\s*"input_i".*?\}',r.stderr,re.S)
    if not blocks: raise SystemExit('FFmpeg did not report loudness')
    stats=json.loads(blocks[-1]); fields={'measured_I':'input_i','measured_TP':'input_tp','measured_LRA':'input_lra','measured_thresh':'input_thresh','offset':'target_offset'}
    if not all(math.isfinite(float(stats[v])) for v in fields.values()): raise SystemExit('Audio is silent or too short to measure')
    filt=base+''.join(f':{k}={stats[v]}' for k,v in fields.items())+':linear=true:print_format=summary'
    a.output.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run([ff,'-hide_banner','-nostdin','-n','-i',str(a.input),'-map','0:v:0','-map','0:a:0','-c:v','copy','-af',filt,'-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart',str(a.output)],check=True)
    after=probe(a.output)
    if abs(float(after['format']['duration'])-float(before['format']['duration']))>.15: raise SystemExit('Output duration differs: do not publish')
    a.output.with_suffix(a.output.suffix+'.master.json').write_text(json.dumps({'targets':{'lufs':a.lufs,'peak_dbtp':a.peak},'input_measurement':stats,'output_probe':after},indent=2),encoding='utf-8')
    print('Mastered:',a.output,'; listen to the result and verify loudness before publishing.')

if __name__=='__main__': main()
