"""Build deterministic archives from tracked files plus known build outputs."""
from pathlib import Path, PurePosixPath
from io import BytesIO
import argparse, gzip, hashlib, json, os, platform, subprocess, tarfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
PREFIX = 'brindle-' + VERSION


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def archive(dest, files):
    with dest.open('wb') as raw, gzip.GzipFile(filename='', mode='wb', fileobj=raw, mtime=0) as zipped:
        with tarfile.open(fileobj=zipped,mode='w|',format=tarfile.GNU_FORMAT) as tar:
            for name in sorted(files):
                mode, data = files[name]
                info = tarfile.TarInfo('brindle/' + name)
                info.mode = mode
                info.size = len(data)
                info.mtime = 0
                tar.addfile(info,BytesIO(data))


def package(out):
    if platform.system() != 'Linux' or platform.machine() != 'x86_64':
        raise RuntimeError('The prepared distribution is for Linux x86_64')
    if git('status','--porcelain','--untracked-files=no').strip():
        raise RuntimeError('Commit tracked changes first')
    out.mkdir(parents=True,exist_ok=True)
    tracked = {}
    with tarfile.open(fileobj=BytesIO(git('archive','--format=tar','HEAD'))) as src:
        for member in src:
            if member.isdir(): continue
            name = PurePosixPath(member.name)
            if (not member.isfile() or name.is_absolute() or '..' in name.parts or
                any(x in name.parts for x in ['.git','.env','.build','.brindle','node_modules']) or
                name.suffix in ['.sqlite','.gguf']):
                raise RuntimeError('Unexpected source member ' + str(name))
            data = src.extractfile(member).read()
            tracked[str(name)] = (0o755 if member.mode & 0o111 else 0o644, data)
    manifest = {'version':VERSION,'revision':git('rev-parse','HEAD').decode().strip(),
                'blood':'0.0.28','node':'24.12+','platform':'linux-x64'}
    tracked['BUILD.json']=(0o644,(json.dumps(manifest,indent=2)+'\n').encode())
    source = out/(PREFIX+'-source.tar.gz')
    archive(source,tracked)
    for file in ('brinc','pure.mjs','host.mjs'):
        data=(ROOT/'.build'/file).read_bytes()
        if file=='brinc' and not data.startswith(b'\x7fELF'): raise RuntimeError('Expected an ELF compiler')
        tracked['.build/'+file]=(0o755 if file=='brinc' else 0o644,data)
    binary = out/(PREFIX+'-linux-x64.tar.gz')
    archive(binary,tracked)
    demo = out/'brindle-notes.mjs'
    subprocess.run([ROOT/'bin/brin','build','examples/notes','--no-map','-o',demo],cwd=ROOT,check=True)
    text=demo.read_text()
    demo.write_text('/* ' + (ROOT/'LICENSE').read_text() + '*/\n' + text)
    if 'sourceMappingURL' in text or str(ROOT) in text: raise RuntimeError('Demo contains a source path')
    demo.chmod(0o644)
    sums=[]
    for file in [source,binary,demo]:
        digest=hashlib.sha256(file.read_bytes()).hexdigest()
        sums.append(digest+'  '+file.name)
        print(file.name, file.stat().st_size, digest)
    (out/'brindle-SHA256SUMS.txt').write_text('\n'.join(sums)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=ROOT/'.build/dist')
    package(parser.parse_args().out.resolve())
