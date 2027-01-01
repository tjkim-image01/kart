"""ai.optian.co.kr 을 만든다. 제작 조건은 ../wiki/제작-규정.md 를 따른다. 글은 이 파일과 works.py, 연락처와 값은 site.json 에서 고치고 python3 tools/build.py 를 실행한다."""
import hashlib
import json
from html import escape
from pathlib import Path

from works import GROUPS, WORKS

ROOT = Path(__file__).resolve().parents[1]
S = json.loads((ROOT / 'site.json').read_text('utf-8'))
N = S['name']
SITE = S['site']
MAIN = S['main']
PRIVACY = MAIN + 'optian/privacy/'
PRICE = S['price']
V = hashlib.md5(b''.join((ROOT / f).read_bytes() for f in ('style.css', 'app.js'))).hexdigest()[:8]
BY = {w['id']: w for w in WORKS}
ARTISTS = [w for w in WORKS if w['group'] == 'artist']


def ico(n):
    return (ROOT / f'tools/icons/{n}.svg').read_text().replace('<svg ', '<svg class="i" aria-hidden="true" ', 1).strip()


def img(w, n, up, alt, small=False, lazy=True, cls=''):
    s = '-s' if small else ''
    a, b = (640, 400) if small else (1280, 800)
    return f'<img src="{up}img/{w["id"]}-{n}{s}.webp" width="{a}" height="{b}" alt="{escape(alt)}"{" loading=lazy" if lazy else ""} decoding="async"{f" class={cls!r}" if cls else ""}>'


def phone(w, up):
    return f'<img class="phone" src="{up}img/{w["id"]}-m.webp" width="480" height="1039" alt="{escape(w["full"])} 휴대폰 화면" loading="lazy" decoding="async">'


NAV = [('about', '회사소개'), ('works', '제작사례'), ('price', '제작비용'), ('guide', '제작 안내')]


def page(path, title, desc, body, here='', cls=''):
    up = '../' * path.count('/')
    nav = ''.join(f'<a href="{up}{k}/"{" aria-current=page" if here == k else ""}>{t}</a>' for k, t in NAV)
    company = ''.join(f'<li>{escape(c)}</li>' for c in S['company'])
    url = S['base'] + path
    logo = (ROOT / 'tools/logo.svg').read_text().strip()
    outer = ''.join(f'<a href="{MAIN}{h}">{t}</a>' for h, t in [('', '옵티안 홈'), ('optian/board/', '공지사항'), ('optian/contact/', '고객센터'), ('optian/privacy/', '개인정보처리방침')])
    html = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="{SITE}">
<meta property="og:image" content="{S["base"]}img/og.jpg">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="{up}icon.svg" type="image/svg+xml">
<link rel="preload" href="{up}font/Paperlogy-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="{up}style.css?v={V}">
<script>document.documentElement.classList.add('js')</script>
<script src="{up}app.js?v={V}" defer></script>
</head>
<body class="{cls}">
<a class="skip" href="#main">본문으로 바로가기</a>
<header class="top"><div class="wrap">
<a class="logo" href="{up or './'}" aria-label="옵티안 AI 첫 화면">{logo}<span>AI</span></a>
<nav id="nav" aria-label="주요 메뉴">{nav}<a class="btn" href="{up}inquiry/"{" aria-current=page" if here == "inquiry" else ""}>제작문의</a></nav>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="메뉴">{ico('list')}{ico('x')}</button>
</div></header>
<main id="main">{body(up)}</main>
<footer class="foot"><div class="wrap">
<div class="foot-a"><p class="logo">{logo}<span>AI</span></p><p>AI로 만드는 홈페이지, 기본 {PRICE}만원부터 <small>부가세 별도</small></p></div>
<nav aria-label="아래 메뉴">{nav}<a href="{up}inquiry/">제작문의</a></nav>
<ul class="foot-c"><li>고객센터 <a href="tel:{S['phone'].replace('-', '')}">{S['phone']}</a></li><li>메일 <a href="mailto:{S['email']}">{S['email']}</a></li>{company}</ul>
<div class="foot-o">{outer}</div>
<p class="foot-z">제작사례에 나온 그림과 사진의 저작권은 각 작가와 소장자에게 있습니다.<br>Copyright © 2012-2027 {N}. All Rights Reserved.</p>
</div></footer>
</body>
</html>
'''
    f = ROOT / path / 'index.html' if path else ROOT / 'index.html'
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(html, 'utf-8')


# ---------- 함께 쓰는 조각 ----------
FAQ = [
 ('AI 홈페이지 제작 비용은 어떻게 되나요?', f'기본형은 {PRICE}만원부터이고 부가세는 별도입니다. 자료를 정리하고 글을 다듬고 코드를 쓰는 일을 AI가 거들어 사람 손이 드는 시간을 줄였습니다. 12페이지를 기준으로 하며, 그보다 많거나 기능을 더하시면 협의한 뒤 비용이 추가될 수 있습니다. 한 페이지짜리 사이트나 6페이지 이하의 사이트는 협의한 뒤 낮아질 수 있습니다.'),
 ('AI로 만들면 다 비슷해 보이지 않나요?', '맡겨만 두면 그렇게 됩니다. 그래서 시작할 때 사람이 먼저 정합니다. 무엇을 하는 곳인지, 누가 찾아오는지, 어떤 색과 글자가 어울리는지를 정한 다음 AI에게 일을 시킵니다. 제작사례를 차례로 열어 보시면 같은 틀을 돌려 쓰지 않았다는 것을 아실 수 있습니다.'),
 ('제작 기간은 얼마나 걸리나요?', '일반 홈페이지는 실무 협의를 마친 뒤 3~5주, 쇼핑몰과 커뮤니티 사이트는 5~8주 정도 걸립니다. 원하시는 기능과 디자인 수준에 따라 달라질 수 있습니다. 쇼핑몰의 결제 회사 계약과 심사 기간은 들어 있지 않습니다.'),
 ('디자인 시안을 먼저 볼 수 있나요?', '디자인 시안은 별도로 드리지 않습니다. 대신 실무 협의 때 제작사례를 함께 보면서 색과 글꼴, 구성의 방향을 정한 다음 제작합니다.'),
 ('무엇을 준비해야 하나요?', '로고와 제품 이미지는 보내 주셔야 합니다. 되도록 원본 파일로, 동영상은 mp4로 부탁드립니다. 작가라면 작품 사진과 제목, 크기, 재료를 함께 보내 주세요. 로고와 제품의 디자인, 촬영은 원칙적으로 하지 않습니다.'),
 ('휴대폰에서도 잘 보이나요?', '모든 홈페이지를 반응형으로 만듭니다. 사이트 하나가 휴대폰과 컴퓨터 화면에 맞춰 바뀝니다. 휴대폰용 사이트를 따로 만들기를 원하시면 비용과 기간이 늘어날 수 있습니다.'),
 ('도메인이나 서버를 잘 모르는데 어떻게 하나요?', '걱정하지 않으셔도 됩니다. 도메인을 사는 일과 서버를 준비하는 일처럼 전문 지식이 필요한 것은 옵티안의 전문가가 자세히 안내해 드립니다.'),
 ('유지보수는 어떻게 되나요?', '제작한 뒤 1개월 동안은 무상으로 유지보수해 드리고, 그 뒤의 유지보수 비용은 따로 없습니다. 관리자 화면으로 직접 관리하실 수 있도록 사용법을 안내해 드립니다. 내부 사정으로 계속 맡기셔야 하면 별도 계약으로 진행합니다.'),
 ('방문자가 얼마나 오는지 볼 수 있나요?', '요청하시면 구글 애널리틱스를 연결해 드립니다. 비용은 받지 않습니다.'),
 ('홈페이지를 직접 고칠 수 있나요?', '네. 기본형에도 관리자 화면이 들어 있습니다. 관리자로 로그인해 글과 사진을 바꾸고, 팝업을 띄우고, 댓글을 관리합니다. 코드를 몰라도 쓸 수 있게 사용법을 안내해 드립니다. 구성을 크게 바꾸거나 기능을 더하는 일은 협의해서 진행합니다.'),
]
WHY = [
 ('currency-krw', '값을 먼저 말합니다', f'기본형은 {PRICE}만원부터, 부가세 별도입니다. 페이지나 기능이 늘어 값이 달라질 때는 협의를 먼저 합니다.'),
 ('paint-brush-broad', '한 곳만을 위해 그립니다', '정해진 틀에 이름만 바꿔 넣지 않습니다. 하는 일과 가진 사진을 보고 색과 글꼴, 움직임을 새로 정합니다.'),
 ('pencil-simple-line', '글도 함께 씁니다', '홈페이지가 늦어지는 까닭은 거의 글입니다. 이야기를 들려주시면 소개 글과 작품 설명, 안내 문구로 정리해 드립니다.'),
 ('device-mobile', '휴대폰을 먼저 봅니다', '손님은 대부분 휴대폰으로 들어옵니다. 엄지로 누르기 좋은 자리에 단추를 두고, 작은 화면에서도 글이 편하게 읽히게 합니다.'),
 ('cube', '3D 전시장도 짓습니다', '작품이나 상품을 걸어 둔 공간을 걸어 다니게 할 수 있습니다. 작가 세 분의 3D 갤러리를 직접 열어 보세요.'),
 ('sliders-horizontal', '직접 고칠 수 있습니다', '관리자 화면을 함께 드립니다. 코드를 몰라도 글과 사진을 바꾸고 알림 팝업을 띄울 수 있습니다. 쓰는 방법도 안내해 드립니다.'),
]


def faq(items):
    return '<div class="faq">' + ''.join(f'<details name="faq"><summary>{q}{ico("plus")}</summary><p>{a}</p></details>' for q, a in items) + '</div>'


def cta(up):
    return f'''<section class="end"><div class="wrap"><h2>어떤 첫 화면이 필요하세요?</h2>
<p>하시는 일과 가진 자료를 적어 주시면, 어울리는 구성과 드는 값을 정리해서 답해 드립니다.</p>
<a class="btn big" href="{up}inquiry/">제작문의</a></div></section>'''


def head(t, p):
    return f'<section class="phead"><div class="wrap"><h1>{t}</h1><p>{p}</p></div></section>'


def card(w, up, lead=False):
    n = len(w['shots'])
    return f'''<a class="card{' lead' if lead else ''}" href="{up}works/{w['id']}/" data-group="{w['group']}" data-id="{w['id']}" data-n="{n}">
<span class="shot" style="view-transition-name:w-{w['id']}">{img(w, 0, up, w['full'] + ' 첫 화면', small=not lead)}</span>
<span class="card-k">{w['kind']}</span><b>{w['full']}</b><span class="card-l">{w['line']}</span></a>'''


# ---------- 첫 화면 ----------
def home(up):
    flow = ''.join(f'<li data-i="{i}"><a href="works/{w["id"]}/" aria-label="{escape(w["full"])} 사례 보기">{img(w, 0, "", w["full"] + " 첫 화면", lazy=i > 4)}</a></li>' for i, w in enumerate(ORDER))
    names = json.dumps([[w['full'], w['kind']] for w in ORDER], ensure_ascii=False)
    quick = [('guide/', 'path', '제작 안내'), ('works/', 'browsers', '제작사례'), ('price/', 'calculator', '제작비용'), ('inquiry/', 'chat-circle-text', '제작문의'), ('about/', 'user-circle', '회사소개')]
    artists = ''.join(f'''<article class="artist" style="--c:{w['color']};--k:{w['ink']}">
<a class="artist-pic" href="works/{w['id']}/" tabindex="-1" aria-hidden="true">{img(w, 0, '', '', cls='wide').replace('kimnammin-0.webp" width="1280" height="800"', 'kimnammin-p.webp" width="780" height="700"')}{phone(w, '').replace(f'alt="{escape(w["full"])} 휴대폰 화면"', 'alt=""')}</a>
<div class="artist-t"><h3>{w['name']}</h3><p>{w['line']}</p>
<div class="links"><a href="works/{w['id']}/">사례 보기{ico('arrow-right')}</a><a href="{w['d3']['url']}" target="_blank" rel="noopener">3D 갤러리{ico('arrow-up-right')}</a></div></div></article>''' for w in ARTISTS)
    t = BY['tmecca']
    rooms = ''.join(f'<button type="button" role="tab" id="r{i}" aria-controls="room" aria-selected="{"true" if i == 0 else "false"}" {"" if i == 0 else "tabindex=-1"} data-src="img/tmecca-{i}.webp">{s}</button>' for i, s in enumerate(t['shots']))
    rest = ''.join(card(w, '') for w in WORKS if w['group'] != 'artist' and w['id'] not in ('tmecca', 'kcaf'))
    why = ''.join(f'<li>{ico(i)}<h3>{a}</h3><p>{b}</p></li>' for i, a, b in WHY)
    return f'''
<section class="hero"><div class="wrap"><h1>AI로 만드는 홈페이지,<br><em>{PRICE}만원</em>부터</h1>
<p>작가와 가게, 교회와 회사의 첫 화면을 하나하나 새로 그립니다.</p>
<div class="acts"><a class="btn big" href="inquiry/">제작문의</a><a class="btn big line" href="works/">제작사례</a></div></div>
<div class="flow" data-names='{escape(names)}' role="group" aria-label="직접 만든 홈페이지">
<ul>{flow}</ul>
<div class="flow-bar"><button type="button" class="prev" aria-label="이전 사이트">{ico('arrow-right')}</button><p aria-live="off"><b>{ORDER[0]['full']}</b><span>{ORDER[0]['kind']}</span></p><button type="button" class="next" aria-label="다음 사이트">{ico('arrow-right')}</button><button type="button" class="stop" aria-pressed="false">멈춤</button></div>
</div></section>
<nav class="quick" aria-label="바로가기"><div class="wrap">{''.join(f'<a href="{h}">{ico(i)}{t_}</a>' for h, i, t_ in quick)}</div></nav>

<section class="sec"><div class="wrap"><h2>작가의 홈페이지는 작가를 닮아야 합니다</h2>
<p class="lead">세 작가의 홈페이지를 저마다 다르게 지었습니다. 색과 글꼴, 움직임까지 그림에서 가져왔고, 작품을 걸어 둔 3D 갤러리도 한 채씩 있습니다.</p></div>
<div class="artists">{artists}</div></section>

<section class="sec room"><div class="wrap"><div class="room-t"><h2>9천 점을 가진 매장은 여덟 개의 방으로</h2>
<p class="lead">티메카는 한국 고지도와 고서를 모으고 파는 곳입니다. 자료가 많을수록 손님은 길을 잃기 쉬워서, 이야기와 특별관, 판매를 방으로 나누고 방마다 다른 옷을 입혔습니다.</p>
<div class="tabs" role="tablist" aria-label="티메카의 방">{rooms}</div>
<a class="more" href="works/tmecca/">티메카 사례 보기{ico('arrow-right')}</a></div>
<div class="room-v" id="room" role="tabpanel" aria-labelledby="r0">{img(t, 0, '', '티메카 수집가 이야기 화면')}</div></div></section>

<section class="sec"><div class="wrap"><h2>전시와 교회, 교실과 지도까지</h2>
<p class="lead">하는 일이 다르면 첫 화면도 달라야 합니다. <span class="hov">화면 위에 마우스를 올리면 안쪽 화면이 차례로 넘어갑니다.</span></p>
<div class="grid">{rest}</div><a class="more" href="works/">제작사례 모두 보기{ico('arrow-right')}</a></div></section>

<section class="sec why"><div class="wrap"><div class="why-t"><h2>{SITE}는 이렇게 만듭니다</h2><p class="lead">AI가 빠르게 만들고 사람이 고르고 다듬습니다. 무엇을 기계에 맡기고 무엇을 직접 하는지 숨기지 않습니다.</p><a class="more" href="about/">사람과 AI가 나누어 하는 일{ico('arrow-right')}</a></div><ul>{why}</ul></div></section>

{maker(up)}

<section class="sec cost"><div class="wrap"><div class="cost-a"><h2>기본형 <em>{PRICE}만원</em>부터</h2>
<p class="lead">홈페이지가 처음인 가게와 작가, 작은 단체에 맞춘 구성입니다. 제작 기간은 3~5주이고 부가세는 별도입니다.</p><a class="btn big" href="price/">제작비용 자세히</a></div>
<ul class="ticks">{''.join(f'<li>{ico("check")}{x}</li>' for x in BASIC)}</ul></div></section>

<section class="sec"><div class="wrap narrow"><h2>자주 묻는 질문</h2>{faq(FAQ)}</div></section>
{cta(up)}'''


BASIC = ['휴대폰과 컴퓨터에 맞는 반응형 디자인', '12페이지 기준의 구성', '소개 글과 안내 문구 정리', '글과 사진을 직접 고치는 관리자 화면', '슬라이더, 지도, 동영상, 문의 폼', '방문자 분석 도구(요청하실 때)', '제작 후 1개월 무상 유지보수']
KINDS = [('artist', '작가'), ('shop', '가게'), ('church', '교회'), ('company', '회사'), ('class', '교실')]
MOODS = [('plain', '담백하게'), ('gallery', '갤러리처럼'), ('pop', '활기차게'), ('night', '차분한 밤')]


def maker(up):
    kinds = ''.join(f'<label><input type="radio" name="kind" value="{k}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, (k, t) in enumerate(KINDS))
    moods = ''.join(f'<label><input type="radio" name="mood" value="{k}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, (k, t) in enumerate(MOODS))
    return f'''<section class="sec maker" id="maker"><div class="wrap"><h2>이름을 넣어 보세요. 첫 화면이 바로 나옵니다</h2>
<p class="lead">느낌을 가늠해 보는 작은 견본이며 실제 시안은 아닙니다. 제작할 때는 가진 사진과 이야기로 처음부터 새로 그립니다.</p>
<div class="maker-g"><form id="mk" autocomplete="off">
<div class="f"><label for="mk-n">이름</label><input id="mk-n" name="name" maxlength="14" value="달빛공방"></div>
<div class="f"><label for="mk-l">한 줄 소개</label><input id="mk-l" name="line" maxlength="40" value="흙으로 매일 쓰는 그릇을 빚습니다"></div>
<fieldset class="f"><legend>하는 일</legend><div class="chips">{kinds}</div></fieldset>
<fieldset class="f"><legend>느낌</legend><div class="chips">{moods}</div></fieldset>
<a class="btn big" id="mk-go" href="{up}inquiry/">이 느낌으로 제작문의</a></form>
<div class="mk-v" id="mk-v" data-mood="plain" aria-live="polite"><div class="mk-top"><b></b><span></span></div><div class="mk-main"><p class="mk-h"></p><p class="mk-p"></p><span class="mk-b"></span></div><div class="mk-mark" aria-hidden="true"><i></i></div></div>
</div></div></section>'''


# ---------- 제작사례 ----------
def works(up):
    fs = ''.join(f'<button type="button" data-f="{k}" aria-pressed="{"true" if k == "all" else "false"}">{t}</button>' for k, t in [('all', '전체')] + GROUPS)
    return head('제작사례', '직접 만든 홈페이지 열두 곳입니다. 사진이 아니라 지금 열려 있는 사이트이니, 사례를 읽고 실제 주소로 들어가 눌러 보세요.') + f'''
<section class="sec tight"><div class="wrap"><div class="filter" role="group" aria-label="사례 고르기">{fs}</div>
<div class="grid all">{''.join(card(w, up, lead=i in (0, 7)) for i, w in enumerate(LIST))}</div></div></section>{cta(up)}'''


def work(w, nxt):
    def body(up):
        thumbs = ''.join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}" data-src="{up}img/{w["id"]}-{i}.webp" data-t="{s}">{img(w, i, up, s, small=True)}<span>{s}</span></button>' for i, s in enumerate(w['shots']))
        d = w.get('d3')
        d3 = f'''<section class="d3" style="--c:{w['color']};--k:{w['ink']}"><div class="wrap"><div><h2>{d['name']}</h2><p>{d['text']}</p><a class="btn big inv" href="{d['url']}" target="_blank" rel="noopener">3D로 들어가기{ico('arrow-up-right')}</a></div>{img(w, d['img'], up, d['name'] + ' 화면')}</div></section>''' if d else ''
        return f'''<section class="whead"><div class="wrap"><p class="crumb"><a href="{up}works/">제작사례</a> / {w['kind']}</p><h1>{w['full']}</h1><p>{w['line']}</p>
<a class="btn big" href="{w['url']}" target="_blank" rel="noopener">사이트 열기{ico('arrow-up-right')}</a></div></section>
<section class="view" style="--c:{w['color']}"><div class="wrap"><figure><div class="stage" style="view-transition-name:w-{w['id']}">{img(w, 0, up, w['full'] + ' ' + w['shots'][0], lazy=False)}</div><figcaption>{w['shots'][0]}</figcaption></figure>{phone(w, up)}</div>
<div class="wrap"><div class="thumbs" role="group" aria-label="화면 둘러보기">{thumbs}</div></div></section>
<section class="sec"><div class="wrap story"><div><h2>이렇게 생각하고 만들었습니다</h2>{''.join(f'<p>{p}</p>' for p in w['about'])}</div>
<dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in w['has'])}</dl></div></section>{d3}
<section class="nextw"><div class="wrap"><a href="{up}works/{nxt['id']}/"><span>다음 사례</span><b>{nxt['full']}</b>{img(nxt, 0, up, '', small=True)}</a></div></section>{cta(up)}'''
    return body


# ---------- 제작비용 ----------
PLANS = [
 ('작가와 갤러리', '작품 목록과 크게 보기, 작가노트, 전시 기록을 갖춘 구성입니다. 작품 수와 글의 분량에 따라 값이 달라집니다.', 'kimjunyoung'),
 ('매장과 쇼핑몰', '상품 목록과 찜, 장바구니, 회원, 문의 관리를 붙입니다. 제작 기간은 5~8주이고, 결제 회사 계약과 심사 기간은 따로 잡아야 합니다.', 'tmecca'),
 ('3D 전시장', '작품이나 상품을 걸어 둔 공간을 걸어 다니게 합니다. 공간의 크기와 걸 작품의 수를 보고 정합니다.', 'artfeast'),
 ('교육과 서비스', '수업 차례와 자료실, 사전, 지도처럼 찾고 누르는 기능이 많은 사이트입니다. 기능 목록을 함께 적는 일부터 합니다.', 'haobang-chinese'),
]


def price(up):
    plans = ''.join(f'''<li>{img(BY[k], 3 if k == 'artfeast' else 0, up, BY[k]['full'] + ' 화면', small=True)}<div><h3>{t}</h3><p>{p}</p><a class="more" href="{up}works/{k}/">{BY[k]['name']} 사례{ico('arrow-right')}</a></div><b>상담 후 견적</b></li>''' for t, p, k in PLANS)
    more = [('제작비용 정책', ['모든 비용은 부가세 별도입니다', '세부 페이지는 12페이지 기준이며, 넘으면 협의 후 추가될 수 있습니다', '한 페이지 사이트나 6페이지 이하는 협의 후 낮아질 수 있습니다', '기본 기능 밖의 기능을 요청하시면 추가될 수 있습니다', '디자인 시안은 별도로 제공하지 않습니다', '다국어 사이트는 문의해 주세요']),
            ('준비해 주실 소재', ['로고와 제품 이미지는 원본 파일로 주세요', '동영상은 mp4로 주세요', '로고 디자인과 제품 촬영은 하지 않습니다', '무료 웹폰트를 쓰며, 유료 글꼴은 사용권과 함께 주셔야 합니다', '사용권이 필요한 이미지와 영상은 협의해서 정합니다']),
            ('유지보수', ['제작 후 1개월은 무상입니다', '그 뒤의 유지보수 비용은 없습니다', '관리자 화면으로 직접 고치는 방법을 안내해 드립니다', '계속 맡기실 때는 별도 계약으로 진행합니다', '쇼핑몰은 보안 인증서(SSL)가 꼭 필요하며 협의해서 진행합니다'])]
    return head('제작비용', '기본형의 값과 거기 담기는 것, 값이 달라지는 까닭을 먼저 적어 둡니다.') + f'''
<section class="sec tight"><div class="wrap"><div class="basic"><div><h2>기본형</h2><p class="won"><b>{PRICE}</b>만원부터 <small>부가세 별도</small></p><p>처음 홈페이지를 갖는 가게와 작가, 작은 단체에 맞습니다. 제작 기간은 실무 협의 후 3~5주입니다.</p><a class="btn big" href="{up}inquiry/">제작문의</a></div>
<ul class="ticks">{''.join(f'<li>{ico("check")}{x}</li>' for x in BASIC)}</ul></div></div></section>
<section class="sec"><div class="wrap"><h2>기능이 더 필요할 때</h2><p class="lead">같은 쇼핑몰이라도 상품이 열 개일 때와 천 개일 때는 일이 다릅니다. 그래서 숫자를 먼저 걸어 두지 않고, 필요한 것을 들은 다음 항목별로 적어 드립니다.</p><ul class="plans">{plans}</ul></div></section>
<section class="sec gray"><div class="wrap"><h2>미리 알아 두실 것</h2><div class="three">{''.join(f'<div><h3>{t}</h3><ul>{"".join(f"<li>{x}</li>" for x in l)}</ul></div>' for t, l in more)}</div></div></section>
<section class="sec"><div class="wrap narrow"><h2>값에 관해 자주 묻는 질문</h2>{faq([FAQ[0], FAQ[3], FAQ[9], FAQ[7], FAQ[8]])}</div></section>{cta(up)}'''


# ---------- 제작 안내 ----------
STEPS = [
 ('문의를 받고 상담합니다', '무엇을 하는 곳인지, 누가 찾아왔으면 하는지, 지금 무엇이 불편한지 듣습니다. 옵티안의 기획자와 개발자가 답해 드립니다.', '전화, 메일, 제작문의 가운데 편한 것으로 연락해 주세요'),
 ('실무 협의로 범위를 정합니다', '페이지 수와 기능을 정하고 비용과 기간을 확정합니다. 제작사례를 함께 보면서 색과 글꼴, 구성의 방향도 이때 정합니다.', '디자인 시안은 별도로 제공하지 않습니다'),
 ('소재를 받습니다', '로고와 제품 이미지, 소개 글을 받습니다. 글이 없으면 들려주신 이야기를 바탕으로 정리합니다.', '이미지는 원본 파일로, 동영상은 mp4로 주세요'),
 ('AI와 함께 만듭니다', '정한 방향대로 화면을 만들고 글과 사진을 넣습니다. AI가 초안과 코드를 만들고, 사람이 하나씩 읽고 눌러 보며 고칩니다.', '일반 홈페이지는 3~5주, 쇼핑몰은 5~8주 정도 걸립니다'),
 ('열고 나서 1개월을 살핍니다', '도메인과 서버를 연결해 문을 열고, 관리자 화면에서 글과 사진을 고치는 방법을 안내해 드립니다. 1개월 동안은 무상으로 유지보수합니다.', '그 뒤에 계속 맡기실 때는 별도 계약으로 진행합니다'),
]


def guide(up):
    steps = ''.join(f'<li><h2>{a}</h2><p>{b}</p><p class="note">{c}</p></li>' for a, b, c in STEPS)
    prep = [('작가', '작품 사진과 제목, 크기, 재료, 만든 해. 작가노트와 전시 이력이 있으면 더 좋습니다.', 'ohyoungsook'), ('가게', '대표 상품 사진과 값, 영업시간과 주소. 가게 앞 사진 한 장이 길 찾기에 도움이 됩니다.', 'tmecca'), ('교회와 단체', '모이는 시간과 장소, 하는 일, 소식을 올릴 사람. 유튜브가 있으면 주소를 알려 주세요.', 'studioc')]
    return head('제작 안내', '처음 연락하신 날부터 홈페이지를 여는 날까지, 무슨 일을 어떤 차례로 하는지 적었습니다.') + f'''
<section class="sec tight"><div class="wrap steps-g"><div class="steps-v">{img(BY['ohyoungsook'], 1, up, '오영숙 작가 홈페이지의 작품 구역', lazy=False)}<p>오영숙 작가 홈페이지에서 관람객이 그림 앞을 걷는 장면</p></div><ol class="steps">{steps}</ol></div></section>
<section class="sec gray"><div class="wrap"><h2>무엇을 준비하면 될까요?</h2><p class="lead">로고와 제품 이미지는 꼭 필요합니다. 나머지는 있는 것부터 보내 주시면 글로 정리해 드립니다.</p><div class="prep">{''.join(f'<div>{img(BY[k], 0, up, BY[k]["full"] + " 화면", small=True)}<h3>{t}</h3><p>{p}</p></div>' for t, p, k in prep)}</div></div></section>
<section class="sec"><div class="wrap narrow"><h2>만들기 전에 자주 묻는 질문</h2>{faq([FAQ[i] for i in (2, 3, 4, 5, 6, 9)])}</div></section>{cta(up)}'''


# ---------- 소개 ----------
def about(up):
    ai = ['자료를 읽고 갈래를 나눕니다', '소개 글과 설명의 초안을 씁니다', '화면 구성을 여러 벌 그려 봅니다', '코드를 쓰고 오류를 찾습니다']
    hu = ['무엇을 맨 앞에 둘지 정합니다', '이름과 날짜, 숫자가 맞는지 확인합니다', '색과 글꼴, 움직임을 고릅니다', '휴대폰을 들고 직접 눌러 봅니다']
    wall = ''.join(f'<a href="{up}works/{w["id"]}/">{img(w, 0, up, w["full"], small=True)}</a>' for w in WORKS)
    rules = ['비용은 기본형 {0}만원부터, 부가세 별도'.format(PRICE), '12페이지 기준, 반응형으로 제작', '글과 사진을 직접 고치는 관리자 화면 제공', '일반 홈페이지 3~5주, 쇼핑몰 5~8주', '제작 후 1개월 무상 유지보수, 그 뒤 유지보수 비용 없음']
    return head('옵티안이 만드는 AI 홈페이지', '2012년에 문을 연 웹 개발 전문 기업 옵티안이 AI로 홈페이지를 만듭니다.') + f'''
<section class="sec tight"><div class="wrap narrow prose"><p>옵티안은 2012년 7월 30일 창립한 뒤 웹 개발과 웹 기획, 웹사이트 제작을 해 왔습니다. 혁신과 창조, 열정, 휴머니즘이 옵티안을 움직이는 힘입니다.</p>
<p>작은 가게와 작가, 교회가 홈페이지를 미루는 까닭은 비슷합니다. 값이 부담스럽고, 글을 쓰기 어렵고, 만들어도 남들과 똑같아 보일까 걱정합니다. AI를 쓰면 자료를 정리하고 글을 다듬고 코드를 쓰는 시간이 줄어듭니다. 그래서 기본형을 {PRICE}만원부터 만들 수 있습니다.</p>
<p>남은 하나는 여전히 사람의 일입니다. 그곳만의 이야기를 찾아내고, 어울리는 색을 고르고, 덜어 낼 것을 정하는 일입니다. 화가의 홈페이지는 그 화가의 그림에서 색을 가져오고, 고지도를 파는 가게는 낡은 종이를 가장 크게 보여 줍니다.</p></div></section>
<section class="sec gray"><div class="wrap"><h2>AI가 하는 일, 사람이 하는 일</h2><div class="two"><div><h3>AI에게 맡깁니다</h3><ul>{''.join(f'<li>{x}</li>' for x in ai)}</ul></div><div class="on"><h3>사람이 직접 합니다</h3><ul>{''.join(f'<li>{x}</li>' for x in hu)}</ul></div></div></div></section>
<section class="sec"><div class="wrap cost-l"><div><h2>제작 원칙은 옵티안 그대로입니다</h2><p class="lead">AI로 만들어 기본 비용은 낮췄지만 분량과 기간, 유지보수의 기준은 옵티안 본 사이트와 같습니다. 워드프레스로 만드는 홈페이지가 필요하시면 본 사이트에서 안내해 드립니다.</p><a class="more" href="{MAIN}">옵티안 본 사이트{ico('arrow-up-right')}</a></div><ul class="ticks">{''.join(f'<li>{ico("check")}{x}</li>' for x in rules)}</ul></div></section>
<section class="wall" aria-label="만든 홈페이지">{wall}</section>{cta(up)}'''


# ---------- 제작문의 ----------
def inquiry(up):
    kinds = ''.join(f'<label><input type="radio" name="kind" value="{t}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, t in enumerate(['기본형 홈페이지', '작가와 갤러리', '매장과 쇼핑몰', '3D 전시장', '교육과 서비스', '아직 모르겠어요']))
    have = ''.join(f'<label><input type="checkbox" name="have" value="{t}"><span>{t}</span></label>' for t in ['사진', '소개 글', '로고', '도메인', '지금 쓰는 홈페이지'])
    opts = '<option value="">고르지 않음</option>' + ''.join(f'<option>{w["full"]}</option>' for w in WORKS)
    tel = lambda n, h: f'<li>{ico("device-mobile")}<span><a href="tel:{n.replace("-", "")}">{n}</a><small>{h}</small></span></li>'
    ways = tel(S['phone'], S['hours']) + tel(S['phone2'], S['hours2']) + f'<li>{ico("envelope-simple")}<a href="mailto:{S["email"]}">{S["email"]}</a></li>'
    after = '메일 프로그램이 열립니다. 보내기를 눌러야 문의가 들어옵니다. 메일 프로그램이 열리지 않으면 아래 내용을 복사해서 ' + S['email'] + '로 보내 주세요.'
    return head('제작문의', '아는 만큼만 적어 주세요. 비어 있는 칸은 이야기하면서 채우면 됩니다.') + f'''
<section class="sec tight"><div class="wrap ask"><form id="ask" novalidate data-mail="{escape(S['email'])}">
<div class="row"><div class="f"><label for="a-n">이름이나 상호 <i>필수</i></label><input id="a-n" name="name" autocomplete="name" required><p class="err" id="e-n" hidden>이름이나 상호를 적어 주세요.</p></div>
<div class="f"><label for="a-c">답을 받을 연락처 <i>필수</i></label><input id="a-c" name="contact" autocomplete="email" required><p class="hint">메일 주소나 전화번호</p><p class="err" id="e-c" hidden>답을 드릴 메일 주소나 전화번호를 적어 주세요.</p></div></div>
<fieldset class="f"><legend>어떤 홈페이지인가요?</legend><div class="chips">{kinds}</div></fieldset>
<fieldset class="f"><legend>가지고 있는 것</legend><div class="chips">{have}</div></fieldset>
<div class="row"><div class="f"><label for="a-w">마음에 든 제작사례</label><select id="a-w" name="work">{opts}</select></div>
<div class="f"><label for="a-d">열고 싶은 때</label><input id="a-d" name="when"><p class="hint">예: 3월 전시 전까지</p></div></div>
<div class="f"><label for="a-m">하시는 일과 바라는 점 <i>필수</i></label><textarea id="a-m" name="msg" rows="7" required></textarea><p class="err" id="e-m" hidden>하시는 일을 한 줄이라도 적어 주세요.</p></div>
<button class="btn big" type="submit">메일로 제작문의</button><p class="hint">버튼을 누르면 옵티안의 <a href="{PRIVACY}" target="_blank" rel="noopener">개인정보처리방침</a>을 읽고 동의한 것으로 봅니다. 적으신 내용은 이 화면에 저장되지 않습니다.</p>
<div class="done" id="done" hidden tabindex="-1"><h2>문의 내용을 정리했습니다</h2><p>{after}</p><pre id="out"></pre><button class="btn line" type="button" id="copy">{ico('copy')}<span>내용 복사</span></button></div></form>
<aside><h2>이렇게 적어 주시면 답이 빨라집니다</h2><p>“도자기 공방입니다. 그릇 사진이 서른 장쯤 있고, 체험 수업 신청을 받고 싶어요. 지금은 인스타그램만 씁니다.”</p><p>하는 일, 가진 자료, 홈페이지로 하고 싶은 일. 이 세 가지면 충분합니다.</p><ul class="ways">{ways}</ul><p>파일을 함께 보내시려면 메일에 붙이거나 <a href="{MAIN}products/inquiry/" target="_blank" rel="noopener">옵티안 본 사이트의 제작문의</a>를 이용해 주세요.</p></aside></div></section>'''


ORDER = [BY[k] for k in 'tmecca kimjunyoung ohyoungsook studioc artfeast haobang-chinese namu godpainter haobang-korean hogai kcaf kimnammin'.split()]
LIST = [BY[k] for k in 'tmecca ohyoungsook kimnammin kimjunyoung studioc haobang-chinese kcaf artfeast haobang-korean namu godpainter hogai'.split()]
WHO = '작가와 가게, 교회와 회사'

page('', f'{SITE} | AI 홈페이지 제작, {PRICE}만원부터', f'{WHO}의 홈페이지를 AI와 사람이 함께 만듭니다. 기본형 {PRICE}만원부터. 티메카와 작가 홈페이지 등 직접 만든 사이트 열두 곳을 살펴보세요.', home, cls='home')
page('works/', f'제작사례 | {SITE}', '티메카와 오영숙, 김남민, 김준영 작가 홈페이지, 3D 전시장, 교회와 교육 사이트까지. 직접 만든 홈페이지 열두 곳을 소개합니다.', works, 'works')
for i, w in enumerate(LIST):
    page(f'works/{w["id"]}/', f'{w["full"]} | 제작사례 | {SITE}', w['line'] + '. ' + w['about'][0].split('. ')[0] + '.', work(w, LIST[(i + 1) % len(LIST)]), 'works')
page('price/', f'제작비용, 기본형 {PRICE}만원부터 | {SITE}', f'AI 홈페이지 제작 기본형은 {PRICE}만원부터입니다. 부가세 별도, 12페이지 기준, 제작 기간 3~5주, 1개월 무상 유지보수.', price, 'price')
page('guide/', f'제작 안내 | {SITE}', '상담부터 실무 협의, 제작, 1개월 무상 유지보수까지 홈페이지를 만드는 차례와 준비할 자료를 안내합니다.', guide, 'guide')
page('about/', f'회사소개 | {SITE}', '2012년 창립한 웹 개발 전문 기업 옵티안이 AI로 홈페이지를 만듭니다. AI가 하는 일과 사람이 하는 일, 제작 원칙을 소개합니다.', about, 'about')
page('inquiry/', f'제작문의 | {SITE}', '하시는 일과 가진 자료를 적어 주시면 어울리는 구성과 드는 값을 정리해서 답해 드립니다.', inquiry, 'inquiry')
urls = [''] + [k + '/' for k, _ in NAV] + ['inquiry/'] + [f'works/{w["id"]}/' for w in LIST]
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{S["base"]}{u}</loc></url>\n' for u in urls) + '</urlset>\n')
(ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {S["base"]}sitemap.xml\n')
print('만듦:', 6 + len(LIST), '페이지')
