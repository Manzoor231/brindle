"""Test the packaged compiler and standalone demo without npm dependencies."""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse, hashlib, http.client, json, os, secrets, selectors, shutil, subprocess, tarfile

ROOT=Path(__file__).resolve().parents[1]
VERSION=json.loads((ROOT/'package.json').read_text())['version']


def api(entry,cwd,env,spec):
    key=secrets.token_hex(32)
    child=subprocess.Popen(['node',entry],cwd=cwd,env={**env,'BRIN_HOST':'127.0.0.1','BRIN_PORT':'0','BRIN_LOG':'off',
        'BRIN_TOKEN_EDITOR':key,'BRIN_DB':':memory:','BRIN_POOL':'1'},stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    try:
        with selectors.DefaultSelector() as sel:
            sel.register(child.stderr,selectors.EVENT_READ)
            if not sel.select(15): raise TimeoutError('server not ready')
        msg=json.loads(child.stderr.readline())
        assert msg['kind']=='listening'
        conn=http.client.HTTPConnection('127.0.0.1',msg['port'],timeout=5)
        def req(method,path,status,body=None,auth=False):
            h={'content-type':'application/json'}
            if auth: h['authorization']='Bearer '+key
            conn.request(method,path,None if body is None else json.dumps(body),h)
            r=conn.getresponse()
            value=json.loads(r.read())
            assert r.status==status, (method,path,r.status,value)
            return value
        assert req('GET','/health',200)=={'ok':True}
        assert req('GET','/openapi.json',200)==spec
        data={'title':'Example','body':'Public demonstration'}
        req('POST','/notes',401,data)
        saved=req('POST','/notes',201,data,True)
        assert req('GET','/notes/1',200)==saved
        req('DELETE','/notes/1',200,None,True)
        assert req('GET','/notes',200)==[]
        conn.close()
    finally:
        child.terminate()
        try: child.wait(timeout=8)
        except subprocess.TimeoutExpired: child.kill(); child.wait()
        child.stderr.close()
    assert child.returncode==0


def main(out):
    for line in (out/'brindle-SHA256SUMS.txt').read_text().splitlines():
        digest,name=line.split('  ')
        assert Path(name).name==name
        assert hashlib.sha256((out/name).read_bytes()).hexdigest()==digest,name
    with TemporaryDirectory(prefix='distribution test ',dir=ROOT.parent) as tmp:
        temp=Path(tmp)
        node=Path(shutil.which('node')).resolve()
        env={'PATH':str(node.parent)+':/usr/bin:/bin','HOME':tmp}
        for kind in ['source','linux-x64']:
            with tarfile.open(out/f'brindle-{VERSION}-{kind}.tar.gz') as tar:
                for member in tar:
                    path=Path(member.name)
                    assert member.isfile() and not path.is_absolute() and path.parts[0]=='brindle'
                    assert not set(path.parts).intersection({'.git','..','node_modules','.env','.brindle'})
                    assert path.suffix not in ['.sqlite','.gguf']
                tar.extractall(temp/kind,filter='data')
        app=temp/'linux-x64/brindle'
        src=temp/'source/brindle'
        assert not (src/'.build').exists()
        assert not (app/'node_modules').exists()
        assert (src/'compiler/native.blood').is_file()
        assert (src/'docs/benchmarks.html').is_file()
        spec=json.loads((app/'examples/notes/openapi.json').read_text())
        def command(*args):
            return subprocess.check_output([app/'bin/brin',*args],cwd=temp,env=env,timeout=60,text=True)
        assert json.loads(command('run',app/'examples/first.brin'))=={'left':4,'right':6}
        assert json.loads(command('verify',app/'examples/notes','--json'))['ok']
        assert json.loads(command('doc','brook','--symbol','post'))['modules'][0]['entries'][0]['name']=='post'
        command('new','example','--api')
        assert json.loads(command('verify','example','--json'))['ok']
        command('build',app/'examples/notes','--no-map','-o','web.mjs')
        assert (src/'LICENSE').read_bytes() == (app/'LICENSE').read_bytes()
        notice = b'/* ' + (src/'LICENSE').read_bytes() + b'*/\n'
        assert notice + (temp/'web.mjs').read_bytes() == (out/'brindle-notes.mjs').read_bytes()
        api(temp/'web.mjs',temp,env,spec)
        api(out/'brindle-notes.mjs',temp,env,spec)
        print('Verified checksums, both archives, agent workflow and standalone API with no external npm packages.')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=Path,default=ROOT/'.build/dist')
    main(ap.parse_args().out.resolve())
