"""제목 글자를 막대로 떼어 lines-text.js 를 만든다. 가석 원(Gasoek One, OFL) 글꼴 파일이 필요하다.
실행: uv run --with numpy --with pillow --with "opencv-python-headless<5" python tools/make_text.py GasoekOne-Regular.ttf
"""
import json, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(Path(__file__).parent))
sys_argv, sys.argv = sys.argv, sys.argv[:1]
from make_lines import bars, ROOT
TEXT = {'t-name': '오영숙', 't-title': '자아, 짓다.', 't-title2': '자아,\n짓다.'}
font, out = ImageFont.truetype(sys_argv[1], 230), {}
for k, s in TEXT.items():
    im = Image.new('L', (1600, 700), 0); ImageDraw.Draw(im).multiline_text((60, 40), s, 255, font, spacing=10)
    im = im.crop(im.getbbox()); g = (np.array(im) > 120).astype(np.uint8); H, W = g.shape
    b = []
    for cx, cy, l, t, a in bars(g, 7, 40, 600, 3., .995):
        b += [round((cx + .5) / W * 1e4 - 5000), round((H / 2 - cy - .5) / W * 1e4), round(l / W * 1e4), round(t / W * 1e4), round(-a * 100) % 18000, 0]
    out[k] = dict(w=W, h=H, bg='#000000', back=0, pal=['#FFFFFF'], bars=b); print(s.replace('\n', ' '), len(b) // 6)
(ROOT / 'lines-text.js').write_text('/* tools/make_text.py 가 만든 파일. 직접 고치지 않는다 */\nObject.assign(window.OLINES,' + json.dumps(out, separators=(',', ':')) + ');\n')
