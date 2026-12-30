"""깃 페이지용 목록 launcher/list.json 을 만든다. 사이트를 더하거나 제목을 바꾸면 다시 실행하고 커밋한다.

깃에 올라가는 파일만 싣고, 어느 주소 아래에서도 열리도록 상대 주소로 적는다.
"""
import json
import subprocess

from serve import HERE, ROOT, listing

out = []
for o in listing():
    o['sites'] = [s for s in o['sites'] if subprocess.run(['git', 'check-ignore', '-q', s['path']], cwd=ROOT).returncode]
    for s in o['sites']:
        s.update(url='..' + s['url'], img=s['img'] and '..' + s['img'], admin='', docs=[])
    if o['sites']:
        out.append({**o, 'old': [], 'research': []})
(HERE / 'list.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', 'utf-8')
print(f"{len(out)}곳, 사이트 {sum(len(o['sites']) for o in out)}개")
