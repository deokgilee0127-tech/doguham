# 이미지 URL 서버 (아직 배포 안 함)

코드를 받은 업체만 이미지를 폴더로 올리고 주소를 받는 Cloudflare Worker. 화면은 `_src/imgurl.html`, 도구에서 넘기는 버튼은 `assets/imgurl-send.js`.
이미지는 Worker를 거치지 않고 R2 공개 도메인이 바로 보여 준다. 그래서 하루 10만 번 제한에 안 걸리고, 폴더나 이름을 바꿔도 주소가 안 바뀐다.

## 시험

    mkdir /tmp/lab && cd /tmp/lab && npm i miniflare
    cd <저장소> && MF=/tmp/lab node _src/imghost/test/worker.test.mjs

## 여는 순서 (DG 허락 뒤)

1. 이미지 주소 도메인을 정한다. **나중에 못 바꾼다**(바꾸면 업체 상품 페이지가 모두 깨진다). `img.tteokdogu.com`(0원) 또는 새 도메인(신고가 몰려도 본 사이트에 영향이 적음).
2. 방침·약관이 바뀌는 것을 먼저 알린다(약속: 7일 전, 중요한 변경은 30일 전). 여는 날을 `build.py`의 `IMG_FROM`에 적는다.
3. 클라우드플레어 계정에서 R2를 켠다(카드 등록 필요). 버킷 두 개: 공개용(`PUB`, 위 도메인 연결, r2.dev 주소는 끔)과 비공개(`HOLD`, 휴지통과 신고로 숨긴 것).
   - 공개 버킷 CORS: `GET`, `HEAD`, 출처 `https://tteokdogu.com`(ZIP 받기에 필요).
   - 이미지 도메인에 응답 머리말 규칙(Transform Rule): `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `X-Robots-Tag: noindex, noimageindex`.
   - 이미지 도메인의 캐시 규칙: 쿼리 문자열을 무시(주소 뒤에 `?`를 붙인 사본이 캐시에 따로 남지 않게).
4. Worker를 만들고 D1(`DB`, `schema.sql` 실행), 비밀값 `ADMIN_TOKEN`(24자 이상)과 `PURGE_TOKEN`(그 도메인의 캐시 비우기 권한만), 변수 `ORIGINS=https://tteokdogu.com`, `IMG_BASE=https://<이미지 도메인>`, `ZONE_ID`, 하루 한 번 cron을 붙인다.
5. 신고 메일(`MAIL`, `MAIL_FROM`, `MAIL_TO`)을 붙이고 실제로 한 통 받아 본다. 받을 주소는 저장소에 적지 않는다.
6. 확인: 5MB 이미지 10장을 올려 무료 요금제의 처리 시간(10ms)에 걸리지 않는지, 휴지통에 보낸 이미지와 바꾼 이미지가 바로 반영되는지(캐시 비우기), 폐쇄몰·온라인몰 시험 상품에서 PC와 휴대폰으로 보이는지.
7. `build.py`의 `IMG_API`에 서버 주소를 적고 빌드해서 올린다. 방침·약관·꼬리말 문구가 함께 바뀐다.

## 한도와 비용

- R2 무료: 저장 10GB, 열람 월 1,000만 번, 쓰기 월 100만 번. 전송량은 무료. 저장은 9GB에서 Worker가 업로드를 막아 0원을 지킨다(`codes`의 `*` 줄 `limit_bytes`).
- **열람 1,000만 번은 막는 장치가 없다.** 넘으면 100만 번에 약 0.36달러. 캐시에서 나간 것은 세지 않는다. 클라우드플레어 알림(사용량 알림)을 걸어 둔다.
- 업체마다 2GB, 하루 1,500장, 2만 장, 폴더 10단계. 전체 하루 4,000장. 파일 하나 10MB(화면이 5MB 넘는 것은 미리 줄인다).
- 휴지통은 60일 뒤 cron이 지운다. 휴지통도 용량에 들어간다. 되살린 이미지는 비공개 버킷에 사본이 남아(파일을 잃지 않게) 실제 저장량이 표시보다 조금 많을 수 있다. 9GB에서 멈추는 까닭 중 하나다.
- D1 무료: 하루 읽은 행 500만, 쓴 행 10만, 요청 하나에 질의 50개. 시험이 이 값을 센다.

## 관리

- 관리 주소(`Authorization: Bearer <ADMIN_TOKEN>`): `GET /admin/codes`, `GET /admin/reports`, `POST /admin/code {label,mb,day}`, `code-limit {code,mb}`, `code-off {code}`, `code-rotate {code}`(코드 유출), `code-purge {code}`(이용 종료, left가 0일 때까지), `remove {id}`, `restore {id}`. `{code}`는 `/admin/codes`가 주는 id.
- 신고에 로봇 막기(Turnstile)는 아직 없다. 공개로 열기 전에 붙인다.
