"""Randomized, repeated, isolated-process loopback HTTP benchmarks on Linux."""
from pathlib import Path
import argparse, http.client, json, os, platform, random, socket, statistics, subprocess, time

ROOT = Path(__file__).resolve().parents[1]
COMP = ROOT / 'bench/comparison'
BUILD = ROOT / '.build'
SERVERS = {
    'Brook': ['node', BUILD / 'service.mjs'],
    'Express': ['node', COMP / 'express.mjs'],
    'Fastify': ['node', COMP / 'fastify.mjs'],
    'Hono': ['node', COMP / 'hono.mjs'],
    'Elysia': ['node', COMP / 'elysia.mjs'],
    'Node': ['node', COMP / 'plain.mjs'],
    'Go': [BUILD / 'go_service'],
}


def prepare():
    BUILD.mkdir(exist_ok=True)
    subprocess.run([ROOT/'bin/brin','build',COMP/'service.brin','-o',BUILD/'service.mjs'], check=True)
    for name in ('load', 'service'):
        subprocess.run(['go','build','-o',BUILD/('load' if name=='load' else 'go_service'),COMP/(name+'.go')], check=True)


def memory(pid):
    fields = {}
    for line in Path(f'/proc/{pid}/status').read_text().splitlines():
        if line.startswith(('VmRSS:', 'VmHWM:')):
            fields[line.split(':')[0]] = int(line.split()[1])
    return fields


def ready(proc, port):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            raise RuntimeError('server exited: ' + proc.stderr.read().decode()[:2000])
        conn = http.client.HTTPConnection('127.0.0.1', port, timeout=3)
        try:
            conn.request('GET', '/users/42')
            response = conn.getresponse()
            body = response.read()
            if response.status != 200 or json.loads(body) != {'id':'42', 'active':True}:
                raise RuntimeError(f'unexpected GET: {response.status} {body[:200]}')
            assert response.headers.get('x-request-id'), response.headers
            assert response.headers.get('cache-control') == 'no-store', response.headers
            conn.request('POST','/sum',b'{"a":3,"b":4}',{'Content-Type':'application/json'})
            response = conn.getresponse()
            body = response.read()
            if response.status != 201 or json.loads(body) != {'sum':7}:
                raise RuntimeError(f'unexpected POST: {response.status} {body[:200]}')
            return
        except ConnectionRefusedError:
            time.sleep(.02)
        finally:
            conn.close()
    raise RuntimeError('server start timed out')


def load(port,kind,clients,ms):
    args = [BUILD/'load',f'http://127.0.0.1:{port}',kind,str(clients),str(ms)]
    p = subprocess.run(args,capture_output=True,timeout=ms/1000+15,env={**os.environ,'GOMAXPROCS':'1'})
    if p.returncode: raise RuntimeError(p.stderr.decode()[:1500])
    data = json.loads(p.stdout)
    if data['errors']: raise RuntimeError(str(data))
    return data


def run(name,kind,a):
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    env={**os.environ,'BRIN_HOST':'127.0.0.1','BRIN_LOG':'off','BRIN_PORT':str(port),
         'GOMAXPROCS':'1','NODE_ENV':'production'}
    start = time.perf_counter()
    proc = subprocess.Popen(SERVERS[name],cwd=COMP,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    try:
        ready(proc,port)
        startup = time.perf_counter() - start
        idle = memory(proc.pid)
        load(port,kind,a.clients,a.warmup)
        result=load(port,kind,a.clients,a.duration)
        end=memory(proc.pid)
        return {'framework':name,'route':kind,'startup_ms':round(1000*startup,2),
                'idle_KiB':idle['VmRSS'],'final_KiB':end['VmRSS'],'peak_KiB':end['VmHWM'],**result}
    finally:
        if proc.poll() is None: proc.terminate()
        try: proc.wait(timeout=5)
        except subprocess.TimeoutExpired: proc.kill();proc.wait()
        proc.stderr.close()


def summary(rows):
    results=[]
    for name in SERVERS:
        for route in ['get','post']:
            subset=[r for r in rows if r['framework']==name and r['route']==route]
            if not subset: continue
            res={'framework':name,'route':route,'n':len(subset)}
            for key in ['rps','p50us','p95us','p99us','startup_ms','idle_KiB','peak_KiB','final_KiB']:
                res[key]=round(statistics.median(r[key] for r in subset),2)
            res['min_rps']=round(min(r['rps'] for r in subset))
            res['max_rps']=round(max(r['rps'] for r in subset))
            res['errors']=sum(r['errors'] for r in subset)
            results.append(res)
    return results

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rounds',type=int,default=5)
    parser.add_argument('--clients',type=int,default=16)
    parser.add_argument('--warmup',type=int,default=1000)
    parser.add_argument('--duration',type=int,default=3000)
    parser.add_argument('--targets',nargs='+',choices=SERVERS,default=list(SERVERS))
    parser.add_argument('--output',default='bench/results/http.json')
    parser.add_argument('--baseline',type=str,help='Optional earlier standalone Brook artifact')
    parser.add_argument('--seed',type=int,default=9291)
    args=parser.parse_args()
    out=Path(args.output)
    out.parent.mkdir(exist_ok=True,parents=True)
    prepare()
    if args.baseline:
        SERVERS['Before']=['node', Path(args.baseline).resolve()]
        args.targets.append('Before')
    rows=[]
    meta={'arguments':vars(args),'platform':platform.platform(),'cpuQuota':Path('/sys/fs/cgroup/cpu.max').read_text().strip(),
          'node':subprocess.check_output(['node','-v'],text=True).strip(),'go':subprocess.check_output(['go','version'],text=True).strip(),
          'dependencies':json.loads((COMP/'package.json').read_text())['dependencies']}
    rng=random.Random(args.seed)
    for rnd in range(args.rounds):
        order=[(name,route) for name in args.targets for route in ['get','post']]
        rng.shuffle(order)
        for name,kind in order:
            print(rnd+1,name,kind,flush=True,end=' ')
            row=run(name,kind,args)
            print(round(row['rps']),row['p95us'],row['peak_KiB'],flush=True)
            rows.append({'block':rnd+1,**row})
            out.write_text(json.dumps({'metadata':meta,'summary':summary(rows),'runs':rows},indent=2)+'\n')
