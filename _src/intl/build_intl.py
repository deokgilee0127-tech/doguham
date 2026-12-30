#!/usr/bin/env python3
"""떡도구 다국어판 빌더.
pages/<slug>.html 틀 + i18n/<lang>.json 문구 → OUT/<lang>/<slug>/index.html
틀 안 표시: {t:key} 이 페이지 문구, {g:key} 공통 문구, {T} 페이지 스크립트용 문구(JSON),
{R} 상대 루트, {L:slug} 같은 언어 링크, {MORE} 같은 묶음 도구, {FAQ} 자주 묻는 질문.
build.py 가 마지막에 run()을 부르고, 돌려받은 주소를 sitemap.xml 에 넣는다.
골라 켜기: run(..., pick={'korean-age': ['zh-tw', 'ja']}) 이면 그 도구와 언어만 만든다. 홈, 안내 페이지, 다른 도구는 만들지 않고
hreflang, 언어 메뉴, 위 메뉴, 관련 링크도 만든 페이지끼리만 잇는다. 안내 링크는 한국어 안내 페이지로 간다.
i18n/open/<lang>.json 이 있으면 그 언어 문구 위에 덮어쓴다(나라별 표, 출처, 자주 묻는 질문 추가)."""
import hashlib as _hl
def AV(name):
    import os as _o
    with open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), "..", "..", "assets", name), "rb") as f:
        return _hl.md5(f.read()).hexdigest()[:8]
import datetime, os, re, json

HERE = os.path.dirname(os.path.abspath(__file__))

# (코드, hreflang, og:locale, 언어 이름). 순서 = 언어 선택 메뉴 순서
LANGS = [
    ('en', 'en', 'en_US', 'English'),
    ('ja', 'ja', 'ja_JP', '日本語'),
    ('zh-tw', 'zh-Hant', 'zh_TW', '繁體中文'),
    ('es', 'es', 'es_ES', 'Español'),
    ('pt', 'pt', 'pt_BR', 'Português'),
    ('de', 'de', 'de_DE', 'Deutsch'),
    ('fr', 'fr', 'fr_FR', 'Français'),
]
# (slug, 묶음, 아이콘)
TOOLS = [
    ('bmi', 'calc', 'heartbeat'),
    ('percentage', 'calc', 'percent'),
    ('age', 'calc', 'cake'),
    ('days', 'calc', 'calendar-blank'),
    ('loan', 'calc', 'bank'),
    ('compound-interest', 'calc', 'piggy-bank'),
    ('area', 'calc', 'house-line'),
    ('word-counter', 'calc', 'text-aa'),
    ('compress', 'image', 'file-arrow-down'),
    ('resize', 'image', 'crop'),
    ('redact-pdf', 'image', 'eraser'),
    ('korean-age', 'korea', 'cake'),
    ('korean-size', 'korea', 'tag'),
]
GROUPS = ['calc', 'image', 'korea']
DOCS = ['about', 'privacy', 'contact']
GROUP_OF = {t[0]: t[1] for t in TOOLS}
ICON_OF = {t[0]: t[2] for t in TOOLS}

# 한국어 페이지와 같은 내용인 다국어 페이지 (hreflang 연결용). 한국어 slug → 다국어 slug
KO_MAP = {'': '', 'bmi': 'bmi', 'percent': 'percentage', 'age': 'age', 'dday': 'days',
          'count': 'word-counter', 'loan': 'loan', 'pyeong': 'area', 'compress': 'compress', 'pdf-mask': 'redact-pdf',
          'about': 'about', 'privacy': 'privacy', 'contact': 'contact'}
INTL_TO_KO = {v: k for k, v in KO_MAP.items()}


def _esc_rows(rows):
    return ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in row) + '</tr>' for row in rows)


def blocks(P):
    """나라별 보강 문단과 표(extra), 출처(src)."""
    out = ''
    for b in P.get('extra', []):
        out += f'<h2>{b["h"]}</h2>' + ''.join(f'<p>{x}</p>' for x in b.get('p', []))
        if 'rows' in b:
            head = ''.join(f'<th>{x}</th>' for x in b['head'])
            out += f'<div class="tblwrap"><table class="tbl{" txt" if b.get("txt") else ""}"><thead><tr>{head}</tr></thead><tbody>{_esc_rows(b["rows"])}</tbody></table></div>'
        out += ''.join(f'<p>{x}</p>' for x in b.get('after', []))
    if P.get('src'):
        out += f'<h2>{P["srcH"]}</h2><ul class="src">' + ''.join(f'<li><a href="{u}" rel="noopener" target="_blank">{t}</a></li>' for t, u in P['src']) + '</ul>' + (f'<p class="src">{P["upd"]}</p>' if P.get('upd') else '')
    return out


def alternates(site, intl_slug, pick=None):
    """다국어 slug 하나에 대한 hreflang 링크 묶음 (ko 포함, x-default = en)."""
    tail = (intl_slug + '/') if intl_slug else ''
    out = []
    if intl_slug in INTL_TO_KO:
        ko = INTL_TO_KO[intl_slug]
        out.append(f'<link rel="alternate" hreflang="ko" href="{site}/{ko + "/" if ko else ""}">')
    for code, hl, _, _ in LANGS:
        if pick is not None and code not in pick.get(intl_slug, []):
            continue
        out.append(f'<link rel="alternate" hreflang="{hl}" href="{site}/{code}/{tail}">')
    if pick is not None:  # 영어판이 없으면 x-default 도 없다
        return '\n'.join(out)
    out.append(f'<link rel="alternate" hreflang="x-default" href="{site}/en/{tail}">')
    return '\n'.join(out)


def age_static(body, P):
    """출생연도 표를 HTML에 미리 박는다(JS가 방문한 해로 다시 채운다)."""
    y = datetime.date.today().year
    z = P['js']['z']
    rows = ''.join(f'<tr data-y="{b}"><td>{b}</td><td>{max(0, y - b - 1)}</td><td>{y - b}</td><td>{y - b + 1}</td><td>{z[b % 12]}</td></tr>' for b in range(y, 1939, -1))
    return body.replace('{AGEROWS}', rows).replace('{AGEH}', P['js']['tbl'].replace('#', str(y)))


SHOE_EU = {220: 35, 225: 35.5, 230: 36, 235: 37, 240: 38, 245: 38.5, 250: 39.5, 255: 40, 260: 41, 265: 42, 270: 42.5, 275: 43, 280: 44, 285: 44.5, 290: 45, 295: 46, 300: 46.5}


def shoe_static(body, P, code):
    """신발 표를 HTML에 미리 박는다. shoe_loc(나라별 칸)이 있으면 한 칸 더."""
    dec = ',' if code in ('es', 'pt', 'de', 'fr') else '.'
    f = lambda x: f'{x:g}'.replace('.', dec)
    loc = P.get('js', {}).get('loc')
    rows = ''
    for mm, eu in SHOE_EU.items():
        c = [str(mm)] + ([loc['map'].get(str(mm), '')] if loc else []) + [f((mm - 250) / 10 + 7), f((mm - 230) / 10 + 6), f((mm - 250) / 10 + 6), f(eu), f(mm / 10)]
        rows += '<tr>' + ''.join(f'<td>{x}</td>' for x in c) + '</tr>'
    # 여성복: 하니서울 환산표(US, UK, EU). wloc = 나라별 칸
    W = [('44', '85', 'XS', '0', '4', '32', '5-7'), ('55', '90', 'S', '2-4', '6-8', '34-36', '7-9'), ('66', '95', 'M', '6-8', '10-12', '38-40', '9-11'),
         ('77', '100', 'L', '10-12', '14-16', '42-44', '11-13'), ('88', '105', 'XL', '14-16', '18-20', '46', '13-15')]
    wl = P.get('wloc')
    wr = ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in w[:3] + ((wl['v'][i],) if wl else ()) + w[3:]) + '</tr>' for i, w in enumerate(W))
    if dec == ',':
        body = re.sub(r'<td>(\d\d)\.5</td>', r'<td>\1,5</td>', body)
    body = body.replace('{WROWS}', wr).replace('{WLOCTH}', f'<th>{wl["label"]}</th>' if wl else '')
    body = body.replace('{SYS0L}', loc['label'] if loc else 'cm').replace('{SYS0}', 'loc' if loc else 'jp')
    body = body.replace('{QUICK}', f'<p class="lead"><b>{P["quick"]}</b></p>' if P.get('quick') else '')
    return body.replace('{SHOEROWS}', rows).replace('{LOCTH}', f'<th>{loc["label"]}</th>' if loc else '').replace('{SHOEEU}', json.dumps(SHOE_EU))


def ko_alternates(site, ko_slug):
    """한국어 페이지 head 에 넣을 hreflang. 짝이 없으면 빈 문자열."""
    if ko_slug not in KO_MAP:
        return ''
    return alternates(site, KO_MAP[ko_slug])


def run(out_dir, site, adsense, clean=True, pick=None, ads=True):
    def link(r, slug):
        if slug == '':
            return (r or './') if clean else r + 'index.html'
        return f'{r}{slug}/' if clean else f'{r}{slug}/index.html'

    urls = []
    only = os.environ.get('ONLY')
    for code, hl, locale, lname in LANGS:
        if only and code not in only.split(','):
            continue
        mine = [t for t in TOOLS if pick is None or code in pick.get(t[0], [])]  # 이 언어로 만드는 도구
        if not mine:
            continue
        S = json.load(open(os.path.join(HERE, 'i18n', code + '.json'), encoding='utf-8'))
        ov = os.path.join(HERE, 'i18n', 'open', code + '.json')
        if os.path.exists(ov):
            for k, v in json.load(open(ov, encoding='utf-8')).items():
                S[k]['js'] = {**S[k].get('js', {}), **v.pop('js_add', {})}
                S[k]['faq'] = S[k].get('faq', []) + v.pop('faq_add', [])
                S[k].update(v)
        G = S['_']
        cjk = code in ('ja', 'zh-tw')
        font = {'ja': 'IBM+Plex+Sans+JP:wght@400;500;600;700&', 'zh-tw': 'Noto+Sans+TC:wght@400;500;600;700&'}.get(code, '')
        fam = {'ja': '"IBM Plex Sans JP",', 'zh-tw': '"Noto Sans TC",'}.get(code, '')
        lang_css = (f'body,.big .v small{{font-family:{fam}"IBM Plex Sans KR",system-ui,sans-serif}}' if fam else '') + \
                   ('body{word-break:normal;line-break:strict}' if cjk else 'body{word-break:normal}') + \
                   '.inp input{padding-right:66px}.inp .u{font-size:13px}'

        def head(title, desc, r, slug, extra_css):
            url = f'{site}/{code}/' + (slug + '/' if slug else '')
            return f'''<!DOCTYPE html>
<html lang="{hl}">
<head>
<meta charset="utf-8">
<script>(function(h){{if(/^doguham\\.pages\\.dev$|^www\\./.test(h))location.replace("{site}"+location.pathname+location.search+location.hash)}})(location.hostname)</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="{G['brand']}">
<meta property="og:locale" content="{locale}">
<link rel="canonical" href="{url}">
{alternates(site, slug, pick)}
{"" if slug == 'redact-pdf' or not ads else f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{adsense}" crossorigin="anonymous"></script>'}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%23c4401a%27/%3E%3Crect x=%2712%27 y=%2710%27 width=%2712%27 height=%2712%27 rx=%273%27 fill=%27%23fff%27/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family={font}family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}../assets/site.css?v={AV('site.css')}">
<style>{lang_css}{extra_css}</style>
<script>window.SITE_T={json.dumps({"copied": G['copied'], "copyFail": G['copyFail'], "zipFail": G['zipFail']}, ensure_ascii=False)}</script>
</head>
<body>'''

        def top(r, slug):
            g = GROUP_OF.get(slug)
            hub = link(r, '')
            if pick is not None:  # 언어별 홈이 없으니 만든 도구를 바로 잇고, 이름은 한국어 홈으로 보낸다
                hub = r + '../'
                items = ''.join(f'<a href="{link(r, t[0])}"{" aria-current=page" if t[0] == slug else ""}>{S[t[0]].get("nav", S[t[0]]["name"])}</a>' for t in mine)
            else:
                items = ''.join(f'<a href="{hub}#{k}"{" aria-current=page" if k == g else ""}>{G["grp_" + k]}</a>' for k in GROUPS)
            return f'''<div class="wrap"><header class="top">
  <a class="mark" href="{hub}"><i></i><span>{G['brand']}</span></a>
  <nav aria-label="{G['nav_label']}">{items}</nav>
</header></div>'''

        def langbar(r, slug):
            tail = (slug + '/') if slug else ''
            items = []
            for c2, _, _, n2 in LANGS:
                if pick is not None and c2 not in pick.get(slug, []):
                    continue
                cur = ' aria-current="true"' if c2 == code else ''
                items.append(f'<a href="{r}../{c2}/{tail}" hreflang="{c2}"{cur}>{n2}</a>')
            if slug in INTL_TO_KO:
                ko = INTL_TO_KO[slug]
                items.append(f'<a href="{r}../{ko + "/" if ko else ""}" hreflang="ko">한국어</a>')
            return f'<nav class="langs" aria-label="Language">{"".join(items)}</nav>'

        def foot(r, slug):
            docs = ' '.join(f'<a href="{r}../{d}/" hreflang="ko">{S[d]["name"]} (한국어)</a>' for d in DOCS) if pick is not None else ' '.join(f'<a href="{link(r, d)}">{S[d]["name"]}</a>' for d in DOCS)
            return f'''<footer><div class="wrap">{langbar(r, slug)}<nav class="fnav" aria-label="{G['nav_label']}">{docs}</nav><span>{G['brand']}. {G['foot1']}</span><span>{S.get(slug, {}).get('foot2', G['foot2'])}</span><span>{G['operator']} contact@tteokdogu.com</span></div></footer>
<script src="{r}../assets/site.js?v={AV('site.js')}"></script>
<script src="{r}../assets/stars.js?v={AV('stars.js')}" defer></script>'''

        def more(r, slug):
            g = GROUP_OF.get(slug)
            same = [t[0] for t in mine if t[1] == g and t[0] != slug]
            arrow = f'<svg class="i"><use href="{r}../assets/icons.svg#i-arrow-right"/></svg>'
            items = ''.join(f'<a href="{link(r, s)}">{arrow}{S[s]["name"]}</a>' for s in same)
            if pick is None:
                items += f'<a href="{link(r, "")}">{arrow}{G["all_tools"]}</a>'
            return f'<div class="more">{items}</div>'

        def faq(r, qa):
            if not qa:
                return ''
            items = ''.join(f'<details><summary>{q}<svg class="i"><use href="{r}../assets/icons.svg#i-caret-down"/></svg></summary><p>{a}</p></details>' for q, a in qa)
            ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in qa]}, ensure_ascii=False)
            return f'<section class="band" id="faq"><div class="wrap faq reveal"><h2>{G["faq"]}</h2><div>{items}</div></div></section><script type="application/ld+json">{ld}</script>'

        def toolindex(r, group):
            arrow = f'<svg class="i go"><use href="{r}../assets/icons.svg#i-arrow-right"/></svg>'
            return ''.join(
                f'<a href="{link(r, s)}"><svg class="i"><use href="{r}../assets/icons.svg#i-{ICON_OF[s]}"/></svg><b>{S[s]["name"]}</b><span>{S[s]["short"]}</span>{arrow}</a>'
                for s, g, _ in TOOLS if g == group)

        pages = [(t[0], t[0]) for t in mine] if pick is not None else [('home', '')] + [(t[0], t[0]) for t in TOOLS] + [(d, d) for d in DOCS]
        # r 은 언어 폴더 기준 상대 경로. 언어 폴더 안에서 사이트 루트는 r + '../'
        for name, slug in pages:
            r = '' if slug == '' else '../'
            tpl = open(os.path.join(HERE, 'pages', ('doc' if name in DOCS else name) + '.html'), encoding='utf-8').read()
            P = S.get(name, {})
            m = re.search(r'<!--CSS(.*?)-->', tpl, re.S)
            css = m.group(1).strip() if m else ''
            if name in DOCS:
                css = open(os.path.join(HERE, '..', 'doc.css'), encoding='utf-8').read() + css
                nav = ''.join(f'<a href="{link(r, d)}"{" aria-current=page" if d == name else ""}>{S[d]["name"]}</a>' for d in DOCS)
                tpl = tpl.replace('{DOCNAV}', f'<nav class="side" aria-label="{G["nav_label"]}"><b>{G["site_info"]}</b>{nav}</nav>')
            body = re.sub(r'<!--CSS.*?-->', '', tpl, flags=re.S)

            def tsub(mo, P=P):
                k = mo.group(1)
                if k not in P:
                    raise KeyError(f'{code}/{name}: missing {k}')
                return P[k]
            body = re.sub(r'\{t:([a-zA-Z0-9_]+)\}', tsub, body)
            body = re.sub(r'\{g:([a-zA-Z0-9_]+)\}', lambda mo: G[mo.group(1)], body)
            if name == 'korean-age':
                body = age_static(body, P)
            if name == 'korean-size':
                body = shoe_static(body, P, code)
            body = body.replace('{EXTRA}', blocks(P)).replace('{T}', json.dumps(P.get('js', {}), ensure_ascii=False))
            body = body.replace('{MORE}', more(r, slug)).replace('{FAQ}', faq(r, P.get('faq', [])))
            for g in GROUPS:
                body = body.replace('{INDEX:' + g + '}', toolindex(r, g))
            body = body.replace('{R}', r + '../')
            for s in [t[0] for t in TOOLS] + DOCS:
                body = body.replace('{L:' + s + '}', link(r, s))
            body = body.replace('{L:}', link(r, ''))
            # 틀의 기본값(200,000 / 6.5)을 그 언어 숫자 표기로 바꾼다 (페이지 스크립트보다 먼저 실행)
            nfix = '' if code == 'en' else '<script>document.querySelectorAll("input[inputmode=decimal]").forEach(function(e){if(/^[0-9.,]+$/.test(e.value))e.value=new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:4}).format(parseFloat(e.value.replace(/,/g,"")))})</script>'
            html = head(P['title'], P['desc'], r, slug, css) + top(r, slug) + body.replace('<script>', nfix + '<script>', 1) + foot(r, slug) + '\n</body>\n</html>\n'
            left = re.findall(r'\{(?:t|g|L|INDEX):[^}]*\}', html)
            if left:
                raise ValueError(f'{code}/{name}: unreplaced {left[:3]}')
            for ch in '—–':
                if ch in html:
                    print('DASH in', code, name)
            p = os.path.join(out_dir, code, (slug + '/' if slug else '') + 'index.html')
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, 'w', encoding='utf-8').write(html)
            urls.append(f'{site}/{code}/' + (slug + '/' if slug else ''))
        print('built intl', code, len(pages))
    return urls


if __name__ == '__main__':
    run(os.environ.get('OUT', '../..'), 'https://tteokdogu.com', 'pub-2538261500485459', os.environ.get('CLEAN') == '1')
