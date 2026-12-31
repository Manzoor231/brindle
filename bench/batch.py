"""Short-lived batch jobs. Include process startup and exclude compilation."""
from pathlib import Path
import argparse, json, os, platform, random, statistics, subprocess, time

ROOT=Path(__file__).resolve().parents[1]
BUILD=ROOT/'.build'
FIXTURES=ROOT/'bench/comparison'
BRIN=ROOT/'bin/brin'


def baseline():
    # Independent check by summing complete periods and a final prefix.
    cycle=[i*(7 if i>=80 else 3) for i in range(101)]
    repeats,remaining=divmod(10_000_000,len(cycle))
    return str(repeats*sum(cycle)+sum(cycle[:remaining]))


def run(args):
    BUILD.mkdir(exist_ok=True)
    for target,suffix in [('node','.mjs'),('native','')]:
        subprocess.run([BRIN,'build',FIXTURES/'batch.brin','--target',target,'-o',BUILD/('batch'+suffix)],check=True)
    subprocess.run(['go','build','-o',BUILD/'batch-go',FIXTURES/'batch.go'],check=True)
    targets={
        'Brindle native':[BUILD/'batch'],
        'Brindle Node':['node', BUILD/'batch.mjs'],
        'Go':[BUILD/'batch-go'],
        'JavaScript':['node', FIXTURES/'batch.mjs']
    }
    rng=random.Random(7995)
    rows=[]
    expected=baseline()
    for block in range(args.rounds+1):
        order=list(targets)
        rng.shuffle(order)
        for name in order:
            start=time.perf_counter_ns()
            p=subprocess.Popen(targets[name],stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                               env={**os.environ,'GOMAXPROCS':'1'})
            _,status,stats=os.wait4(p.pid,0)
            elapsed=(time.perf_counter_ns()-start)/1e6
            p.returncode=os.waitstatus_to_exitcode(status)
            out,err=p.communicate()
            if p.returncode or out.decode().strip()!=expected:
                raise RuntimeError(f'{name} wrong output: {out!r} {err[:512]!r}')
            if block:
                rows.append({'framework':name,'block':block,'ms':round(elapsed,3),
                             'cpu_ms':round(1000*(stats.ru_utime+stats.ru_stime),3)})
    summary=[]
    for name in targets:
        sample=[row for row in rows if row['framework']==name]
        med=lambda key:round(statistics.median(row[key] for row in sample),3)
        values=[row['ms'] for row in sample]
        summary.append({'target':name,'n':len(values),'ms':med('ms'),'cpu_ms':med('cpu_ms'),
                        'min_ms':min(values),'max_ms':max(values)})
    result={'metadata':{'iterations':10_000_000,'expected':expected,'platform':platform.platform(),
        'node':subprocess.check_output(['node','--version'],text=True).strip(),
        'go':subprocess.check_output(['go','version'],text=True).strip(),
        'blood':subprocess.check_output(['blood','--version'],text=True).strip(),
        'seed':7995,'warmups':1},'summary':summary,'runs':rows}
    Path(args.output).parent.mkdir(parents=True,exist_ok=True)
    Path(args.output).write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(summary,indent=2))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rounds',type=int,default=13)
    parser.add_argument('--output',default='bench/results/batch.json')
    run(parser.parse_args())
