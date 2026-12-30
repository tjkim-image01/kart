"""kart 사이트 런처. 이 컴퓨터에서만 열린다. 사용법: serve.py [포트]

kart 안의 <이름>/<번호 세 자리>/index.html 을 찾아 목록을 만든다. 폴더를 새로 만들면 새로고침만 해도 나온다.
이름과 순서는 launcher/sites.json, 미리보기 그림은 launcher/img/<이름>-<번호>.jpg 에 둔다.
"""
import html
import json
import os
import re
import subprocess
import sys
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urlparse

ROOT = Path(__file__).resolve().parents[2]
HERE = ROOT / 'launcher'


def link(p, tail=''):
    return '/' + quote(str(p.relative_to(ROOT))) + tail


def about(index):
    s = index.read_text('utf-8', 'replace')
    t = re.search(r'<title>(.*?)</title>', s, re.S)
    d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', s)
    return html.unescape(t[1].strip()) if t else index.parent.name, html.unescape(d[1].strip()) if d else ''


def folders(p):
    return sorted(d for d in p.iterdir() if d.is_dir() and not d.is_symlink() and not d.name.startswith('.')) if p.is_dir() else []


def docs(p):
    return [{'name': f.stem, 'url': link(f)} for f in sorted(p.glob('*.md'))] if p.is_dir() else []


def listing():
    names = json.loads((HERE / 'sites.json').read_text('utf-8'))
    out = []
    for d in folders(ROOT):
        if d == HERE:
            continue
        sites = []
        for s in folders(d):
            if not re.fullmatch(r'\d{3}', s.name) or not (s / 'index.html').is_file():
                continue
            title, text = about(s / 'index.html')
            img = HERE / 'img' / f'{d.name}-{s.name}.jpg'
            sites.append({
                'path': f'{d.name}/{s.name}', 'title': title, 'text': text, 'url': link(s, '/'),
                'img': f'{link(img)}?{int(img.stat().st_mtime)}' if img.is_file() else '',
                'admin': f'/open/{quote(d.name)}/{s.name}/admin' if (s / 'admin/index.html').is_file() else '',
                'docs': docs(s),
            })
        old = [{'name': b.name, 'url': link(b, '/')} for b in folders(d / 'backup') if (b / 'index.html').is_file()]
        research = docs(d / 'research')
        if sites or research:
            out.append({'id': d.name, 'name': d.name, 'who': '', 'live': '', **names.get(d.name, {}), 'sites': sites, 'old': old, 'research': research})
    order = list(names)
    out.sort(key=lambda o: (order.index(o['id']) if o['id'] in order else len(order), o['id']))
    return out


def alive(port):
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/admin/', timeout=2) as r:
            return r.status == 200
    except OSError:
        return False


def admin(site):
    """관리 화면은 저장 기능이 있는 자기 서버에서만 된다. 꺼져 있으면 켠다."""
    port = site / '.run/server.port'
    if not (port.is_file() and alive(port.read_text().strip())):
        r = subprocess.run([str(site / 'bin/start.sh')], capture_output=True, text=True, timeout=90)
        if r.returncode:
            raise RuntimeError(r.stderr.strip() or r.stdout.strip())
    return f'http://localhost:{port.read_text().strip()}/admin/'


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4', '.md': 'text/plain; charset=utf-8'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def body(self, text, kind, status=200):
        b = text.encode()
        self.send_response(status)
        self.send_header('Content-Type', f'{kind}; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def go(self, to):
        self.send_response(302)
        self.send_header('Location', to)
        self.send_header('Content-Length', '0')
        self.end_headers()

    def allowed(self):
        port = self.server.server_address[1]
        parts = unquote(urlparse(self.path).path).split('/')
        return self.headers.get('Host') in (f'localhost:{port}', f'127.0.0.1:{port}') and not any(p.startswith('.') or p == 'bin' for p in parts) and not parts[-1].endswith('.py')

    def do_HEAD(self):
        return super().do_HEAD() if self.allowed() else self.send_error(404)

    def do_GET(self):
        if not self.allowed():
            return self.send_error(404)
        path = unquote(urlparse(self.path).path)
        if path == '/':
            return self.go('/launcher/')
        if path == '/launcher/list':
            return self.body(json.dumps(listing(), ensure_ascii=False), 'application/json')
        if m := re.fullmatch(r'/([^/]+)/(\d{3})/admin/?', path):
            return self.go(f'/open/{quote(m[1])}/{m[2]}/admin')
        if m := re.fullmatch(r'/open/([^/]+)/(\d{3})/admin', path):
            site = ROOT / m[1] / m[2]
            if not (site / 'admin/index.html').is_file():
                return self.send_error(404)
            if self.headers.get('Sec-Fetch-Site', 'none') not in ('none', 'same-origin'):
                return self.send_error(403)
            try:
                return self.go(admin(site))
            except (RuntimeError, OSError, subprocess.SubprocessError) as e:
                return self.body(f'관리 화면을 켜지 못했습니다.\n\n{e}\n', 'text/plain', 500)
        return self.part() if self.headers.get('Range') else super().do_GET()

    def part(self):
        """영상과 소리의 일부만 보낸다. 재생 위치를 옮길 때 필요하다."""
        m = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers['Range'])
        path = self.translate_path(self.path)
        if not m or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        a, b = int(m[1]), min(int(m[2] or size - 1), size - 1)
        if a > b:
            self.send_response(416)
            self.send_header('Content-Range', f'bytes */{size}')
            self.send_header('Content-Length', '0')
            return self.end_headers()
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {a}-{b}/{size}')
        self.send_header('Content-Length', str(b - a + 1))
        self.end_headers()
        try:
            with open(path, 'rb') as f:
                f.seek(a)
                left = b - a + 1
                while left and (c := f.read(min(65536, left))):
                    self.wfile.write(c)
                    left -= len(c)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


if __name__ == '__main__':
    Server(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8790), partial(Handler, directory=str(ROOT))).serve_forever()
