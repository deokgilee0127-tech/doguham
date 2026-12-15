# 떡도구

셀러 도구, 생활 계산기, AI 도구를 모은 정적 웹사이트입니다. 빌드 과정 없이 이 폴더를 그대로 배포합니다 (Cloudflare Pages).

- 모든 계산과 이미지 처리는 브라우저 안에서 실행되며 서버로 데이터를 보내지 않습니다.
- 누끼 따기의 AI 배경 제거는 @imgly/background-removal (AGPL-3.0)과 onnxruntime-web을 사용합니다. 이 저장소는 AGPL 조건에 따라 소스를 공개합니다.
- PDF 가리기는 Mozilla pdf.js (Apache-2.0, assets/pdfjs/LICENSE)를 사용합니다.
- PDF 도구는 pdf-lib 1.17.1 (MIT, Andrew Dillon)을 사용합니다.
- 아이콘: Phosphor Icons (MIT). ZIP 저장: JSZip (MIT).
- QR코드 만들기: qrcode-generator 1.4.4 (MIT, Kazuhiko Arase), 읽힘 검사 jsQR 1.4.0 (Apache-2.0, Cosmo Wolfe, assets/jsqr.LICENSE.txt). QR Code는 DENSO WAVE의 등록 상표입니다.

## 사이트 고치는 방법

페이지 원본은 `_src/`에 있어요. 공통 디자인과 스크립트는 `assets/`에 있어요.

```
cd _src
CLEAN=1 OUT=.. python3 build.py
```

실행하면 저장소 최상위에 페이지와 sitemap.xml, robots.txt가 다시 만들어져요. `main`에 올리면 Cloudflare Pages가 자동으로 배포해요.
