"""이 컴퓨터에서만 열리는 KCAF 서버. 영상 되감기를 위해 부분 전송(Range)을 한다. 사용법: serve.py [포트]"""
import os
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
ARTIST_SITES = {('kim-junyoung', '001'), ('kim-junyoung', '002'),
                ('kim-nammin', '002'), ('kim-nammin', '003'), ('oh', '003')}


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4'}

    def translate_path(self, path):
        # 단독 실행 시에도 런처와 같은 주소로 작가 홈페이지와 연결된 전시장을 연다.
        local = super().translate_path(path)
        parts = Path(local).relative_to(ROOT).parts
        if parts[:2] in ARTIST_SITES and not any(
                part.startswith('.') or part in {'admin', 'bin', 'tools'} for part in parts[2:]):
            return str(ROOT.parent.joinpath(*parts))
        return local

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def do_GET(self):
        m = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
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
                while left and (part := f.read(min(65536, left))):
                    self.wfile.write(part)
                    left -= len(part)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


Server(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8797), partial(Handler, directory=str(ROOT))).serve_forever()
