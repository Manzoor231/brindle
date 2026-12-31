"""Build a self-contained, private staging copy for static hosting. No uploads."""
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse, hashlib, json, os, posixpath, re, subprocess, tarfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
PREFIX = f"brindle-{VERSION}"
SITE = "brindle-site"
LOGO = ('<svg viewBox="0 0 28 30" fill="currentColor" aria-hidden="true">'
        '<path d="M2 0h7v30H2zM12 4h8a6 6 0 010 12h-8zm0 15h8a5.5 5.5 0 010 11h-8z"/></svg>')

def page(path, title, body, landing=False):
    base = "../" * (len(PurePosixPath(path).parts)-1)
    if not landing:
        body = '<main><article>' + body + '</article></main>'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#faf9f4">
<title>{escape(title)} · Brindle</title>
<meta name="description" content="An experimental backend language for building APIs with coding agents. Explore Brook, inspect the benchmark data or download Brindle 0.1.0.">
<link rel="stylesheet" href="{base}style.css">
<link rel="icon" type="image/svg+xml" href="{base}icon.svg">
</head>
<body>
<header>
<a href="{base}index.html" class="brand">{LOGO}Brindle</a>
<nav aria-label="Main">
<a href="{base}docs/language.html">Language</a>
<a href="{base}docs/framework.html">Brook</a>
<a href="{base}docs/agents.html">For agents</a>
<a href="{base}docs/benchmarks.html">Benchmarks</a>
<a href="{base}index.html#download">Download ↓</a>
</nav>
</header>
{body}
<footer>
<span>Brindle {VERSION} · Experimental</span>
<div><a href="{base}README.html">Quick start</a>
<a href="{base}docs/language.html">Language</a>
<a href="{base}docs/framework.html">Brook</a>
<a href="{base}docs/agents.html">Agents</a>
<a href="{base}docs/release.html">Release notes</a>
<a href="{base}docs/research.html">Research</a>
<a href="{base}docs/architecture.html">Architecture</a>
<a href="{base}docs/security.html">Security</a>
<a href="{base}downloads/brindle-SHA256SUMS.txt">Checksums</a>
<a href="{base}third_party/index.html">Notices</a></div>
</footer>
</body></html>
'''

def highlight(source):
    token = re.compile(r'"(?:\\.|[^"\\])*"|\b(?:use|type|async|fn|let|await|return)\b|\b[A-Z][A-Za-z0-9_]*\b|\b\d+\b')
    def syntax(match):
        word = match[0]
        if word.startswith('"') or word.isdecimal():
            return '<b>'+escape(word,quote=False)+'</b>'
        if word[0].isupper():
            return '<span class="ty">'+word+'</span>'
        return '<strong>'+word+'</strong>'
    return token.sub(syntax,escape(source,quote=False))

def landing(files):
    source = re.search(r'\x60{3}brin\n(.*?)\n\x60{3}', files["README.md"].decode(), re.S)[1]
    schema = json.loads(files["examples/hello-openapi.json"])["paths"]["/welcome"]["post"]["requestBody"]["content"]["application/json"]["schema"]
    assert schema == {"type":"object","properties":{"name":{"type":"string"}},"required":["name"],"additionalProperties":False}
    recent = json.loads(files["bench/results/http-release.json"])
    speed = {(r['framework'],r['route']):round(r['rps']) for r in recent['summary']}
    comparison = (f'Brook served {speed["Brook","get"]:,} GET and {speed["Brook","post"]:,} POST requests per second. '
                  f'Express served {speed["Express","get"]:,} and {speed["Express","post"]:,} on the same fixtures.')
    rows = json.loads(files["bench/results/compile-final.json"])["summary"]
    checks = {r["mode"]:r for r in rows if r["n"]==1000}
    assert [round((1-checks["brin check"][k]/checks["tsc check"][k])*100,1) for k in ["ms","peak_KiB"]]==[90.1,75.2]
    template = files["site/index.html.in"].decode()
    return (template.replace("@@CODE@@",highlight(source))
            .replace("@@SCHEMA@@",highlight(json.dumps(schema,indent=2)))
            .replace("@@HTTP@@",comparison))

def location(name):
    if name == 'docs/benchmarks.md': return 'docs/methods.html'
    if name.endswith('.md'): return name[:-3] + '.html'
    if name.endswith(('.json','.jsonl','.txt','.html')): return name
    return name+'.html'

def render_guide(name, files, directories):
    md=files[name].decode()
    title=re.search('^# (.+)',md,re.M)[1]
    article = subprocess.run(['pandoc','-f','gfm-raw_html','-t','html5','--wrap=none','--no-highlight'],
        input=md,check=True,text=True,capture_output=True,timeout=30).stdout
    def link(m):
        url=unescape(m[1])
        if url.startswith(('https://','http://','#')): return m[0]
        path,mark,part=url.partition('#')
        base=posixpath.dirname(name)
        target=posixpath.normpath(posixpath.join(base,path))
        if target in directories: out=target+'/index.html'
        elif target in files: out=location(target)
        else: raise ValueError(f'Unresolved link from {name} to {target}')
        return 'href="'+escape(posixpath.relpath(out,base or '.')+mark+part)+'"'
    article = re.sub(r'href="([^"]+)"',link,article)
    if name=='docs/architecture.md':
        article=re.sub(r'<pre class="mermaid">.*?</pre>',
            '<p><strong>From a source file to a request</strong></p><ol>'
            '<li>The CLI, LSP or MCP server resolves modules and checks the lock file.</li>'
            '<li>Blood tokenizes and parses the source, then checks the typed syntax tree.</li>'
            '<li>The compiler emits an ES module or a synchronous Blood program.</li>'
            '<li>For web services, Node hosts Brook and SQLite workers.</li></ol>',article,flags=re.S)
    return page(location(name),title,article)

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls=[]
        self.ids=set()
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k=='id': self.ids.add(v)
            if k in ('href','src'): self.urls.append(v)

def check_links(output):
    pages={}
    for path,body in output.items():
        if path.endswith('.html'):
            doc=Links()
            doc.feed(body.decode())
            pages[path]=doc
    checked=0
    for name,p in pages.items():
        for url in p.urls:
            parts=urlsplit(url)
            if parts.scheme in ('https','http'): continue
            assert not parts.scheme and not parts.netloc,(name,url)
            target=posixpath.normpath(posixpath.join(posixpath.dirname(name),unquote(parts.path))) if parts.path else name
            assert target in output,(name,url)
            if parts.fragment:
                assert target in pages and unquote(parts.fragment) in pages[target].ids,(name,url)
            checked+=1
    print('Checked',checked,'local links and fragments across',len(pages),'pages.')

def build(out):
    output={}
    sums=(out/'brindle-SHA256SUMS.txt').read_bytes()
    output['downloads/brindle-SHA256SUMS.txt']=sums
    for line in sums.decode().splitlines():
        digest,name=line.split('  ')
        assert name in (PREFIX+'-source.tar.gz',PREFIX+'-linux-x64.tar.gz','brindle-notes.mjs')
        body=(out/name).read_bytes()
        assert hashlib.sha256(body).hexdigest()==digest
        output['downloads/'+name]=body
    with tarfile.open(out/(PREFIX+'-source.tar.gz')) as tar:
        files={m.name.removeprefix('brindle/'):tar.extractfile(m).read() for m in tar if m.isfile()}
    revision=json.loads(files['BUILD.json'])['revision']
    if (ROOT/'.git').is_dir():
        assert revision==subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'Rebuild the release first'
    guides=['README.md','AGENTS.md','bench/README.md','probes/README.md',
        *[n for n in files if n.startswith('docs/') and n.endswith('.md')]]
    selected=['LICENSE'] + [n for n in files if n.startswith(('docs/','bench/','probes/','third_party/','examples/','lib/','runtime/','compiler/','tools/','tests/'))
              and not n.endswith('package-lock.json') and not n.endswith('.in')]
    directories={str(p) for name in selected for p in PurePosixPath(name).parents if str(p)!='.'}
    output['style.css']=files['site/style.css']
    output['icon.svg']=LOGO.replace('viewBox=', 'xmlns="http://www.w3.org/2000/svg" viewBox=').replace('currentColor','#006854').encode()
    output['index.html']=page('index.html','A backend language for coding agents',landing(files),True).encode()
    for name in guides:
        output[location(name)]=render_guide(name,files,directories).encode()
    for name in selected:
        path=location(name)
        if name in guides: continue
        if name=='docs/benchmarks.html':
            output[path]=files[name].replace(b'href="benchmarks.md"',b'href="methods.html"').replace(b'href="../bench/README.md"',b'href="../bench/README.html"').replace(
                b'<b class="brand">',b'<a href="../index.html" style="text-decoration:none"><b class="brand">').replace(b'Brindle</b>',b'Brindle</b></a>')
        elif name.endswith(('.json','.jsonl','.txt')): output[path]=files[name]
        else:
            body='<h1>'+escape(name)+'</h1><pre class="raw"><code>'+escape(files[name].decode())+'</code></pre>'
            output[path]=page(path,name,body).encode()
    for directory in sorted(directories, key=lambda x:-len(x)):
        path=directory+'/index.html'
        if path in output: continue
        entries=[(posixpath.basename(n),posixpath.basename(n)) for n in output if posixpath.dirname(n)==directory]
        entries += [(posixpath.basename(d)+'/',posixpath.basename(d)+'/index.html') for d in directories if posixpath.dirname(d)==directory]
        items=''.join(f'<li><a href="{escape(u)}">{escape(label)}</a></li>' for label,u in sorted(entries))
        output[path]=page(path,directory,'<h1>'+escape(directory)+'</h1><ul>'+items+'</ul>').encode()
    check_links(output)
    destination=out/SITE
    if destination.exists() and not (destination/'brindle-release.json').is_file():
        raise FileExistsError('Refusing to overwrite an unrelated site directory')
    output['brindle-release.json']=(json.dumps({'version':VERSION,'revision':revision},indent=2)+'\n').encode()
    archive=out/(PREFIX+'-site.zip')
    with TemporaryDirectory(dir=out) as tmp:
        temp=Path(tmp)/SITE
        with ZipFile(Path(tmp)/archive.name,'w',compression=ZIP_DEFLATED) as z:
            for name in sorted(output):
                assert not name.startswith('/') and '..' not in PurePosixPath(name).parts
                path=temp/name
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(output[name])
                info=ZipInfo(name)
                info.external_attr=0o100644<<16
                z.writestr(info,output[name],compress_type=ZIP_DEFLATED)
        # Keep any user-added files intact. Only the exact generated files enter the ZIP.
        destination.mkdir(exist_ok=True)
        for name in sorted(output):
            dest=destination/name
            if not dest.resolve().is_relative_to(destination.resolve()): raise ValueError('Unsafe site path')
            dest.parent.mkdir(parents=True,exist_ok=True)
            os.replace(temp/name,dest)
        os.replace(Path(tmp)/archive.name,archive)
    with ZipFile(archive) as z:
        assert z.testzip() is None
        assert set(z.namelist())==set(output)
    digest=hashlib.sha256(archive.read_bytes()).hexdigest()
    (out/(archive.name+'.sha256')).write_text(digest+'  '+archive.name+'\n')
    print(archive,archive.stat().st_size,digest)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=ROOT/'.build/dist')
    build(parser.parse_args().out.resolve())
