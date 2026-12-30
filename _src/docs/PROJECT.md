# 떡도구 프로젝트 정리

## 한눈에

| 항목 | 내용 |
|---|---|
| 사이트 | 찰떡도구(2026-12-09 "떡도구"에서 표시 이름만 변경, 주소 그대로), https://tteokdogu.com ("찰떡같이 필요한 도구를 모았어요") |
| 목적 | 계산기·도구 사이트에 애드센스 광고를 붙여 부업 수익. 목표 월 100만 원 |
| 저장소 | github.com/deokgilee0127-tech/doguham (공개, `main` 하나) |
| 호스팅 | Cloudflare Pages 프로젝트 `doguham` (Git 연동, 빌드 명령 없음, 출력 폴더 = 저장소 최상위) |
| 도메인 | tteokdogu.com (Cloudflare에서 구매, 자동 갱신). www.tteokdogu.com 도 연결 |
| 예전 주소 | doguham.pages.dev, www 주소는 각 페이지 `<head>` 스크립트로 tteokdogu.com 같은 경로로 이동 |
| 문의 메일 | contact@tteokdogu.com → Cloudflare 이메일 라우팅으로 운영자 메일함에 전달 |

## 폴더 구조

```
/                     빌드 결과물 = 실제 공개되는 사이트
  index.html, <slug>/index.html, sitemap.xml, robots.txt, 404.html
  _headers            Cloudflare 캐시 규칙, /_src/* noindex
  assets/             공통 원본이자 결과물 (직접 수정)
    site.css, site.js, icons.svg (Phosphor 아이콘 스프라이트), jszip.min.js, qrcode.js (qrcode-generator 1.4.4, MIT, UTF-8 포함)
    redact.js (PDF 가리기 엔진, 한국어 /pdf-mask/와 다국어 /<언어>/redact-pdf/ 공용), pdfjs/ (pdf.js 4.10.38 legacy, Apache-2.0, cmaps·standard_fonts 포함)
    pdftools.js (PDF 합치기·나누기·쪽 정리·JPG↔PDF·편집 공용 엔진), pdf-lib.min.js (pdf-lib 1.17.1, MIT, 벡터 유지하며 PDF 쓰기)
    stars.js (은하수 배경. 홈은 진하게, 도구 페이지는 .fx.soft로 은은하게, 모든 페이지 foot에서 불러옴)
  nukki/m/            누끼 AI 모델(onnx 조각을 .wasm 이름으로), resources.json
  nukki/bg.js         @imgly/background-removal 1.4.5 번들(패치됨)
  _src/               페이지 원본 (검색 제외)
    build.py          정적 사이트 빌더
    <slug>.html       페이지 조각. 맨 위 <!--META{...}--> JSON에 title, desc, css, faq 등
    nukki.html/.css/.js, doc.css
    docs/             이 문서들
```

## 빌드와 배포

```bash
cd _src
CLEAN=1 OUT=.. python3 build.py     # 최상위에 페이지, sitemap.xml, robots.txt 생성
cd ..
git add -A && git commit -m "..." && git push   # 1분 뒤 자동 배포
```

- `CLEAN=1`이면 `/salary/` 같은 깔끔한 주소로 만든다. 항상 켜고 빌드한다.
- 빌더는 본문에 긴 줄표(em dash)가 있으면 실패한다. 쓰지 않는다.
- `{L:slug}` 링크, `{R}` 상대 루트, `{MORE}` 같은 묶음 도구 링크, `{FAQ}` FAQ와 JSON-LD.
- `{YEAR}`, `{AGETABLE}` 등은 빌드 시점 연도로 채운다(만나이 페이지).
- 새 도구 추가: `_src/<slug>.html` 작성 → `build.py`의 `TOOLS`에 (slug, 이름, 설명, 짧은 이름, 묶음) 추가 → 필요하면 `_src/index.html` 홈 타일 추가 → 빌드.

## 로컬 확인

```bash
python3 -m http.server 8768      # 저장소 최상위에서
```
Playwright로 데스크톱(1280)과 모바일(390) 스크린샷을 찍어 확인해 왔다.

## 도구 목록 (63개 페이지)

| 묶음 | slug | 이름 |
|---|---|---|
| 셀러 | nukki | 누끼 따기 |
| 셀러 | thumb | 썸네일 크기 수정 (판매처 규격 + 가로세로 자유 크기) |
| 셀러 | detail | 상세페이지 크기 조절 (판매처 가로폭, 긴 이미지 나누기) |
| 셀러 | sign | 사인 누끼 따기 (서명 사진 배경 제거, 직접 그리기, 투명 PNG) |
| PDF | pdf-edit, pdf-merge, pdf-split, pdf-pages, jpg-to-pdf, pdf-to-jpg | PDF 편집(글자·서명·사진·도형 넣기, 넣은 것은 그림으로 박힘), 합치기, 나누기, 쪽 정리(회전·삭제·순서), JPG→PDF(EXIF 회전 반영), PDF→JPG(ZIP). 합치기·나누기는 양식 칸과 책갈피를 옮기지 않음 |
| PDF | pdf-mask | PDF 개인정보 가리기 (주민번호·전화·이메일·계좌 자동 찾기, 글자 찾기, 손으로 상자, 그림으로 평탄화해 저장) |
| 셀러 | qr | QR코드 만들기 (링크, 와이파이, 연락처, PNG/SVG, 디자인 QR: 점·눈 모양, 그라데이션, 로고, 사진 섞기, 고양이·강아지·하트·말풍선 틀, jsQR 읽힘 검사. 엔진 assets/qrdesign.js) |
| 셀러 | convert | 이미지 변환 (JPG PNG WEBP, 여러 장 ZIP) |
| 셀러 | compress | 이미지 용량 줄이기 (300KB, 500KB, 1MB, 2MB, 직접 입력) |
| 셀러 | vat | 부가세 계산기 |
| 생활 | age-table, acqtax, rentconv, brokerage, yearend, cartax, parental, bonus, salary, insurance, age, percent, loan, avgprice, wage, severance, interest, shorts, count, discharge, duedate, gpa, reaction, holidays, sudoku, mines, tti, cheongyak, typing, calendar, ladder, roulette, elec, unit, team, dday, unemployment, leave, pyeong, bmi | 출생연도별 나이표, 주택 취득세, 전월세 전환, 부동산 중개수수료, 연말정산 환급금, 자동차세, 육아휴직 급여, 성과급 세금, 연봉 실수령액, 4대보험, 만나이, 퍼센트, 대출 이자, 물타기, 시급·주휴수당, 퇴직금, 예적금 이자, 유튜브 쇼츠 차단, 글자수, 전역일, 출산예정일, 학점, 반응속도 테스트, 2027 공휴일 달력, 스도쿠, 지뢰찾기, 띠 계산기, 청약 가점, 타자 연습, 2027 달력 인쇄·DIY 꾸미기(assets/caldiy.js), 사다리타기, 룰렛 돌리기, 전기요금, 단위 변환, 팀 나누기, D-day, 실업급여, 연차, 평수, BMI |
| AI | prompt, aitone, aiphoto | 프롬프트 생성기, AI 말투 점검기, 상품 사진 프롬프트 |
| 안내 | about, privacy, terms, contact | 사이트 소개, 개인정보처리방침, 이용약관, 문의하기 (애드센스 심사용) |
| 가이드 | guide/, guide/<slug>/ | 정보성 글. build.py `GUIDES`, 원본 `_src/guide/`. 새 글은 표에 한 줄 + `_src/guide/<slug>.html` |

## 이미지 URL 만들기 (공개 전)

- /imgurl/ (`_src/imgurl.*`), 서버 `_src/imghost/`(README에 여는 순서), `build.py`의 `IMG_ON`, `IMG_API`, `IMG_FROM`. 도구 페이지는 `window.DG_OUT`과 `{URLBTN}`으로 결과를 넘긴다

## 마인크래프트 도감

- 원본 `_src/minecraft/`, `build.py`의 `MC_ON = False`. 애드센스 승인 후 True로 바꾸고 빌드하면 약 1만1천 쪽 생성(8개 언어)

## 숫자별 페이지 (longtail.py)

- `/pyeong/<㎡>/`(SQM 목록), `/age/<나이>/`(1~80세). `build.py`가 `longtail.build_all`로 생성하고 사이트맵에 넣음. 목록 수정은 `longtail.py`의 SQM, AGES
- 나이 페이지는 빌드 연도 기준이라 해가 바뀌면 다시 빌드

## 다국어판 (2026-12-04 작성, 애드센스 승인 후 main 병합)

- 주소: `/<언어>/<slug>/`. 언어 7개 en, ja, zh-tw, es, pt, de, fr (`_src/intl/build_intl.py`의 `LANGS`)
- 도구 13개(slug는 모든 언어 공통 영어): bmi, percentage, age, days, loan, compound-interest, area, word-counter, compress, resize, redact-pdf, korean-age, korean-size. 언어마다 about, privacy, contact
- 구조: `_src/intl/pages/<slug>.html` 틀(언어 중립, `{t:키}` 자리) + `_src/intl/i18n/<언어>.json` 문구. 문서 3개는 `pages/doc.html` 하나로
- `build.py`가 마지막에 `build_intl.run()`을 불러 함께 빌드하고 sitemap에 넣는다. 따로 돌릴 필요 없음
- hreflang: 다국어 페이지끼리 + 짝이 있는 한국어 페이지(`KO_MAP`: 홈, bmi, percent, age, dday, count, loan, pyeong, compress, about, privacy, contact). x-default는 en
- 숫자: `Site.pnum`(쉼표 소수점도 읽음), `Site.fmt`(언어별 표기). 토스트 문구는 `window.SITE_T`
- 새 언어 추가: `LANGS`에 한 줄 + `i18n/<언어>.json`(en.json 복사해서 번역). 새 도구: `TOOLS`에 한 줄 + 틀 + 모든 json에 키
- 브랜드 표기는 모든 언어 Tteokdogu

## 크래프트 도감 (마인크래프트, 2026-12-04 작성, 애드센스 승인 후 main 병합)

- 주소: `/minecraft/<아이템ID>/`(한국어), `/<언어>/minecraft/<아이템ID>/`(7개 언어), 공략 `/minecraft/guide/<slug>/`
- 원본 `_src/minecraft/`: `prep.py`(데이터 받기 → data.json), `icons.py`(게임 텍스처 → `assets/mc/<id>.png`), `build_mc.py`(페이지 생성, build.py가 자동 호출), `cats.py`(홈 목록 14개 묶음), `gstr.py`(공략 화면 문구), `ores.py`(광석 높이 Y 표와 문구, 광석·광물 페이지에 높이 막대와 필요한 곡괭이), `plans.py`(집 도면)
- 공략 글: `_src/minecraft/guides/<언어>/<slug>.txt`. 1줄 제목, 2줄 설명, 나머지 본문. `## 제목`, `- 목록`, `1. 순서`, `> 팁`, `[[아이템ID]]`(그림+링크 자동), `%% 도면이름`(plans.py의 층별 배치도와 재료 개수). 목록과 단계는 `guides/index.json`(level 1 초보, 2 중수, 3 고수)
- 침대·상자는 엔티티 텍스처로 직접 그리고, 계단은 계단 모양으로 그린다. 도면용 위에서 본 그림은 `assets/mc/top/`, 완성 모습은 `assets/mc/plan/`(icons.py가 그림). 그림 주소에 `?v=해시`를 붙여 폰 캐시 문제를 막는다
- 아이템 그림은 게임 텍스처(DG 결정, 위험 감수). 신고가 오면 `assets/mc/` 를 지우고 빌드하면 색 네모로 돌아간다
- 모장 규정: 공식 아님 문구 필수, 제목에서 Minecraft를 주 브랜드처럼 쓰지 않기(브랜드는 크래프트 도감)

## 별도 정적 페이지 (빌드 대상 아님)

- `files/gagyebu-2027.xlsx`: 무료 가계부 엑셀. 생성기 `_src/filesrc/gagyebu.py` (`python3 _src/filesrc/gagyebu.py files/gagyebu-2027.xlsx`)

- `apps/tablecraft/` (index, privacy, terms): 구글 시트 부가기능 Tablecraft의 영어 소개·개인정보처리방침·이용약관. 마켓플레이스 등록에 필요해서 손으로 쓴 HTML을 최상위에 직접 둔다. 부가기능 코드는 프로젝트 파일 `sheets-addons/tablecraft/`

## 디자인 규칙

- 글꼴: IBM Plex Sans KR, 숫자는 IBM Plex Mono
- 강조색 하나: 번트 오렌지 #c4401a (다크 #ff6b3d). `light-dark()`로 라이트/다크
- 2026-12-15 DG 결정: 기본 화면은 은은한 검정(site.css `color-scheme:dark`, 은하수가 잘 보이게). 인쇄만 밝게(`@media print`). 휴대폰 상단은 이름 + 메뉴 4개 한 줄
- 모서리 14 / 10 / 8px. 아이콘은 Phosphor만 (`assets/icons.svg`에 심볼 추가해서 사용, 직접 그리지 않음)
- 이모지 금지, 긴 줄표 금지, `word-break: keep-all`
- "AI가 만든 티" 나는 기본값(보라 그라데이션, 가운데 정렬 히어로, 똑같은 카드 3개) 피하기
- 문체: 해요체, 짧고 쉬운 문장. 계산 기준과 출처, "참고용" 안내를 페이지에 적는다

## 계산 기준값 (2026년)

- 국민연금 4.75% (상한 659만, 하한 41만, 2026.7~2027.6)
- 건강보험 3.595%, 장기요양 = 건보료의 13.14%, 고용보험 0.9%
- 2027년: 국민연금 5%, 건강보험 3.595%, 장기요양 13.90%, 고용보험 1.0%, 실업급여 하한 68,480원·상한 약 70,534원(개정안)
- 실업급여(구직급여) 2026: 상한 68,100원, 하한 = 최저임금 × 80% × 소정근로시간(8시간이면 66,048원)
- 최저임금 2026년 10,320원 (월 2,156,880원), 2027년 10,700원 (월 2,236,300원)
- 소득세: 간이세액표 공식 방식. 시중 표와 0.1~0.3% 차이
- 상세페이지 가로폭(카페24 기준): 스마트스토어·G마켓·옥션 860, 쿠팡·11번가 모바일 780, 카카오 750, 에이블리 640, 텐바이텐 1000
- 썸네일: 네이버 640/1000, 11번가 1000, 쿠팡 500, 롯데ON 1312×740, 1500×2000
- 공통 계산은 `assets/site.js`의 `Site` 객체(R26, ins, incomeTax 등)

## 누끼 따기 엔진 메모 (`_src/nukki.js`)

- 두 방식: 로고·캡처(색 기반) / AI 사진(imgly isnet `small` 모델, 브라우저에서 실행)
- 자동 판단: 테두리가 한 색이고 배경 아닌 부분 색이 소수에 몰려 있을 때만(`fewColors`) 로고 방식, 아니면 AI
- AI 결과는 상위 1% 값으로 다시 정규화
- 배경이 단색인 사진은 `aiUniform()`: 테두리에서 flood fill, 근접 경계와 넓은 경계(g3)를 장벽으로, 작은 덩어리와 그림자 덩어리 제거, 열림 연산, 경계 2칸 색 분리
- 한계: 배경과 같은 색이고 경계도 없는 부분(흰 접시 몸통)은 자동으로 못 딴다. 그래서 올가미 도구(둘러 그리면 안쪽 복원)를 넣었다
- bg.js 패치: `threads:!1,numThreads:1`, `proxyToWorker:false`, `publicPath: new URL('m/',location.href).href`, `model:'small'`. 모델 조각 이름은 `<hash16>.wasm`
- 라이선스: AI 부분이 AGPL이라 저장소 공개 유지, README에 고지

## 검색 등록과 계정

- 구글 서치 콘솔: `https://tteokdogu.com/` (URL 접두어) 확인 완료, sitemap 성공. 예전 doguham.pages.dev 속성도 남겨 둠
- 네이버 서치어드바이저: `https://tteokdogu.com` 확인 완료, sitemap 제출, 주요 페이지 수집 요청
- 확인 태그 4개(구글 2, 네이버 2)는 `build.py`의 `VERIFY`에 있고 홈 `<head>`에만 들어감
- 애드센스: 운영자 구글 계정에 기존 계정이 있음(앱 광고용으로 만든 것). 여기에 사이트만 추가하면 됨(1인 1계정)

## PDF 개인정보 가리기 메모 (`assets/redact.js`)

- 저장할 때 모든 페이지를 그림(JPEG)으로 다시 그려 PDF를 새로 만든다(직접 쓴 작은 PDF 작성기, DCTDecode). 원본 글자층·링크·메타데이터는 옮기지 않으므로 가린 글자는 복구 불가. 2026-12-11 블라인드 검증(검토자 2명)에서 pdftotext 0자, 메타데이터 없음 확인
- 자동 찾기: pdf.js 글자 위치(글자 폭은 canvas measureText로 어림) + 정규식. 공백을 뺀 글자열에서 찾음. 입력칸(폼) 값은 찾으면 칸 전체를 가림. 스캔본·사진은 글자가 없어 손으로 그려야 함
- 찾기 규칙은 페이지 쪽에 있음: 한국어(주민·외국인등록번호 생년월일 검사, 전화, 이메일, 계좌), 다국어(이메일, 전화, 카드, IBAN)
- 상자 좌표는 0~1 비율. 최대 500쪽
