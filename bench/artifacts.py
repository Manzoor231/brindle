"""Compare two sets of generated application artifacts, one process at a time."""
from pathlib import Path
import argparse, hashlib, json, os, platform, random, selectors, statistics, subprocess, time

def one(path, name):
    env = {**os.environ, 'BRIN_PORT':'0', 'BRIN_HOST':'127.0.0.1', 'BRIN_POOL':'1',
           'BRIN_DB':':memory:', 'BRIN_LOG':'off', 'BRIN_TOKEN_EDITOR':'', 'BRIN_TOKEN_FILES':''}
    start = time.perf_counter_ns()
    proc = subprocess.Popen(['node', '--enable-source-maps', path], stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
    try:
        if name == 'first':
            out, err = proc.communicate(timeout=10)
            if proc.returncode or json.loads(out) != {'left':4, 'right':6}:
                raise RuntimeError(err.decode())
        else:
            with selectors.DefaultSelector() as sel:
                sel.register(proc.stderr, selectors.EVENT_READ)
                if not sel.select(10): raise TimeoutError('no listening event')
            line = proc.stderr.readline()
            if json.loads(line).get('kind') != 'listening': raise RuntimeError(str(line))
        end = time.perf_counter_ns()
        return round((end - start) / 1e6, 3)
    finally:
        if proc.poll() is None: proc.terminate()
        try: proc.wait(timeout=5)
        except subprocess.TimeoutExpired: proc.kill(); proc.wait()
        proc.stderr.close()
        proc.stdout.close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', default='before')
    parser.add_argument('--candidate', default='trim')
    parser.add_argument('--runs', type=int, default=13)
    parser.add_argument('--output', default='bench/results/artifacts.json')
    args = parser.parse_args()
    rng = random.Random(802)
    files = {f'{p}-{rev}': Path(f'.build/{p}-{rev}.mjs') for p in ['first','notes'] for rev in [args.baseline,args.candidate]}
    rows = {k: {'bytes': v.stat().st_size, 'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'ms':[]} for k,v in files.items()}
    for i in range(args.runs + 1):
        keys = list(files.keys())
        rng.shuffle(keys)
        for k in keys:
            elapsed = one(files[k],k.split('-')[0])
            if i: rows[k]['ms'].append(elapsed)
    for k,item in rows.items():
        item['median_ms'] = statistics.median(item['ms'])
        print(k, item['bytes'], item['median_ms'])
    results = {'platform':platform.platform(),'node':subprocess.check_output(['node','-v'],text=True).strip(),
               'seed':802,'warmups':1, 'results':rows}
    Path(args.output).write_text(json.dumps(results,indent=2) + '\n')
