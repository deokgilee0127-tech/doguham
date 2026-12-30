# 이미지 URL 서버 (아직 배포 안 함)

셀러 코드를 받은 사람만 이미지를 올리고 주소를 받는 Cloudflare Worker. 화면은 `_src/imgurl.html`, 도구에서 넘기는 버튼은 `assets/imgurl-send.js`.

## 시험

    mkdir /tmp/lab && cd /tmp/lab && npm i miniflare
    cd <저장소> && MF=/tmp/lab node _src/imghost/test/worker.test.mjs

## 여는 순서 (DG 허락 뒤)

1. 방침·약관이 바뀌는 것을 먼저 알린다(약속: 7일 전, 중요한 변경은 30일 전). 여는 날을 `build.py`의 `IMG_FROM`에 적는다.
2. tteokdogu.com과 같은 클라우드플레어 계정에 Worker를 만들고 KV(`IMG`), D1(`DB`, `schema.sql` 실행), 비밀값 `ADMIN_TOKEN`(24자 이상), 변수 `ORIGINS=https://tteokdogu.com`, 하루 한 번 cron을 붙인다. 주소는 tteokdogu.com 아래로 두지 않는다.
3. 신고 메일(`MAIL`, `MAIL_FROM`, `MAIL_TO`)을 붙이고 실제로 한 통 받아 본다. 받을 주소는 저장소에 적지 않는다.
4. 3MB 이미지 10장을 올려 무료 요금제의 처리 시간(10ms)에 걸리지 않는지 본다.
5. 스마트스토어, 쿠팡 시험 상품에 태그를 붙여 PC와 휴대폰에서 보이는지 확인한다.
6. `build.py`의 `IMG_API`에 서버 주소를 적고 빌드해서 올린다. 방침·약관·꼬리말 문구가 함께 바뀐다.

## 한도와 관리

- 무료 요금제: 하루 요청 10만, KV 읽기 10만, 쓰기 1,000, 저장 1GB. 넘으면 돈이 나가지 않고 오전 9시까지 모든 셀러의 이미지가 안 열린다. 그래서 시험 상품에만 쓰게 안내한다. 실제 상품에 쓰게 하려면 유료 요금제로 바꾸는 것이 먼저다.
- 관리 주소(`Authorization: Bearer <ADMIN_TOKEN>`): `GET /admin/codes`, `GET /admin/reports`, `POST /admin/code {label,mb,day}`, `code-off {code}`, `code-rotate {code}`(코드 유출), `code-purge {code}`(이용 종료, left가 0일 때까지), `remove {id}`, `restore {id}`. `{code}`는 `/admin/codes`가 주는 id.
- 신고에 로봇 막기(Turnstile)는 아직 없다. 공개로 열기 전에 붙인다.
