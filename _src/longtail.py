"""검색어 맞춤 숫자별 페이지: /pyeong/<㎡>/ 와 /age/<나이>/.
build.py 가 import 해서 head, top, foot, faq 함수를 넘겨 준다. 나이 페이지는 빌드 연도 기준이라 해가 바뀌면 다시 빌드해야 한다."""
import math, datetime

PM = 400 / 121          # 1평 = 3.3058㎡
RATE = 0.76             # 아파트 전용률 가정
SQM = list(range(10, 41)) + [43, 46, 49, 51, 55, 59, 62, 66, 69, 74, 76, 79, 82, 84, 85, 89, 95, 99, 101, 105, 108, 110, 112, 113, 114, 115, 117, 120, 125, 132, 135, 148, 165]
AGES = list(range(1, 81))
ZODIAC = ['원숭이', '닭', '개', '돼지', '쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양']
GAN = '경신임계갑을병정무기'
JI = '신유술해자축인묘진사오미'

CSS = (".lt .big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 18px}.lt .big b{font:600 clamp(40px,7vw,64px)/1 'IBM Plex Mono',monospace;letter-spacing:-.03em;color:var(--acc)}"
       ".lt .big span{color:var(--mute);font-size:16px}.lt .facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px;margin:18px 0}"
       ".lt .facts div{background:var(--surface);border-radius:10px;padding:14px 16px}.lt .facts span{display:block;font-size:13.5px;color:var(--mute)}.lt .facts b{font:600 19px/1.35 'IBM Plex Mono',monospace}.lt .facts b small{font:500 13px 'IBM Plex Sans KR';color:var(--mute)}"
       ".ltbl{width:100%;border-collapse:collapse;font-size:15px;margin:12px 0 4px}.ltbl th,.ltbl td{padding:9px 10px;border-top:1px solid var(--line);text-align:right;white-space:nowrap}"
       ".ltbl th:first-child,.ltbl td:first-child{text-align:left}.ltbl thead th{font-weight:600;color:var(--mute);font-size:13px;border-top:0}.ltbl td{font-family:'IBM Plex Mono',monospace}.ltbl td.t{font-family:inherit}"
       ".ltbl tr.now td{background:var(--acc-soft);font-weight:600}.ltbl a{color:inherit}.tblwrap{overflow-x:auto;border-radius:14px;background:var(--surface);padding:0 8px}"
       ".lt h2{margin-top:44px}.lt .nums{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.lt .nums a{padding:6px 10px;border-radius:8px;background:var(--surface);text-decoration:none;font:500 14px 'IBM Plex Mono',monospace;color:var(--ink)}"
       ".lt .nums a[aria-current]{background:var(--acc);color:#fff}.lt .go{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-weight:600}")

def f(x, d=2):
    s = f'{x:,.{d}f}'.rstrip('0').rstrip('.') if d else f'{round(x):,}'
    return s

def nums(r, items, cur, url, label):
    return '<div class="nums">' + ''.join(f'<a href="{r}{url}/{v}/"{" aria-current=page" if v == cur else ""}>{label(v)}</a>' for v in items) + '</div>'

# ---------- 평수 ----------
def py_kind(m):
    if m < 20: return '원룸', f'{m}㎡는 침대와 책상이 들어가는 작은 원룸 크기예요. 고시원 방이 보통 5~10㎡, 일반 원룸이 16~23㎡ 정도라 원룸 가운데서도 {"작은" if m < 16 else "보통"} 편이에요.'
    if m < 33: return '원룸, 오피스텔', f'{m}㎡는 원룸이나 1.5룸, 소형 오피스텔에서 많이 보는 크기예요. 오피스텔은 계약면적으로 광고하는 경우가 많아서, 같은 숫자라도 실제로 쓰는 전용면적은 절반 정도일 수 있어요.'
    if m < 50: return '투룸, 소형 아파트', f'{m}㎡는 투룸 빌라나 소형 아파트에서 보는 크기예요. 아파트 전용면적이라면 방 2개, 화장실 1개 구성이 많아요.'
    if m < 70: return '소형 아파트', f'{m}㎡는 아파트 전용면적으로 보면 59㎡(옛 24~25평형) 근처의 소형 아파트예요. 방 3개, 화장실 2개 구성이 흔해요.'
    if m < 95: return '중형 아파트', f'{m}㎡는 아파트 전용면적으로 보면 84㎡(옛 32~34평형) 근처의 중형 아파트예요. 국민주택규모 상한이 85㎡라서 가장 많이 짓는 크기예요.'
    if m < 125: return '중대형 아파트', f'{m}㎡는 아파트 전용면적으로 보면 38~45평형대 중대형이에요. 방 4개 구성도 나오는 크기예요.'
    return '대형 아파트', f'{m}㎡는 아파트 전용면적으로 보면 50평형 이상 대형 평형이에요.'

def py_page(m, r, H):
    p = m / PM
    kind, desc = py_kind(m)
    side = math.sqrt(m)
    w = next((a for a in [3, 4, 5, 6, 7, 8, 9, 10, 12] if a * a >= m * 0.6 and m / a >= a), round(side))
    near = [x for x in range(max(5, m - 5), m + 6)]
    rows = ''.join(f'<tr{" class=now" if x == m else ""}><td>{f"<a href={chr(34)}{r}pyeong/{x}/{chr(34)}>{x}㎡</a>" if x in SQM and x != m else f"{x}㎡"}</td><td>{f(x / PM)}평</td><td>{f(x / RATE, 1)}㎡ ({f(x / RATE / PM, 1)}평형)</td></tr>' for x in near)
    sup = ''
    if m >= 39:
        sup = (f'<h2>{m}㎡가 아파트 전용면적이라면</h2><p>아파트 평형은 보통 공급면적 기준으로 불러요. 전용면적 {m}㎡에 계단, 복도 같은 주거 공용면적을 더하면 전용률 76% 기준으로 공급면적은 약 {f(m / RATE, 1)}㎡, '
               f'평형으로는 약 {f(m / RATE / PM, 1)}평형이에요. 단지마다 전용률이 72~80%로 달라서 {f(m / 0.80 / PM, 0)}~{f(m / 0.72 / PM, 0)}평형 사이로 불릴 수 있어요.</p>'
               f'<p>반대로 공급면적이 {m}㎡라면 전용면적은 약 {f(m * RATE, 1)}㎡({f(m * RATE / PM, 1)}평)예요.</p>')
    else:
        sup = (f'<h2>오피스텔이나 원룸 광고의 {m}㎡</h2><p>원룸, 오피스텔 광고에는 전용면적, 공급면적, 계약면적이 섞여 나와요. 오피스텔은 전용률이 50~60%라서 계약면적 {m}㎡라면 실제 전용은 약 {f(m * 0.5, 1)}~{f(m * 0.6, 1)}㎡({f(m * 0.5 / PM, 1)}~{f(m * 0.6 / PM, 1)}평)일 수 있어요. '
               f'계약 전에 건축물대장이나 등기부등본의 전용면적을 꼭 확인하세요.</p>')
    qa = [
        [f'{m}㎡는 몇 평인가요?', f'{m}㎡는 약 {f(p)}평이에요. 제곱미터에 0.3025를 곱해서 계산해요. {m} × 0.3025 = {f(m * 0.3025, 3)}이에요.'],
        [f'{m}제곱미터는 몇 평형 아파트인가요?', f'전용면적이 {m}㎡라면 공급면적 기준으로 약 {f(m / RATE / PM, 0)}평형이라고 불러요. 공급면적이 {m}㎡라면 그대로 {f(p, 1)}평형이에요.'],
        [f'{f(p, 1)}평은 넓은 편인가요?', desc],
    ]
    title = f'{m}㎡ 몇 평? {m}m2 평수는 {f(p, 1)}평 (제곱미터 평 변환)'
    d = f'{m}㎡(제곱미터)는 약 {f(p)}평이에요. 아파트 전용면적이라면 약 {f(m / RATE / PM, 0)}평형, 오피스텔 계약면적이라면 실제 전용은 더 작아요. 주변 면적 평수표와 계산 방법까지 정리했어요.'
    body = f'''<main class="wrap lt"><div class="prose">
  <div class="head rise"><h1>{m}㎡는 몇 평일까요</h1><p class="lead">{m}제곱미터를 평으로 바꾸면 이렇게 돼요.</p></div>
  <div class="big"><b>{f(p)}평</b><span>{m}㎡ × 0.3025</span></div>
  <div class="facts">
    <div><span>평수 (소수 첫째 자리)</span><b>{f(p, 1)}<small>평</small></b></div>
    <div><span>전용면적이면 공급면적 약</span><b>{f(m / RATE, 1)}<small>㎡</small></b></div>
    <div><span>정사각형이면 한 변</span><b>{f(side, 2)}<small>m</small></b></div>
    <div><span>평방피트</span><b>{f(m * 10.7639, 0)}<small>ft²</small></b></div>
  </div>
  <p>{desc} 가로 {w}m라면 세로는 약 {f(m / w, 1)}m인 셈이에요.</p>
  {sup}
  <h2>{m}㎡ 주변 평수표</h2>
  <p>링크가 있는 숫자는 따로 정리한 페이지로 이동해요.</p>
  <div class="tblwrap"><table class="ltbl"><thead><tr><th>제곱미터</th><th>평</th><th>전용이면 공급면적 (평형)</th></tr></thead><tbody>{rows}</tbody></table></div>
  <h2>계산 방법</h2>
  <div class="formula">평 = 제곱미터 × 0.3025  (1평 = 400/121㎡ = 약 3.3058㎡)
{m}㎡ = {m} × 0.3025 = {f(m * 0.3025, 4)}평</div>
  <p>공급면적 추정은 아파트 전용률 76%를 기준으로 한 참고값이에요. 정확한 면적은 등기부등본, 건축물대장, 분양 공고문에서 확인하세요.</p>
  <a class="go" href="{r}pyeong/">다른 숫자는 평수 계산기에서 바로 계산하기 →</a>
  <h2>다른 면적도 보기</h2>
  {nums(r, SQM, m, 'pyeong', lambda v: f'{v}㎡')}
</div></main>'''
    return H['head'](title, d, r, f'<style>{CSS}</style>', f'pyeong/{m}') + H['top'](r, 'pyeong') + body + H['faq'](r, qa) + H['foot'](r) + '\n</body>\n</html>\n'

# ---------- 나이 ----------
def ganji(y):
    return GAN[y % 10] + JI[y % 12]

def school(y, Y):
    k = Y - y  # 연 나이
    if k <= 6: return None
    names = {7: '초등학교 1학년', 8: '초등학교 2학년', 9: '초등학교 3학년', 10: '초등학교 4학년', 11: '초등학교 5학년', 12: '초등학교 6학년', 13: '중학교 1학년', 14: '중학교 2학년', 15: '중학교 3학년', 16: '고등학교 1학년', 17: '고등학교 2학년', 18: '고등학교 3학년'}
    return names.get(k)

def pension(y):
    if y <= 1952: return 60
    if y <= 1956: return 61
    if y <= 1960: return 62
    if y <= 1964: return 63
    if y <= 1968: return 64
    return 65

def age_page(n, r, H, Y):
    y_after, y_before = Y - n, Y - n - 1   # 만 나이: 생일 지남 / 생일 전
    y_yeon, y_sen = Y - n, Y - n + 1       # 연 나이, 세는 나이
    z = lambda y: ZODIAC[y % 12] + '띠'
    rows = ''.join(f'<tr{" class=now" if a == n else ""}><td class="t">{f"<a href={chr(34)}{r}age/{a}/{chr(34)}>{a}세</a>" if a != n and a in AGES else f"{a}세"}</td><td>{Y - a}년생 / {Y - a - 1}년생</td><td>{Y - a}년생</td><td>{Y - a + 1}년생</td></tr>' for a in range(max(1, n - 3), min(100, n + 4)))
    sc = school(y_yeon, Y)
    lines = []
    if sc: lines.append(f'{Y}년에 {y_yeon}년생은 {sc}이에요(학교는 연 나이 기준, 3월 1일 입학).')
    if Y - y_yeon == 19: lines.append(f'{y_yeon}년생은 {Y}년 1월 1일부터 술, 담배를 살 수 있어요. 청소년보호법은 생일과 상관없이 연 나이 19세가 되는 해 1월 1일부터 성인으로 봐요.')
    if 18 <= n <= 30: lines.append(f'대학에 바로 들어갔다면 {y_yeon}년생은 {str(y_yeon + 19)[2:]}학번이에요. 빠른 생일(1~2월생)로 일찍 입학한 사람은 {str(y_yeon + 18)[2:]}학번일 수 있어요.')
    if n >= 30: lines.append(f'{y_yeon}년생의 국민연금(노령연금) 받는 나이는 만 {pension(y_yeon)}세, {y_yeon + pension(y_yeon)}년부터예요. 대학에 바로 갔다면 {str(y_yeon + 19)[2:]}학번이에요.')
    if n >= 60: lines.append(f'{y_yeon}년생은 {y_yeon + 65}년에 만 65세가 되어 기초연금, 지하철 무임승차 같은 경로 우대 대상이 돼요.')
    extra = ''.join(f'<p>{t}</p>' for t in lines)
    qa = [
        [f'{Y}년에 {n}세는 몇 년생인가요?', f'만 나이 {n}세라면 올해 생일이 지난 사람은 {y_after}년생, 아직 생일 전인 사람은 {y_before}년생이에요. 연 나이로 {n}세는 {y_yeon}년생, 예전 세는 나이로 {n}살은 {y_sen}년생이에요.'],
        [f'{y_yeon}년생은 무슨 띠인가요?', f'{y_yeon}년생은 {ganji(y_yeon)}년 {z(y_yeon)}예요. 다만 1~2월 설날 전에 태어났다면 음력으로는 앞 해인 {y_yeon - 1}년 {z(y_yeon - 1)}로 보기도 해요.'],
        [f'{Y + 1}년에는 몇 살이 되나요?', f'{y_yeon}년생은 {Y + 1}년 생일이 지나면 만 {n + 1}세, 연 나이로는 1월 1일부터 {n + 1}세예요.'],
    ]
    title = f'{n}세 몇년생? {Y}년 만 {n}세 나이표 ({y_before}, {y_after}년생)'
    d = f'{Y}년 기준 만 {n}세는 생일이 지났으면 {y_after}년생, 생일 전이면 {y_before}년생이에요. 연 나이와 세는 나이 {n}살의 출생연도, 띠, 학년과 학번까지 한 번에 확인하세요.'
    body = f'''<main class="wrap lt"><div class="prose">
  <div class="head rise"><h1>{Y}년에 {n}세는 몇 년생일까요</h1><p class="lead">나이를 세는 방법에 따라 출생연도가 달라져요. 지금은 법과 공문서 모두 만 나이를 써요.</p></div>
  <div class="big"><b>{y_after}년생</b><span>만 {n}세, 올해 생일이 지난 경우</span></div>
  <div class="facts">
    <div><span>만 {n}세, 생일 전</span><b>{y_before}<small>년생 · {z(y_before)}</small></b></div>
    <div><span>만 {n}세, 생일 지남</span><b>{y_after}<small>년생 · {z(y_after)}</small></b></div>
    <div><span>연 나이 {n}세</span><b>{y_yeon}<small>년생 · {z(y_yeon)}</small></b></div>
    <div><span>세는 나이 {n}살</span><b>{y_sen}<small>년생 · {z(y_sen)}</small></b></div>
  </div>
  <p>만 나이는 태어난 날 0살에서 시작해 생일마다 한 살씩 늘어요. 그래서 같은 해에 만 {n}세인 사람은 생일에 따라 {y_before}년생과 {y_after}년생 두 가지예요. 연 나이는 올해 연도에서 태어난 연도를 뺀 값, 세는 나이는 거기에 1을 더한 예전 방식이에요.</p>
  <h2>{y_after}년생 정리</h2>
  <p>{y_after}년생은 {ganji(y_after)}년 {z(y_after)}이고, {Y}년 생일이 지나면 만 {n}세, 생일 전에는 만 {n - 1}세예요.</p>
  {extra}
  <h2>{n}세 앞뒤 나이표</h2>
  <div class="tblwrap"><table class="ltbl"><thead><tr><th>나이</th><th>만 나이 (생일 후 / 전)</th><th>연 나이</th><th>세는 나이</th></tr></thead><tbody>{rows}</tbody></table></div>
  <p>{Y}년 기준이에요. 생년월일을 넣어 정확한 만 나이와 다음 생일까지 남은 날을 보려면 만나이 계산기를 쓰세요.</p>
  <a class="go" href="{r}age/">만나이 계산기로 바로 계산하기 →</a>
  <h2>다른 나이도 보기</h2>
  {nums(r, AGES, n, 'age', lambda v: f'{v}세')}
</div></main>'''
    return H['head'](title, d, r, f'<style>{CSS}</style>', f'age/{n}') + H['top'](r, 'age') + body + H['faq'](r, qa) + H['foot'](r) + '\n</body>\n</html>\n'

HUBCSS = '<style>.hubnums{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.hubnums a{padding:6px 10px;border-radius:8px;background:var(--surface);text-decoration:none;font:500 14px "IBM Plex Mono",monospace;color:var(--ink)}</style>'
def hub_links(kind, r):
    return HUBCSS + _hub(kind, r).replace('class="nums"', 'class="hubnums"')
def _hub(kind, r):
    if kind == 'pyeong':
        return '<h2>제곱미터별 평수 바로 보기</h2><p>자주 찾는 면적을 숫자별로 정리했어요.</p>' + nums(r, SQM, None, 'pyeong', lambda v: f'{v}㎡')
    return '<h2>나이별 출생연도 바로 보기</h2><p>"47세 몇년생"처럼 나이로 출생연도를 찾을 때 눌러 보세요.</p>' + nums(r, AGES, None, 'age', lambda v: f'{v}세')

# 애드센스 승인 전까지 서치 콘솔 노출이 있던 숫자 페이지만 검색에 남긴다(2026-12-11 DG 결정).
# 나머지는 noindex,follow + 사이트맵 제외. 승인 나면 HIDE_UNTIL_ADSENSE = False 로 바꾸고 빌드.
HIDE_UNTIL_ADSENSE = True
KEEP_SQM = {17}
KEEP_AGES = {28, 49, 76}
NOINDEX = '<meta name="robots" content="noindex,follow">'

def _hide(html):
    return html.replace('<meta name="viewport"', NOINDEX + '\n<meta name="viewport"', 1)

def build_all(OUT, H, write):
    Y = datetime.date.today().year
    urls = []
    for m in SQM:
        h = py_page(m, '../../', H)
        if HIDE_UNTIL_ADSENSE and m not in KEEP_SQM: h = _hide(h)
        else: urls.append(f'pyeong/{m}/')
        write(f'pyeong/{m}/index.html', h)
    for n in AGES:
        h = age_page(n, '../../', H, Y)
        if HIDE_UNTIL_ADSENSE and n not in KEEP_AGES: h = _hide(h)
        else: urls.append(f'age/{n}/')
        write(f'age/{n}/index.html', h)
    return urls
