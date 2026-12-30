"""로또 6/45 최근 당첨번호를 data/lotto645.json 으로 저장 (토스 미니앱 '로또 행운번호 뽑기' 당첨 확인용).
원본 두 곳을 합침: smok95/lotto (주로 빨리 갱신), jungmonster/lotto-data-crawler (MIT). 둘 다 동행복권 결과 복사본.
동행복권은 해외 IP(깃허브 러너)를 막을 수 있어 직접 받지 않음. 실패하면 기존 파일 유지."""
import json, os, sys, urllib.request, datetime

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "data", "lotto645.json")
KEEP = 104  # 약 2년치
SMOK = "https://raw.githubusercontent.com/smok95/lotto/main/results/{}.json"
JUNG = "https://raw.githubusercontent.com/jungmonster/lotto-data-crawler/HEAD/data/kr-lotto645/draws.json"

def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "lotto-sync"}), timeout=30) as r:
            return json.load(r)
    except Exception as e:  # noqa
        print("fail", url, e, file=sys.stderr)
        return None

def ok(d):
    n = d.get("n") or []
    return d.get("r", 0) > 0 and len(n) == 6 and len(set(n)) == 6 and all(1 <= x <= 45 for x in n) and 1 <= d.get("b", 0) <= 45 and d["b"] not in n

def from_smok(j):
    div = (j.get("divisions") or [{}])[0]
    return {"r": j["draw_no"], "d": j["date"][:10], "n": sorted(j["numbers"]), "b": j["bonus_no"],
            "w": div.get("winners"), "a": div.get("prize")}

draws = {}
try:
    with open(OUT) as f:
        for d in json.load(f).get("draws", []):
            draws[d["r"]] = d
except Exception:
    pass
before = json.dumps(draws, sort_keys=True)

j = get(JUNG)
for d in (j or {}).get("draws", [])[-KEEP:]:
    x = {"r": d["round"], "d": d["date"], "n": d["numbers"], "b": d["bonus"],
         "w": (d.get("extra") or {}).get("firstPrizeWinners"), "a": (d.get("extra") or {}).get("firstPrizeAmountKRW")}
    if ok(x):
        draws[x["r"]] = x

latest = get(SMOK.format("latest"))
if latest:
    top = latest["draw_no"]
    last = max(draws) if draws else top - 1
    for r in range(max(last + 1, top - 10), top + 1):  # 빠진 회차 채우기
        s = latest if r == top else get(SMOK.format(r))
        if s:
            x = from_smok(s)
            if ok(x):
                draws[x["r"]] = x

if not draws or json.dumps(draws, sort_keys=True) == before:
    print("no change"); sys.exit(0)
keep = [draws[k] for k in sorted(draws)][-KEEP:]
data = {
    "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "note": "Unofficial copy of dhlottery.co.kr results. Verify with the official site.",
    "draws": keep,
}
with open(OUT, "w") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print("saved", keep[-1]["r"])
