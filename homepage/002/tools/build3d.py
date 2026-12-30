# 3D 갤러리용 그림(중간 크기)과 배치 자료. S의 dl/tex에 작품 원본 jpg가 있어야 한다
import json,os,glob
from PIL import Image
S='/private/tmp/claude-501/s/116496071392/scratchpad/'; P='/Users/jatu/app/kart/homepage/002/'
for d in('img/m','img/l','src','lib','bin'): os.makedirs(P+d,exist_ok=True)
D=json.loads(open('/Users/jatu/app/kart/homepage/001/data.js',encoding='utf-8').read().split('window.KCAF=')[1].rstrip().rstrip(';'))
for w in D['works']:
    im=Image.open(S+f"dl/tex/{w['id']}.jpg").convert('RGB')
    m=im.copy(); m.thumbnail((768,768)); m.save(P+f"img/m/{w['id']}.webp",quality=82,method=6)
    l=im.copy(); l.thumbnail((1500,1500)); l.save(P+f"img/l/{w['id']}.webp",quality=84,method=6)
    a=im.resize((1,1),Image.BOX).getpixel((0,0)); w['c']='#%02x%02x%02x'%a
# 명단이 있는 해에는 그해 명단에 있는 작가의 그림을 건다
Y=[r['y'] for r in D['rooms']]; have={r['y'] for r in D['rooms'] if r['people']}
cap={y:7 for y in Y}; cap[2022]=8; cap[2026]=8; hang={y:[] for y in Y}
yrs=lambda w:{int(k) for k in D['who'].get(w['who'],{})}
online=[w for w in D['works'] if w.get('v')]; own=[w for w in D['works'] if not w.get('v')]
# 세 작가의 그림을 층마다 고르게, 같은 작가가 붙지 않게 섞는다
import random; random.seed(26)
random.shuffle(online); by={}
for w in own: by.setdefault(w['who'],[]).append(w)
own=[by[k][i] for i in range(13) for k in by if i<len(by[k])]
def cost(w,y): return (0 if y in have and y in yrs(w) else 1 if y not in have else 9)
left=[]
for w in own+sorted(online,key=lambda w:len(yrs(w)&have)):
    c=[y for y in Y if len(hang[y])<cap[y] and cost(w,y)<9]
    lim=[y for y in c if sum(not x.get('v') for x in hang[y])<3] if not w.get('v') else c
    c=lim or c
    if not c: left.append(w); continue
    y=min(c,key=lambda y:(len(hang[y])/cap[y]+(.15 if y not in have else 0),random.random())); hang[y].append(w)
for w in left:
    y=min(Y,key=lambda y:(y in have,len(hang[y]))); hang[y].append(w)
for y in Y:
    a=[w for w in hang[y] if not w.get('v')]; b=[w for w in hang[y] if w.get('v')]; o=[]
    while a or b:
        if b: o.append(b.pop())
        if b and len(b)>len(a): o.append(b.pop())
        if a: o.append(a.pop())
    hang[y]=o
bad=[(y,w['who']) for y in Y for w in hang[y] if y in have and y not in yrs(w)]
print({y:len(hang[y]) for y in Y},sum(map(len,hang.values())),'어긋남',bad)
D['hang']={y:[w['id'] for w in hang[y]] for y in Y}
open(P+'src/data.js','w').write('// 001의 자료와 그림을 거는 순서. tools/build3d.py가 만든다\nexport default '+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
