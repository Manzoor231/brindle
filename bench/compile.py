"""Fresh processes, warm caches, alternating source edits, in a disposable workspace."""
from pathlib import Path
import argparse, json, os, random, resource, shutil, statistics, subprocess, time

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.build/compile-corpus'
TSC=ROOT/'bench/comparison/node_modules/typescript/bin/tsc'
BRIN=ROOT/'bin/brin'
CORE=(ROOT/'lib/core.brin').read_text()


def corpus(n,change):
    brin,ts,blood,go=[],[],[],[]
    for i in range(n):
        d=1+(change if i==0 else 0)
        brin.append(f'fn f{i}(x: Int) -> Int {{ x + {d} }}')
        ts.append(f'function f{i}(x: number): number {{ return x + {d} }}')
        blood.append(f'fn f{i}(x: i64) -> i64 {{ x + {d} }}')
        go.append(f'func f{i}(x int) int {{ return x + {d} }}')
    calls=['  total = f'+str(i)+'(total)' for i in range(n)]
    brin.extend(['fn main() {','  var total = 0',*calls,f'  assert total == {n+change}','}'])
    blood.extend(['pub fn main() {','  let total: i64 = 0',*calls,f'  assert total == {n+change}','}'])
    ts.extend(['function main(): void {','  let total = 0',*calls,f'  if (total !== {n+change}) throw Error()','}','main()'])
    go.extend(['func main() {','  total := 0',*calls,f'  if total != {n+change} {{ panic("bad") }}','}'])
    return {f'main.{ext}':'\n'.join(lines)+'\n' for ext,lines in [
        ('brin',brin),('ts',ts),('blood',['namespace corpus',*blood]),('go',['package main',*go])]}


def measure(cmd,folder,stdin=None):
    if stdin is not None: (folder/'input.json').write_text(stdin)
    with (folder/'input.json' if stdin is not None else Path('/dev/null')).open('rb') as f, (folder/'log').open('wb') as log:
        begin=time.perf_counter_ns()
        child=subprocess.Popen(cmd,cwd=folder,stdin=f,stdout=log,stderr=log,env={**os.environ,'GOMAXPROCS':'2'})
        _,status,usage=os.wait4(child.pid,0)
        child.returncode=os.waitstatus_to_exitcode(status)
        elapsed=time.perf_counter_ns()-begin
        if child.returncode: raise RuntimeError(f'{cmd} failed: '+(folder/'log').read_text()[:1000])
    return {'ms':round(elapsed/1e6,3),'peak_KiB':usage.ru_maxrss,
        'cpu_ms':round(1000*(usage.ru_utime+usage.ru_stime),3)}


def run(args):
    targets={'brinc check':[ROOT/'.build/brinc'],'brin check':[BRIN,'check','main.brin'],
        'brin build':[BRIN,'build','main.brin','-o','app.mjs'],
        'tsc check':['node',TSC,'--noEmit'],'tsc emit':['node',TSC],
        'Blood check':['blood','check'],'Blood dev':['blood','build','--dev','-o','native'],
        'Go build':['go','build','-o','gobin','main.go']}
    if args.only: targets={k:v for k,v in targets.items() if k in args.only}
    rng=random.Random(437)
    data=[]
    summary=[]
    for n in args.sizes:
        folder=OUT/str(n)
        folder.mkdir(parents=True,exist_ok=True)
        (folder/'package.blood').write_text('Package { name: "corpus", version: "0.1.0", entry: "corpus.main" }\n')
        (folder/'tsconfig.json').write_text(json.dumps({'files':['main.ts'],'compilerOptions':{
            'strict':True,'target':'ES2022','lib':['ES2022'],'types':[],'skipLibCheck':True,'noEmitOnError':True}}))
        for rnd in range(args.rounds+1):
            texts=corpus(n,rnd%2)
            for name,text in texts.items(): (folder/name).write_text(text)
            order=list(targets)
            rng.shuffle(order)
            for name in order:
                stdin=None
                if name.startswith('brinc '):
                    stdin=json.dumps({'entry':'main','action':'check','sources':[
                        {'name':'main','path':'main.brin','source':texts['main.brin']},
                        {'name':'core','path':'core.brin','source':CORE,'trusted':True}]})
                stats=measure(targets[name],folder,stdin)
                print(n,rnd,name,stats['ms'],flush=True)
                if rnd: data.append({'n':n,'block':rnd,'mode':name,**stats})
            if rnd==1:
                for name,cmd in {'brin build':['node','app.mjs'],'tsc emit':['node','main.js'],
                            'Go build':['./gobin'],'Blood dev':['./native']}.items():
                    if name in targets: subprocess.run(cmd,cwd=folder,check=True)
        for name in targets:
            sub=[r for r in data if r['n']==n and r['mode']==name]
            summary.append({'n':n,'mode':name,**{key:round(statistics.median(r[key] for r in sub),3)
                for key in ['ms','peak_KiB','cpu_ms']},'min_ms':min(r['ms'] for r in sub),'max_ms':max(r['ms'] for r in sub)})
        out=Path(args.output)
        out.parent.mkdir(exist_ok=True,parents=True)
        meta={'rounds':args.rounds,'quota':Path('/sys/fs/cgroup/cpu.max').read_text().strip(),
              'versions':{k:subprocess.check_output(cmd,text=True).strip() for k,cmd in {
                  'node':['node','--version'],'blood':['blood','--version'],
                  'tsc':['node',TSC,'--version'],'go':['go','version']}.items()}}
        out.write_text(json.dumps({'metadata':meta,'summary':summary,'runs':data},indent=2)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rounds',type=int,default=5)
    parser.add_argument('--sizes',type=int,nargs='+',default=[10,250,1000])
    parser.add_argument('--only',nargs='+')
    parser.add_argument('--output',default='bench/results/compile.json')
    run(parser.parse_args())
