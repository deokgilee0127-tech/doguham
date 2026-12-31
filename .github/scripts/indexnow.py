"""바뀐 페이지 주소를 IndexNow로 네이버와 빙에 알린다. 키는 원래 공개하는 값(/5876fd93a63d6f2047ea4d995657446e.txt)이라 비밀이 아니다."""
import json, os, re, subprocess, sys, time, urllib.error, urllib.request

HOST, KEY = "tteokdogu.com", "5876fd93a63d6f2047ea4d995657446e"
BASE = f"https://{HOST}/"
# 한 곳에 보내면 참여 검색엔진끼리 나누지만, 네이버에는 직접도 보낸다
ENDPOINTS = ["https://searchadvisor.naver.com/indexnow", "https://api.indexnow.org/indexnow"]


def changed():
    manual = os.environ.get("PAGES", "").split()
    if manual:
        return [p.strip("/") for p in manual]
    before = os.environ.get("BEFORE", "")
    if not before.strip("0"):
        return []
    files = subprocess.run(["git", "diff", "--name-only", "--diff-filter=AM", before, "HEAD"],
                           capture_output=True, text=True, check=True).stdout.split("\n")
    def text(ref, f):  # 공용 파일 버전(?v=)만 바뀐 페이지는 바뀐 것으로 치지 않는다
        r = subprocess.run(["git", "show", f"{ref}:{f}"], capture_output=True)
        return re.sub(rb"\?v=[0-9a-f]+", b"", r.stdout)
    return [f[:-len("index.html")].strip("/") for f in files
            if (f == "index.html" or f.endswith("/index.html")) and text(before, f) != text("HEAD", f)]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; site-notify)", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read()


def main():
    sitemap = open("sitemap.xml", encoding="utf-8").read()
    urls = [BASE + (p + "/" if p else "") for p in changed()]
    urls = [u for u in dict.fromkeys(urls) if f"<loc>{u}</loc>" in sitemap]  # 사이트맵에 있는 페이지만
    if not urls:
        print("알릴 페이지 없음")
        return 0
    for _ in range(20):  # 배포가 끝나 키 파일이 열릴 때까지 최대 5분
        try:
            if get(BASE + KEY + ".txt").decode().strip() == KEY:
                break
        except (urllib.error.URLError, TimeoutError) as e:
            print("키 파일 기다리는 중:", e)
        time.sleep(15)
    time.sleep(int(os.environ.get("WAIT", "90")))  # 방금 푸시한 페이지가 새 내용으로 바뀔 시간
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"{BASE}{KEY}.txt", "urlList": urls}).encode()
    ok = 0
    for ep in ENDPOINTS:
        req = urllib.request.Request(ep, data=body, headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                code, text = r.status, r.read(300)
        except urllib.error.HTTPError as e:
            code, text = e.code, e.read(300)
        except (urllib.error.URLError, TimeoutError) as e:
            code, text = 0, str(e)
        print(ep, code, text)
        ok += code in (200, 202)
    print(len(urls), "쪽:", *urls, sep="\n")
    return 0 if ok else 1


sys.exit(main())
