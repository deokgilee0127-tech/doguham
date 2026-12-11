"""로또 6/45 최근 당첨번호를 data/lotto645.json 으로 저장 (토스 미니앱 '로또 행운번호 뽑기' 당첨 확인용).
원본: jungmonster/lotto-data-crawler (MIT, 동행복권 결과 복사본). 실패하면 기존 파일 유지."""
import json, os, sys, urllib.request, datetime

SRC = [
    "https://raw.githubusercontent.com/jungmonster/lotto-data-crawler/HEAD/data/kr-lotto645/draws.json",
    "https://cdn.jsdelivr.net/gh/jungmonster/lotto-data-crawler@main/data/kr-lotto645/draws.json",
]
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "data", "lotto645.json")
KEEP = 104  # 약 2년치

def load():
    for url in SRC:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "lotto-sync"}), timeout=30) as r:
                return json.load(r)["draws"]
        except Exception as e:  # noqa
            print("fail", url, e, file=sys.stderr)
    return None

def valid(d):
    n = d.get("numbers") or []
    return len(n) == 6 and all(1 <= x <= 45 for x in n) and 1 <= d.get("bonus", 0) <= 45

draws = load()
if not draws:
    sys.exit(0)
draws = [d for d in draws if valid(d)][-KEEP:]
old = {}
try:
    with open(OUT) as f:
        old = json.load(f)
except Exception:
    pass
if old.get("draws") and old["draws"][-1]["r"] >= draws[-1]["round"]:
    print("no new draw"); sys.exit(0)
data = {
    "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "note": "Unofficial copy of dhlottery.co.kr results. Verify with the official site.",
    "draws": [
        {"r": d["round"], "d": d["date"], "n": d["numbers"], "b": d["bonus"],
         "w": (d.get("extra") or {}).get("firstPrizeWinners"),
         "a": (d.get("extra") or {}).get("firstPrizeAmountKRW")}
        for d in draws
    ],
}
with open(OUT, "w") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print("saved", draws[-1]["round"])
