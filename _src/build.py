#!/usr/bin/env python3
"""찰떡도구 사이트 빌드: src/*.html 조각에 공통 머리말, 상단, 하단을 붙여 tools-site에 쓴다.
CLEAN=1 이면 링크를 /margin/ 같은 깔끔한 주소로, 아니면 margin/index.html 로 만든다(미리보기용)."""
import os, re, json, sys, hashlib
_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def AV(name):
    '''assets 파일 내용 해시. 링크에 ?v= 로 붙여 바뀐 파일을 캐시와 상관없이 받게 한다'''
    with open(os.path.join(_ROOT, 'assets', name), 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()[:8]
SRC = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT', '/home/claude/tools-site')
CLEAN = os.environ.get('CLEAN') == '1'
BRAND = '찰떡도구'
VERIFY = [
    '<meta name="google-site-verification" content="mezHBCYQeV6wPeOJR-hCt4XQXCuCwbbW2HL6f1cnfGw">',
    '<meta name="google-site-verification" content="osFK17tQ3zuICA0hqN3KxjsqPSg7lmywNg2wiW-y2E8">',
    '<meta name="naver-site-verification" content="9ebf484d79ef32a6e08164339cfa8c704c6c8e44">',
    '<meta name="naver-site-verification" content="a3083c727a3cacc998f2bff6a067a118622bf05a">',
    '<meta name="p:domain_verify" content="380e975a1185ad3fb8e5689deeff09c7">',
]
SITE = os.environ.get('SITE', 'https://tteokdogu.com').rstrip('/')
ADSENSE = 'pub-2538261500485459'  # 애드센스 게시자 ID (공개 정보)
NO_ADS = {'pdf-mask', 'about', 'privacy', 'contact', 'terms',
          'imgurl', 'reaction', 'sudoku', 'mines', 'ladder', 'roulette', 'team', 'guide'}  # 2026-12-22: 글이 짧은 게임·재미 6개도 승인 전까지 광고 스크립트 뺌  # 민감한 파일을 다루는 페이지와 안내 페이지(소개·방침·문의)는 광고 스크립트를 넣지 않는다
sys.path.insert(0, os.path.join(SRC, 'intl'))
import build_intl  # 다국어판 (intl/), 한국어 페이지 hreflang 연결도 여기서
sys.path.insert(0, os.path.join(SRC, 'minecraft'))
import build_mc  # 마인크래프트 도감 (minecraft/)
# 2026-12-13 애드센스 '가치가 별로 없는 콘텐츠' 거절 후: 승인 전까지 다국어판과 숫자별 페이지를 내린다.
# 승인 뒤에도 한 번에 켜지 말고 몇 주에 걸쳐 나눠서 켤 것(검토 때와 사이트가 크게 달라지면 위험).
INTL_ON = False  # 다국어판 7개 언어(/en/ 등). True 로 바꾸면 다시 생성
LT_ON = False    # 숫자별 페이지 /age/<N>/, /pyeong/<㎡>/. True 로 바꾸면 다시 생성
MC_ON = False
# 이미지 URL 만들기(/imgurl/, 서버는 _src/imghost/). IMG_ON=False면 페이지와 버튼이 모두 사라진다.
# IMG_API가 비어 있으면 연습용 화면만 만들고, tteokdogu.com에서는 '준비 중'으로만 보인다. 방침·약관 문구도 IMG_API가 있을 때만 바뀐다.
IMG_ON = True
IMG_FROM = '정해지면 적음'  # 이미지 서버를 여는 날(= 바뀐 방침·약관 시행일)
IMG_API = os.environ.get('IMG_API', '')  # 열 때 이미지 서버 주소를 기본값으로 적는다. 예: https://img.example.workers.dev
assert not IMG_API or 'localhost' in IMG_API or IMG_FROM[:2] == '20', '이미지 서버를 열기 전에 IMG_FROM(방침·약관 시행일)을 적어 주세요'
# 토스 미니앱 링크(웹에서 열리는 minion 주소). 페이지 slug: (앱 이름, 주소, 한 줄 안내). 도구 바로 아래 설명 첫머리에 한 줄로 붙는다
_T_HOL = ('2027 공휴일 달력', 'https://minion.toss.im/5u0jJyt1', '연휴와 연차 계획을 휴대폰 토스에서도 바로 볼 수 있어요.')
_T_AGE = ('만나이 계산기', 'https://minion.toss.im/111KOYac', '만 나이와 띠, 다음 생일을 토스에서도 바로 확인할 수 있어요.')
_T_SAL = ('연봉 실수령액 계산기', 'https://minion.toss.im/3l3MT1An', '내 연봉 실수령액을 토스에서도 바로 계산할 수 있어요.')
_T_JOB = ('실업급여 계산기', 'https://minion.toss.im/HEyloPVw', '받을 수 있는 실업급여를 토스에서도 바로 계산할 수 있어요.')
_T_LOT = ('로또 행운번호 뽑기', 'https://minion.toss.im/5B7dLSvs', '로또 번호 뽑기와 이번 주 당첨번호 확인은 토스에서 바로 할 수 있어요.')
TOSS = {'holidays': _T_HOL, 'calendar': _T_HOL, 'age': _T_AGE, 'age-table': _T_AGE,
        'salary': _T_SAL, 'insurance': _T_SAL, 'bonus': _T_SAL, 'unemployment': _T_JOB, 'severance': _T_JOB,
        'roulette': _T_LOT, 'ladder': _T_LOT}  # 애드센스 승인 전에는 도감(약 1만1천 쪽)을 배포하지 않음. 승인 후 True로 바꾸고 빌드

# 크몽 안내(우리 회사 유료 서비스). 셀러 도구 설명 첫머리에 한 줄. 유료라는 것과 운영자가 같다는 것을 꼭 밝힌다
_K_PIC = ('사진 수백 장의 이름 바꾸기, 폴더 나누기, 중복 찾기까지 자동으로 하고 싶다면', 'https://kmong.com/gig/906693', '사진·파일 자동 정리 프로그램 맞춤 제작', '크몽, 3만 원부터')
_K_MAR = ('수수료와 부가세를 빼고 남는 돈이 궁금하다면', 'https://kmong.com/gig/906547', '셀러 마진 계산 엑셀 파일', '크몽, 19,000원')
KMONG = {'nukki': _K_PIC, 'thumb': _K_PIC, 'detail': _K_PIC, 'convert': _K_PIC, 'compress': _K_PIC, 'vat': _K_MAR}

TOOLS = [
    ('nukki',     '누끼 따기',          '캡처를 붙여넣으면 배경을 지워 투명 PNG로',      '누끼',     'seller'),
    ('thumb',     '썸네일 크기 수정',    '대표이미지를 판매처 규격이나 원하는 가로세로로', '썸네일',   'seller'),
    ('detail',    '상세페이지 크기 조절', '상세 이미지를 판매처 가로폭에 한 번에 맞추기',   '상세페이지', 'seller'),
    ('sign',      '사인 누끼 따기',      '서명 사진 배경을 지워 투명 PNG로, 직접 그리기',  '사인 누끼', 'seller'),
    ('qr',        'QR코드 만들기',       '링크, 와이파이, 연락처 QR을 PNG, SVG로',        'QR코드',   'seller'),
    ('convert',   '이미지 변환',         'JPG PNG WEBP 서로 바꾸기, 여러 장 ZIP',         '이미지 변환', 'seller'),
    ('compress',  '이미지 용량 줄이기',   '500KB, 1MB처럼 원하는 용량 이하로 맞추기',       '용량',     'seller'),
    ('pdf-edit',  'PDF 편집',            'PDF에 글자, 서명, 날짜, 체크 넣기',              'PDF 편집', 'pdf'),
    ('pdf-merge', 'PDF 합치기',          '여러 PDF와 사진을 하나로',                      'PDF 합치기', 'pdf'),
    ('pdf-split', 'PDF 나누기',          '필요한 쪽만 뽑기, 쪽별로 나누기',                'PDF 나누기', 'pdf'),
    ('pdf-pages', 'PDF 페이지 정리',     '쪽 삭제, 순서 바꾸기, 회전',                     '페이지 정리', 'pdf'),
    ('pdf-mask',  'PDF 개인정보 가리기', '계약서, 등본의 주민번호와 주소를 가리고 PDF로', 'PDF 가리기', 'pdf'),
    ('jpg-to-pdf','JPG PDF 변환',        '사진 여러 장을 PDF 하나로',                     'JPG→PDF', 'pdf'),
    ('pdf-to-jpg','PDF JPG 변환',        'PDF 쪽을 JPG, PNG 이미지로',                    'PDF→JPG', 'pdf'),
    ('vat',       '부가세 계산기',       '공급가와 부가세 나누기, 한글 금액까지',         '부가세',   'seller'),
    ('yearend',   '연말정산 환급금 계산기', '13월의 월급, 돌려받을 돈 미리 계산',        '연말정산', 'life'),
    ('cartax',    '자동차세 계산기',     '배기량별 1년 세금과 연납 할인',               '자동차세', 'life'),
    ('parental',  '육아휴직 급여 계산기', '월별 육아휴직 급여와 6+6 부모육아휴직 총액',   '육아휴직', 'life'),
    ('bonus',     '성과급 세금 계산기',  '성과급, 상여금에서 떼는 세금과 실수령액',       '성과급',   'life'),
    ('gagyebu',   '가계부 엑셀 양식 2027', '무료 다운로드, 월별 예산과 연간 요약 자동',      '가계부',   'life'),
    ('salary',    '연봉 실수령액 계산기', '연봉에서 4대보험과 세금 빼고 매달 받는 돈',      '연봉',     'life'),
    ('insurance', '4대보험 계산기',      '월급별 근로자, 회사 부담 보험료',              '4대보험',  'life'),
    ('age',       '만나이 계산기',       '생년월일로 만 나이, 띠, 다음 생일까지',         '만나이',   'life'),
    ('age-table', '출생연도별 나이표',   '연도별 만 나이, 띠, 학년 한눈에',              '나이표',   'life'),
    ('percent',   '퍼센트 계산기',       '몇 %인지, 몇 % 올랐는지, 할인가까지',          '퍼센트',   'life'),
    ('loan',      '대출 이자 계산기',    '상환 방식별 월 상환액과 총 이자',              '대출이자',  'life'),
    ('wage',      '시급, 주휴수당 계산기', '시급으로 주휴수당, 월급, 최저임금 확인',        '시급',     'life'),
    ('severance', '퇴직금 계산기',       '입사일, 퇴사일, 월급으로 예상 퇴직금',          '퇴직금',   'life'),
    ('avgprice',  '물타기 계산기',       '주식 평단가, 추가 매수, 목표 평단가 수량',      '물타기',   'life'),
    ('interest',  '예금, 적금 이자 계산기', '세후 이자와 만기에 받는 돈',                 '이자',     'life'),
    ('shorts',    '유튜브 쇼츠 차단 방법', '앱 설정 0분, PC 쇼츠 숨기기, 아이 기기까지',   '쇼츠 차단', 'life'),
    ('count',     '글자수 세기',         '공백 포함, 제외, 바이트까지',                  '글자수',   'life'),
    ('discharge', '전역일 계산기',       '입대일로 전역일, 남은 날, 복무율까지',          '전역일',   'life'),
    ('duedate',   '출산예정일 계산기',   '마지막 생리일로 예정일, 임신 주수, 검사 시기',   '출산예정일', 'life'),
    ('gpa',       '학점 계산기',         '평점 평균 4.5, 4.3 만점, 전공 평점',          '학점',     'life'),
    ('reaction',  '반응속도 테스트',     '초록색이 되면 누르기, ms 측정과 평균 비교',     '반응속도', 'life'),
    ('holidays',  '2027년 공휴일 달력',  '대체공휴일, 연휴 10번, 인쇄용 달력',            '공휴일',   'life'),
    ('sudoku',    '스도쿠',              '무료 스도쿠 게임, 4단계 난이도, 메모와 힌트',    '스도쿠',   'life'),
    ('mines',     '지뢰찾기',            '무료 지뢰찾기, 초급·중급·고급, 깃발 모드',      '지뢰찾기', 'life'),
    ('tti',       '띠 계산기',           '띠와 간지, 2027 정미년, 띠별 나이표',          '띠',       'life'),
    ('cheongyak', '청약 가점 계산기',    '무주택기간, 부양가족, 통장 기간 84점 만점',     '청약 가점', 'life'),
    ('typing',    '타자 연습',           '한글 타수, 영어 WPM, 정확도',                    '타자 연습', 'life'),
    ('calendar',  '2027년 달력 인쇄·꾸미기', '사진·그림으로 꾸미는 A4 달력, 공휴일 표시',          '2027 달력', 'life'),
    ('ladder',    '사다리타기',          '온라인 사다리 게임, 이름과 결과 직접 입력',      '사다리',   'life'),
    ('roulette',  '룰렛 돌리기',         '온라인 돌림판, 메뉴 정하기와 당첨자 뽑기',      '룰렛',     'life'),
    ('elec',      '전기요금 계산기',      '누진 구간별 주택용 전기세, 겨울·여름 요금',      '전기요금', 'life'),
    ('unit',      '단위 변환기',          '인치 cm, 파운드 kg, 화씨 섭씨, 갤런 리터',      '단위 변환', 'life'),
    ('team',      '팀 나누기',            '이름 넣고 무작위 팀 편성, 떼어 놓기, 팀장 뽑기',  '팀 나누기', 'life'),
    ('dday',      'D-day 계산기',        '며칠 남았는지, 며칠 뒤, 100일 기념일',          '디데이',   'life'),
    ('unemployment', '실업급여 계산기',  '퇴사 전 월급으로 하루 금액, 받는 기간, 총액',   '실업급여', 'life'),
    ('leave',     '연차 계산기',         '입사일로 연차 개수, 1년 미만 월차, 연차수당',    '연차',     'life'),
    ('acqtax',    '주택 취득세 계산기',   '아파트 취득세율, 다주택 중과, 생애최초 감면',   '취득세',   'life'),
    ('rentconv',  '전월세 전환 계산기',   '전세를 월세로, 월세를 전세로, 법정 전환율 5.25%', '전월세 전환', 'life'),
    ('brokerage', '부동산 중개수수료 계산기', '복비 매매, 전세, 월세 요율과 부가세까지', '중개수수료', 'life'),
    ('pyeong',    '평수 계산기',         '평과 제곱미터 바로 바꾸기, 아파트 평형까지',     '평수',     'life'),
    ('bmi',       'BMI 계산기',          '키와 몸무게로 비만도, 정상 체중 범위',          'BMI',      'life'),
    ('prompt',    'AI 프롬프트 생성기',  '용도별로 ChatGPT, Claude에 넣을 프롬프트 만들기', '프롬프트', 'ai'),
    ('aitone',    'AI 말투 점검기',      'AI가 쓴 티 나는 표현 찾고 고치기',             'AI 말투',  'ai'),
    ('aiphoto',   'AI 상품 사진 프롬프트', '이미지 생성 AI용 상품 사진 프롬프트',          '상품 사진', 'ai'),
]
GROUPS = [('seller', '셀러 도구'), ('pdf', 'PDF 도구'), ('life', '생활 계산기'), ('ai', 'AI 도구')]
GROUP_OF = {t[0]: t[4] for t in TOOLS}
DOCS = [('about', '사이트 소개'), ('privacy', '개인정보처리방침'), ('terms', '이용약관'), ('contact', '문의하기')]
# 가이드 글 (2026-12-21 추가, 애드센스 재검토 대비 정보성 글). 원본 _src/guide/<slug>.html, 주소 /guide/<slug>/
# (slug, 제목, 한 줄 설명, 관련 도구 slug 목록, 작성일)
GUIDES = [
    ('nukki-photo', '누끼가 깔끔하게 따지는 상품 사진 찍는 법', '배경, 조명, 구도만 바꿔도 누끼 품질이 달라져요. 촬영 전 준비부터 누끼 뒤 정리까지', ['nukki', 'thumb', 'compress'], '2026-12-21'),
    ('vat-schedule-2027', '2027 개인사업자 부가세 신고 일정과 준비 순서', '일반과세자와 간이과세자의 2027년 신고 기한, 예정고지, 신고 전에 챙길 자료', ['vat', 'percent'], '2026-12-21'),
    ('image-format', '상품 이미지 JPG, PNG, WEBP 언제 쓰나요', '쇼핑몰에 올릴 이미지 형식 고르는 법과 화질은 지키고 용량만 줄이는 순서', ['convert', 'compress', 'thumb', 'detail'], '2026-12-21'),
    # 2026-12-22 애드센스 2차 거절('가치가 별로 없는 콘텐츠') 뒤 추가 7편
    ('detail-page-images', '상세페이지 이미지 만드는 순서: 크기, 나누기, 용량', '가로폭 정하기부터 글자 크기, 긴 이미지 나누기, 용량 맞추기까지 순서대로', ['detail', 'thumb', 'compress', 'convert'], '2026-12-22'),
    ('parttime-boss', '알바 쓰는 사장님이 알아야 할 시급, 주휴수당, 4대보험, 3.3%', '최저임금, 주휴수당, 4대보험, 3.3%, 퇴직금까지 알바 고용 전 사장님 체크리스트', ['wage', 'insurance', 'severance', 'leave'], '2026-12-22'),
    ('payslip', '월급 명세서 읽는 법: 세전에서 실수령액까지', '기본급, 비과세 식대, 4대보험, 소득세까지 월급 명세서 한 줄씩 읽기', ['salary', 'insurance', 'bonus', 'yearend'], '2026-12-22'),
    ('before-resign', '퇴사 전에 챙길 돈과 서류, 순서대로 정리', '퇴직금, 연차수당, 실업급여, 건강보험 전환, 연말정산을 퇴사 일정 순서대로', ['severance', 'leave', 'unemployment', 'insurance', 'yearend'], '2026-12-22'),
    ('pdf-privacy', '계약서, 등본 PDF 보내기 전에 개인정보 가리는 법', '검은 네모만 올리면 안 되는 이유와 서류별로 가릴 것, 저장 후 확인하는 법', ['pdf-mask', 'pdf-edit', 'pdf-split', 'pdf-merge'], '2026-12-22'),
    ('apartment-area', '아파트 평형 읽는 법: 전용면적, 공급면적, 59형과 84형', '전용, 공급, 계약면적 차이와 59형·84형 뜻, 세금과 수수료 면적 기준', ['pyeong', 'acqtax', 'brokerage', 'cheongyak'], '2026-12-22'),
    ('why-tteokdogu', '찰떡도구를 만든 이유: 누끼 하나에 일주일을 기다리던 판매 현장', '운영사와 입점사 양쪽에서 겪은 누끼·규격·계약서 문제와 앞으로 지킬 원칙', ['nukki', 'thumb', 'detail', 'pdf-mask'], '2026-12-22'),
    ('jeonse-to-wolse', '전세를 월세로 바꿀 때 계산 순서', '법정 전환율로 월세 계산, 갱신과 새 계약 차이, 손익, 수수료, 신고', ['rentconv', 'brokerage', 'loan', 'interest'], '2026-12-22'),
    ('yearend-checklist-2027', '2027 연말정산 준비 순서: 12월 31일 전에 할 일과 1월 일정', '12월에 챙길 공제, 1월 간소화 자료 확인, 부양가족에서 자주 틀리는 기준까지 날짜순으로', ['yearend', 'salary', 'pdf-merge', 'bonus'], '2026-12-24'),
    ('tax-invoice', '세금계산서 발급 순서: 공급가액, 발급 기한, 반품 때 수정하는 법', '부가세 나누기, 전자 발급 의무, 다음 달 10일 기한, 가산세, 수정세금계산서 예시', ['vat', 'percent'], '2026-12-24'),
]
GUIDE_FOR = {}
IMG_WORDS = {
    # 방침은 바꾸기 30일 전(적어도 7일 전)에 알리기로 약속했다. 여는 날을 정하면 아래 시행일을 채운다
    'privacy': [
        ('시행일 2026년 11월 30일', '시행일 ' + IMG_FROM),
        ('이름이나 연락처 같은 개인정보를 직접 수집하지 않습니다.</b>', '이름이나 연락처 같은 개인정보를 직접 수집하지 않습니다.</b> 다만 셀러 코드를 신청하면 연락처를 받습니다(2-1항).'),
        ('이용자의 브라우저 안에서만 처리되며 사이트 서버로 전송되지 않습니다.', '이용자의 브라우저 안에서만 처리되며 사이트 서버로 전송되지 않습니다. 예외는 하나로, <a href="{LINK}">이미지 URL 만들기</a>에서 이용자가 직접 올린 이미지만 서버에 저장합니다.'),
        ('    <h2>3. 자동으로 처리되는 정보</h2>', """    <h2>2-1. 이미지 URL 만들기</h2>
    <ul>
      <li>저장하는 것: 이용자가 '올리고 URL 받기'를 누른 이미지, 파일 이름, 폴더 이름(상품 이름), 용량, 올린 시각, 셀러 코드(되돌릴 수 없게 바꾼 값). 사진 속 촬영 위치와 기기 정보는 저장 전에 지웁니다.</li>
      <li>이미지 주소를 아는 사람은 누구나 그 이미지를 볼 수 있습니다. 개인정보가 있는 이미지는 올리지 말아 주세요.</li>
      <li>보관 기간: 이용자가 지우거나 셀러 코드 이용을 끝낼 때까지 보관합니다. 지운 이미지는 휴지통에 60일 동안 두었다가 완전히 지우며, 이용자가 바로 비울 수도 있습니다. 서비스를 끝낼 때는 30일 전에 알리고 모두 지웁니다.</li>
      <li>셀러 코드를 신청하면 연락처를 받아 코드 전달과 서비스 안내에만 쓰고, 이용이 끝나면 지웁니다.</li>
      <li>신고로 내려간 이미지는 같은 파일이 다시 올라오지 않게 파일의 지문 값(이미지를 되살릴 수 없는 숫자)만 남겨 둡니다.</li>
      <li>신고를 받으면 신고 내용과 답을 받을 이메일(적은 경우)을 처리에 쓰고, 처리가 끝난 뒤 1년 안에 지웁니다. 법령에 따른 신고나 수사기관의 적법한 요청이 있으면 관련 기록을 따로 보관할 수 있습니다.</li>
      <li>이미지는 Cloudflare의 저장 공간에 보관하며, 전송을 빠르게 하기 위해 한국 밖의 서버에 저장되거나 전달될 수 있습니다.</li>
    </ul>

    <h2>3. 자동으로 처리되는 정보</h2>"""),
    ],
    'terms': [
        ('시행일 2026년 12월 21일', '시행일 ' + IMG_FROM),
        ('이용자의 브라우저 안에서만 처리돼요.</p>', '이용자의 브라우저 안에서만 처리돼요. 이미지 URL 만들기에서 직접 올린 이미지만 예외예요.</p>'),
        ('사이트 서버로 보내지지 않아요. 자세한', '사이트 서버로 보내지지 않아요. <a href="{LINK}">이미지 URL 만들기</a>에서 직접 올린 이미지만 서버에 저장돼요. 자세한'),
        ('운영자는 이 파일을 받지 않으므로 보관하거나 이용하지 않아요.</li>', '운영자는 이 파일을 받지 않으므로 보관하거나 이용하지 않아요. 이미지 URL 만들기에 올린 이미지는 주소로 보여 주는 데에만 써요.</li>'),
        ('    <h2>제7조 (광고)</h2>', """    <h2>제6조의2 (이미지 URL 만들기)</h2>
    <ul>
      <li>셀러 코드를 받은 이용자만 올릴 수 있어요. 코드는 다른 사람에게 주지 말아 주세요.</li>
      <li>본인이 권리를 가졌거나 사용 허락을 받은 상품 이미지만 올릴 수 있어요. 불법촬영물, 아동·청소년 성착취물, 사기나 피싱에 쓰는 이미지, 개인정보가 담긴 이미지는 올릴 수 없어요.</li>
      <li>신고가 들어오거나 위 내용을 어긴 이미지는 운영자가 먼저 숨기거나 지울 수 있고, 되풀이하면 코드를 멈춰요. 잘못 내려간 이미지는 문의하면 확인해서 되살려요.</li>
      <li>무료 시험 운영이라 저장 용량과 하루 올리는 장수에 한도가 있고, 일시적으로 이미지가 열리지 않을 수 있어요. 원본은 이용자가 따로 보관해 주세요.</li>
      <li>서비스를 끝낼 때는 30일 전에 알리고, 그동안 올린 이미지를 한 번에 받을 수 있게 해요.</li>
    </ul>

    <h2>제7조 (광고)</h2>"""),
    ],
    '': [('이미지 변환과 계산은 모두 브라우저 안에서 끝나요.', "이미지 변환과 계산은 모두 브라우저 안에서 끝나요. '이미지 URL 만들기'에 직접 올린 이미지만 서버에 저장돼요.")],
    'about': [('사진을 서버로 보내지 않아요.', '사진을 서버로 보내지 않아요. <a href="{LINK}">이미지 URL 만들기</a>에 직접 올린 이미지만 예외예요.')],
    'guide/why-tteokdogu': [('서버로 보내지 않고 내 브라우저 안에서만 처리해요.', '서버로 보내지 않고 내 브라우저 안에서만 처리해요(주소를 받으려고 직접 올린 이미지는 예외예요).')],
    'nukki': [('모든 처리가 이 브라우저 안에서 끝납니다.', '모든 누끼 처리가 이 브라우저 안에서 끝납니다.')],
}
for _g in GUIDES:
    for _t in _g[3]: GUIDE_FOR.setdefault(_t, []).append(_g)

def link(r, slug):
    if slug == 'guide' or slug.startswith('guide/'):
        return f'{r}{slug}/' if CLEAN else f'{r}{slug}/index.html'
    if slug == '':
        return (r or './') if CLEAN else r + 'index.html'
    return f'{r}{slug}/' if CLEAN else f'{r}{slug}/index.html'

def og_image(cur):
    """도구마다 공유 이미지(assets/og/<slug>.png, 생성기는 프로젝트 파일 tteokdogu/og-gen). 없으면 사이트 공통 이미지"""
    f = os.path.join(_ROOT, 'assets', 'og', cur + '.png') if cur else ''
    return f'{SITE}/assets/og/{cur}.png?v={AV("og/" + cur + ".png")}' if f and os.path.exists(f) else f'{SITE}/assets/og.png'

def head(title, desc, r, extra_css='', cur=''):
    url = SITE + '/' + (cur + '/' if cur else '')
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script>(function(h){{if(/^doguham\\.pages\\.dev$|^www\\./.test(h))location.replace("{SITE}"+location.pathname+location.search+location.hash)}})(location.hostname)</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:locale" content="ko_KR">
<meta property="og:image" content="{og_image(cur)}">
<meta property="og:image:alt" content="{title}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<link rel="alternate" type="application/rss+xml" title="{BRAND}" href="{SITE}/rss.xml">
{'<meta name="robots" content="noindex">' if cur == 'imgurl' else ''}{build_intl.ko_alternates(SITE, cur) if INTL_ON else ''}
{"" if cur in NO_ADS else f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{ADSENSE}" crossorigin="anonymous"></script>'}
{"".join(v + chr(10) for v in VERIFY) if not cur else ""}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%23c4401a%27/%3E%3Crect x=%2712%27 y=%2710%27 width=%2712%27 height=%2712%27 rx=%273%27 fill=%27%23fff%27/%3E%3C/svg%3E">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#111214">
<link rel="icon" href="/assets/pwa/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/pwa/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}assets/site.css?v={AV('site.css')}">
{extra_css}
</head>
<body>'''

def top(r, cur):
    g = GROUP_OF.get(cur)
    hub = link(r, '')
    items = ''.join(
        f'<a href="{hub}#{k}"{" aria-current=page" if k == g else ""}>{n}</a>' for k, n in GROUPS)
    items += f'<a href="{link(r, "guide")}"{" aria-current=page" if cur == "guide" or cur.startswith("guide/") else ""}>가이드</a>'  # 2026-12-22 가이드를 맨 위 메뉴에
    return f'''<div class="wrap"><header class="top">
  <a class="mark" href="{hub}"><i></i><span>{BRAND}</span></a>
  <nav aria-label="도구 묶음">{items}</nav>
</header></div>'''

def more(r, cur):
    g = GROUP_OF.get(cur)
    grp = [t for t in TOOLS if t[4] == g]
    # 2026-12-22: 같은 묶음 전체(생활 41개)를 다 걸면 본문보다 링크 목록이 길어져서, TOOLS 순서상 가까운 6개만 보여 준다
    if len(grp) > 7 and cur in [t[0] for t in grp]:
        i = [t[0] for t in grp].index(cur)
        same = [grp[(i + k) % len(grp)] for k in (-3, -2, -1, 1, 2, 3)]
    else:
        same = [t for t in grp if t[0] != cur]
    items = ''.join(
        f'<a href="{link(r, s)}"><svg class="i"><use href="{r}assets/icons.svg#i-arrow-right"/></svg>{n}</a>'
        for s, n, _, sh, gg in same)
    items += f'<a href="{link(r, "")}"><svg class="i"><use href="{r}assets/icons.svg#i-arrow-right"/></svg>도구 전체 보기</a>'
    # 다른 묶음 인기 도구: 셀러·PDF·AI 도구는 들어오는 링크가 3~12개뿐이라(생활 41개) 묶음을 건너 잇는다 (2026-12-18 internal-linking 점검)
    pop = [t for s in POPULAR for t in TOOLS if t[0] == s and t[4] != g and s != cur]
    if pop:
        items += '<span style="flex-basis:100%;margin-top:8px;color:var(--mute);font-size:14px">다른 묶음 도구</span>' + ''.join(
            f'<a href="{link(r, s)}"><svg class="i"><use href="{r}assets/icons.svg#i-arrow-right"/></svg>{n}</a>' for s, n, _, sh, gg in pop)
    gl = GUIDE_FOR.get(cur, [])
    if gl:
        items += '<span style="flex-basis:100%;margin-top:8px;color:var(--mute);font-size:14px">함께 읽으면 좋은 가이드</span>' + ''.join(
            f'<a href="{link(r, "guide/" + g[0])}"><svg class="i"><use href="{r}assets/icons.svg#i-arrow-right"/></svg>{g[1]}</a>' for g in gl)
    return f'<div class="more">{items}</div>'

POPULAR = ['nukki', 'sign', 'pdf-mask', 'qr', 'age']

import datetime as _dt
def age_vals():
    Y = _dt.date.today().year
    return {'{YEAR}': str(Y), '{YEAR1}': str(Y + 1), '{Y19}': str(Y - 19), '{YS1}': str(Y - 7), '{YS2}': str(Y - 6), '{EX1}': str(Y - 1990 - 1), '{EX2}': str(Y - 1990),
            '{B29}': str(Y - 29), '{B29b}': str(Y - 30), '{B29k}': str(Y - 28), '{A12}': str(Y - 2012), '{A12b}': str(Y - 2013), '{A12k}': str(Y - 2011)}

def age_fill(text):
    for k, v in age_vals().items():
        text = text.replace(k, v)
    if '{AGETABLE}' in text:
        Y = _dt.date.today().year
        Z = ['원숭이','닭','개','돼지','쥐','소','호랑이','토끼','용','뱀','말','양']
        rows = ''.join(f'<tr data-y="{y}"><td>{y}년생</td><td class="z">{Z[y % 12]}띠</td><td>{max(0, Y - y)}세</td><td>{max(0, Y - y - 1) if y < Y else "-"}{"세" if y < Y else ""}</td><td>{Y - y}세</td><td>{Y - y + 1}세</td></tr>' for y in range(Y, 1939, -1))
        tbl = (f'<div class="tblwrap"><table class="agetbl" id="ageTbl" data-year="{Y}"><thead><tr><th>출생연도</th><th>띠</th><th>만 나이<br>생일 후</th><th>만 나이<br>생일 전</th><th>연 나이</th><th>세는 나이</th></tr></thead><tbody>{rows}</tbody></table></div>')
        text = text.replace('{AGETABLE}', tbl)
    if '{AGE2YEAR}' in text:
        Y = _dt.date.today().year
        rows = ''.join(f'<tr id="n{n}"><td>{n}살</td><td>{Y - n}년생</td><td>{Y - n - 1}년생</td><td>{Y - n + 1}년생</td></tr>' for n in range(1, 81))
        text = text.replace('{AGE2YEAR}', f'<div class="tblwrap"><table class="agetbl"><thead><tr><th>나이</th><th>만 나이<br>생일 지남</th><th>만 나이<br>생일 전</th><th>세는 나이</th></tr></thead><tbody>{rows}</tbody></table></div>')
    if '{GRADETABLE}' in text:
        Y = _dt.date.today().year
        Z = ['원숭이','닭','개','돼지','쥐','소','호랑이','토끼','용','뱀','말','양']
        def grade(y):
            g = Y - y - 6
            if g < 1: return '미취학'
            if g <= 6: return f'초등학교 {g}학년'
            if g <= 9: return f'중학교 {g-6}학년'
            if g <= 12: return f'고등학교 {g-9}학년'
            if g == 13: return '대학교 1학년 나이'
            return '-'
        def note(y):
            k = Y - y
            return {7: '초등학교 입학', 13: '중학교 입학', 16: '고등학교 입학', 19: '1월 1일부터 술·담배 구매 가능', 20: '생일부터 민법상 성년(만 19세)', 65: '생일부터 기초연금·지하철 무료 나이(만 65세)'}.get(k, '')
        rows = ''.join(f'<tr data-y="{y}"><td>{y}년생</td><td class="z">{Z[y % 12]}띠</td><td>{max(0, Y - y)}세</td><td>{(str(Y - y - 1) + "세") if y < Y else "-"}</td><td class="z">{grade(y)}</td><td class="z">{note(y)}</td></tr>' for y in range(Y, 1929, -1))
        tbl = (f'<div class="tblwrap"><table class="agetbl" id="ageTbl" data-year="{Y}"><thead><tr><th>출생연도</th><th>띠</th><th>만 나이<br>생일 후</th><th>만 나이<br>생일 전</th><th>{Y}년 학년</th><th>올해 생기는 일</th></tr></thead><tbody>{rows}</tbody></table></div>')
        text = text.replace('{GRADETABLE}', tbl)
    return text

def pyeong_fill(text):
    """평수 숫자표: 내린 /pyeong/<㎡>/ 페이지들이 잡던 'N제곱미터', 'N평' 검색어를 허브 한 쪽의 표로 받음 (2026-12-18, keyword-clustering 점검)"""
    from decimal import Decimal, ROUND_HALF_UP
    f = lambda x: str(x.quantize(Decimal('0.01'), ROUND_HALF_UP))
    def grid(items):
        return '<ul class="pgrid" style="list-style:none;padding:0;margin:12px 0 4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px">' + ''.join(
            f'<li id="{i}" style="background:var(--surface);border-radius:10px;padding:8px 10px;font-family:\'IBM Plex Mono\',monospace;font-size:14px"><b>{k}</b><br>{v}</li>' for i, k, v in items) + '</ul>'
    if '{PY_M2TABLE}' in text:
        ms = list(range(10, 101)) + list(range(105, 171, 5))
        text = text.replace('{PY_M2TABLE}', grid([(f'm{m}', f'{m}㎡', f'{f(Decimal(m) * 121 / 400)}평') for m in ms]))
    if '{PY_PTABLE}' in text:
        ps = list(range(1, 61)) + list(range(65, 101, 5))
        text = text.replace('{PY_PTABLE}', grid([(f'p{p}', f'{p}평', f'{f(Decimal(p) * 400 / 121)}㎡') for p in ps]))
    return text

def docnav(r, cur):
    items = ''.join(f'<a href="{link(r, s)}"{" aria-current=page" if s == cur else ""}>{n}</a>' for s, n in DOCS)
    return f'<nav class="side" aria-label="사이트 안내"><b>사이트 안내</b>{items}</nav>'

def guidenav(r, cur):
    items = f'<a href="{link(r, "guide")}"{" aria-current=page" if cur == "guide" else ""}>가이드 전체</a>' + ''.join(
        f'<a href="{link(r, "guide/" + g[0])}"{" aria-current=page" if cur == "guide/" + g[0] else ""}>{g[1]}</a>' for g in GUIDES)
    return f'<nav class="side" aria-label="가이드"><b>가이드</b>{items}</nav>'

def guidelist(r):
    lis = ''.join(f'<li><a href="{link(r, "guide/" + g[0])}"><b>{g[1]}</b></a><br><span style="color:var(--mute);font-size:15px">{g[2]}</span></li>' for g in GUIDES)
    return f'<ul class="guidelist" style="list-style:none;padding:0;display:grid;gap:18px">{lis}</ul>'

def guide_tools(r, cur):
    g = next((g for g in GUIDES if 'guide/' + g[0] == cur), None)
    if not g: return ''
    names = {t[0]: t[1] for t in TOOLS}
    lis = ''.join(f'<li><a href="{link(r, s)}">{names[s]}</a></li>' for s in g[3] if s in names)
    return f'<h2>이 글과 함께 쓰는 도구</h2><ul>{lis}</ul>'

def toollist(r):
    out = ''
    for k, gname in GROUPS:
        lis = ''.join(f'<li><a href="{link(r, s)}">{n}</a></li>' for s, n, d, sh, g in TOOLS if g == k)
        out += f'<h3>{gname}</h3><ul class="toolgrid">{lis}</ul>'
    return out

def foot(r):
    note = " 이미지 URL 만들기에서 '올리고 URL 받기'를 누른 이미지만 서버에 저장돼요." if IMG_ON and IMG_API else ''
    docs = f'<a href="{link(r, "guide")}">가이드</a> ' + ' '.join(f'<a href="{link(r, s)}">{n}</a>' for s, n in DOCS)
    return f'''<footer><div class="wrap"><nav class="fnav" aria-label="사이트 안내">{docs}</nav><span>{BRAND}. 찰떡같이 필요한 도구를 모았어요. 모든 계산과 이미지 처리는 내 브라우저 안에서 끝나요.{note}</span><span>판매처 규격은 바뀔 수 있으니 등록 화면 안내도 함께 확인하세요.</span><span>운영 주은컴퍼니 (Jueun Company). 문의 contact@tteokdogu.com</span></div></footer>
<script src="{r}assets/site.js?v={AV('site.js')}"></script>
<script src="{r}assets/stars.js?v={AV('stars.js')}" defer></script>'''



def faq_ld(qa):
    return '<script type="application/ld+json">' + json.dumps({
        "@context": "https://schema.org", "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in qa]
    }, ensure_ascii=False) + '</script>'

GAME_SLUGS = {'sudoku', 'mines', 'reaction', 'typing', 'ladder', 'roulette'}

def tool_ld(cur, meta):
    """도구 페이지 구조화 데이터: 무료 웹앱 + 이동 경로(홈 > 도구). 2026-12-18 seo-schema 스킬 점검으로 추가"""
    t = next((t for t in TOOLS if t[0] == cur), None)
    if not t: return ''
    url = f'{SITE}/{cur}/'
    cat = 'GameApplication' if cur in GAME_SLUGS else 'UtilitiesApplication'
    data = [{
        "@context": "https://schema.org", "@type": "WebApplication",
        "name": t[1], "url": url, "description": re.sub('<[^>]+>', '', meta['desc']),
        "applicationCategory": cat, "operatingSystem": "Any (웹 브라우저)",
        "inLanguage": "ko", "isAccessibleForFree": True,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"},
        "publisher": {"@type": "Organization", "@id": SITE + "/#org", "name": "주은컴퍼니", "url": SITE + "/"}
    }, {
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": BRAND, "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": t[1], "item": url}]
    }]
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + '</script>'

def guide_ld(cur, meta):
    g = next((g for g in GUIDES if 'guide/' + g[0] == cur), None)
    if not g: return ''
    url = f'{SITE}/{cur}/'
    data = [{"@context": "https://schema.org", "@type": "Article", "headline": g[1], "description": re.sub('<[^>]+>', '', meta['desc']),
             "url": url, "mainEntityOfPage": url, "inLanguage": "ko", "datePublished": g[4], "dateModified": meta.get('updated', g[4]),
             "author": {"@id": SITE + "/#org"}, "publisher": {"@type": "Organization", "@id": SITE + "/#org", "name": "주은컴퍼니", "url": SITE + "/"},
             "image": og_image('')},
            {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": BRAND, "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "가이드", "item": SITE + "/guide/"},
                {"@type": "ListItem", "position": 3, "name": g[1], "item": url}]}]
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + '</script>'

def site_ld():
    """홈 구조화 데이터: 사이트 이름과 운영 주체 (2026-12-18 ai-visibility 점검)"""
    data = [{"@context": "https://schema.org", "@type": "WebSite", "name": BRAND, "alternateName": ["떡도구", "Tteokdogu"],
             "url": SITE + "/", "inLanguage": "ko", "publisher": {"@id": SITE + "/#org"}, "description": "설치와 가입 없이 브라우저에서 바로 쓰는 무료 도구 모음. 누끼 따기, PDF 도구, 생활 계산기"},
            {"@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", "name": "주은컴퍼니", "alternateName": "Jueun Company",
             "url": SITE + "/", "logo": SITE + "/assets/pwa/icon-512.png", "email": "contact@tteokdogu.com"}]
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + '</script>'

def faq_html(r, qa, title='자주 묻는 질문'):
    items = ''.join(f'<details><summary>{q}<svg class="i"><use href="{r}assets/icons.svg#i-caret-down"/></svg></summary><p>{a}</p></details>' for q, a in qa)
    return f'<section class="band" id="faq"><div class="wrap faq reveal"><h2>{title}</h2><div>{items}</div></div></section>'

import longtail

def url_btn(r):
    if not IMG_ON: return ''
    live = ' data-live="1"' if IMG_API else ''
    return f'<button class="btn" id="toUrl" type="button" style="grid-column:1/-1" data-to="{link(r, "imgurl")}"{live} hidden><svg class="i"><use href="{r}assets/icons.svg#i-upload-simple"/></svg>이미지 URL 만들기로 보내기</button><script src="{r}assets/imgurl-send.js?v={AV("imgurl-send.js")}"></script>'

def img_words(cur, body, r):
    """이미지 서버를 열면 '서버로 보내지 않는다'는 문구에 예외를 붙인다. 원본 문장이 바뀌면 빌드가 멈춰서 알려 준다"""
    for a, b in IMG_WORDS.get(cur, []):
        assert a in body, (cur, a)
        body = body.replace(a, b.replace('{LINK}', link(r, 'imgurl')), 1)
    return body

def render(name, r, cur):
    src = open(os.path.join(SRC, name), encoding='utf-8').read()
    if '{YEAR}' in src or '{AGETABLE}' in src or '{AGE2YEAR}' in src or '{GRADETABLE}' in src:
        src = age_fill(src)
    if '{PY_' in src:
        src = pyeong_fill(src)
    meta = json.loads(re.search(r'<!--META(.*?)-->', src, re.S).group(1))
    body = re.sub(r'<!--META.*?-->', '', src, flags=re.S)
    qa = meta.get('faq', [])
    css = meta.get('css', '')
    if meta.get('css_file'): css = open(os.path.join(SRC, meta['css_file']), encoding='utf-8').read()
    tail = meta.get('script_tail', '')
    if meta.get('script_file'): tail = '<script>\n' + open(os.path.join(SRC, meta['script_file']), encoding='utf-8').read() + '\n</script>'
    page = head(meta['title'], meta['desc'], r, f'<style>{css}</style>' if css else '', cur) + top(r, cur)
    body = body.replace('{R}', r).replace('{MORE}', more(r, cur))
    body = re.sub(r'\{V:([\w./-]+)\}', lambda m: AV(m.group(1)), body)  # {V:qrcode.js} -> 내용 해시
    body = body.replace('{FAQ}', faq_html(r, qa) + faq_ld(qa) if qa else '')
    body = body.replace('{DOCNAV}', docnav(r, cur)).replace('{TOOLLIST}', toollist(r))
    body = body.replace('{GUIDENAV}', guidenav(r, cur)).replace('{GUIDELIST}', guidelist(r)).replace('{GUIDETOOLS}', guide_tools(r, cur))
    for g in GUIDES:
        body = body.replace('{G:' + g[0] + '}', link(r, 'guide/' + g[0]))
    body = body.replace('{G:}', link(r, 'guide'))
    body = body.replace('{URLBTN}', url_btn(r)).replace('{IMG_API}', IMG_API)
    if IMG_ON and IMG_API: body = img_words(cur, body, r)
    for s in [t[0] for t in TOOLS] + [d[0] for d in DOCS]:
        body = body.replace('{L:' + s + '}', link(r, s))
    if cur in TOSS:
        _n, _u, _d = TOSS[cur]
        body = body.replace('<div class="wrap prose reveal">', f'<div class="wrap prose reveal">\n    <p class="tossln" style="background:var(--acc-soft);border-radius:12px;padding:12px 16px;margin:0 0 28px">토스에서도 바로 열기: <a href="{_u}" rel="noopener">{_n}</a>. {_d}</p>', 1)
    if cur in KMONG:
        _w, _u, _n, _p = KMONG[cur]
        _k = f'<p class="tossln" style="background:var(--acc-soft);border-radius:12px;padding:12px 16px;margin:0 0 28px"><b>찰떡도구 운영사(주은컴퍼니)의 유료 상품 안내</b><br>{_w}: <a href="{_u}" target="_blank" rel="noopener nofollow">{_n}</a> ({_p}). 이 페이지의 도구는 계속 무료예요.</p>'
        assert '<div class="wrap prose reveal">' in body, cur
        body = body.replace('<div class="wrap prose reveal">', '<div class="wrap prose reveal">\n    ' + _k, 1)
    body = body.replace('{LT_PYEONG}', longtail.hub_links('pyeong', r) if LT_ON else '').replace('{LT_AGE}', longtail.hub_links('age', r) if LT_ON else '')
    page += body + (site_ld() if cur == '' else (guide_ld(cur, meta) if cur.startswith('guide/') else tool_ld(cur, meta))) + foot(r) + tail + '\n</body>\n</html>\n'
    return page

pages = [('index.html', '', '', 'index.html')] + [(f'{t[0]}.html', '../', t[0], f'{t[0]}/index.html') for t in TOOLS] + [(f'{d[0]}.html', '../', d[0], f'{d[0]}/index.html') for d in DOCS]
pages += [('guide/index.html', '../', 'guide', 'guide/index.html')] + [(f'guide/{g[0]}.html', '../../', 'guide/' + g[0], f'guide/{g[0]}/index.html') for g in GUIDES]
if IMG_ON: pages.append(('imgurl.html', '../', 'imgurl', 'imgurl/index.html'))
for name, r, cur, out in pages:
    if not os.path.exists(os.path.join(SRC, name)):
        print('skip', name); continue
    html = render(name, r, cur)
    html = html.replace('icons.svg#', 'icons.svg?v=' + AV('icons.svg') + '#')  # 아이콘 파일이 바뀌면 옛 캐시 대신 새로 받게
    for ch in '—–':
        if ch in html: print('DASH in', name)
    p = os.path.join(OUT, out); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(html)
    print('built', out, len(html))

def _write(out, html):
    html = html.replace('icons.svg#', 'icons.svg?v=' + AV('icons.svg') + '#')
    for ch in '—–':
        if ch in html: print('DASH in', out)
    p = os.path.join(OUT, out); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(html)
EXTRA = longtail.build_all(OUT, {'head': head, 'top': top, 'foot': foot, 'faq': lambda r, qa: faq_html(r, qa) + faq_ld(qa)}, _write) if CLEAN and LT_ON else []
print('built longtail', len(EXTRA))

if CLEAN:
    import datetime
    today = datetime.date.today().isoformat()
    urls = [SITE + '/'] + [f'{SITE}/{t[0]}/' for t in TOOLS if os.path.exists(os.path.join(SRC, t[0] + '.html'))] + [f'{SITE}/{d[0]}/' for d in DOCS] + [f'{SITE}/guide/'] + [f'{SITE}/guide/{g[0]}/' for g in GUIDES] + [f'{SITE}/{u}' for u in EXTRA]
    if INTL_ON: urls += build_intl.run(OUT, SITE, ADSENSE, CLEAN)
    if MC_ON: urls += build_mc.run(OUT, SITE, ADSENSE)
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    import subprocess as _sp
    def _gdate(*fns):
        try:
            out = _sp.run(['git', 'log', '-1', '--format=%cs', '--', *fns], cwd=SRC, capture_output=True, text=True).stdout.strip()
            return out or today
        except Exception:
            return today
    _lt = _gdate('longtail.py', 'age.html', 'pyeong.html')
    def _lm(u):
        p = u[len(SITE):].strip('/')
        if p == '': return _gdate('index.html')
        if '/' not in p and os.path.exists(os.path.join(SRC, p + '.html')): return _gdate(p + '.html')
        if p == 'guide': return _gdate('guide')
        if p.startswith('guide/') and os.path.exists(os.path.join(SRC, p + '.html')): return _gdate(p + '.html')
        if p.startswith(('age/', 'pyeong/')): return _lt
        return None
    def _row(u):
        d = _lm(u)
        return f'  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n' if d else f'  <url><loc>{u}</loc></url>\n'
    sm += ''.join(_row(u) for u in urls) + '</urlset>\n'
    open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8').write(sm)
    open(os.path.join(OUT, 'ads.txt'), 'w', encoding='utf-8').write(f'google.com, {ADSENSE}, DIRECT, f08c47fec0942fa0\n')
    open(os.path.join(OUT, 'robots.txt'), 'w', encoding='utf-8').write(f'User-agent: *\nAllow: /\nDisallow: /_src/\nDisallow: /CLAUDE.md\n\nSitemap: {SITE}/sitemap.xml\n')
    print('built sitemap.xml', len(urls))
    # RSS (네이버 서치어드바이저 제출용): 한국어 도구 페이지만, 날짜는 원본 파일의 마지막 커밋일
    import subprocess, email.utils, html as _h
    def _date(fn):
        try:
            iso = subprocess.run(['git', 'log', '-1', '--format=%cI', '--', fn], cwd=SRC, capture_output=True, text=True).stdout.strip()
            d = datetime.datetime.fromisoformat(iso) if iso else datetime.datetime.now(datetime.timezone.utc)
        except Exception:
            d = datetime.datetime.now(datetime.timezone.utc)
        return d
    items = []
    for s_, n_, d_, sh_, g_ in TOOLS:
        fn = s_ + '.html'
        if not os.path.exists(os.path.join(SRC, fn)): continue
        m = json.loads(re.search(r'<!--META(.*?)-->', open(os.path.join(SRC, fn), encoding='utf-8').read(), re.S).group(1))
        t = m['title'].replace('{YEAR}', str(datetime.date.today().year))
        ds = m['desc'].replace('{YEAR}', str(datetime.date.today().year))
        items.append((_date(fn), t, f'{SITE}/{s_}/', ds))
    for g in GUIDES:
        fn = f'guide/{g[0]}.html'
        if os.path.exists(os.path.join(SRC, fn)):
            items.append((_date(fn), g[1], f'{SITE}/guide/{g[0]}/', g[2]))
    items.sort(key=lambda x: x[0], reverse=True)
    rss = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n'
    rss += f'<title>{BRAND}</title>\n<link>{SITE}/</link>\n<description>찰떡같이 필요한 무료 도구 모음. 셀러 이미지 도구와 생활 계산기</description>\n<language>ko</language>\n'
    rss += f'<lastBuildDate>{email.utils.format_datetime(items[0][0])}</lastBuildDate>\n'
    for d, t, u, ds in items:
        rss += f'<item><title>{_h.escape(t)}</title><link>{u}</link><guid>{u}</guid><description>{_h.escape(ds)}</description><pubDate>{email.utils.format_datetime(d)}</pubDate></item>\n'
    rss += '</channel>\n</rss>\n'
    open(os.path.join(OUT, 'rss.xml'), 'w', encoding='utf-8').write(rss)
    print('built rss.xml', len(items))
    # llms.txt: AI 도구가 사이트를 정확히 읽도록 쓴 소개 (llmstxt.org 형식, 2026-12-18 seo-ai-visibility 점검)
    L = [f'# {BRAND} (tteokdogu.com)', '', '> 설치와 가입 없이 브라우저에서 바로 쓰는 한국어 무료 도구 모음이에요. 이미지와 PDF는 서버로 올라가지 않고 내 기기 안에서 처리돼요. 운영 주은컴퍼니, 문의 contact@tteokdogu.com', '']
    for k, gname in GROUPS:
        L.append(f'## {gname}')
        L += [f'- [{n}]({SITE}/{s_}/): {d}' for s_, n, d, sh, g in TOOLS if g == k]
        L.append('')
    L += ['## 가이드'] + [f'- [{g[1]}]({SITE}/guide/{g[0]}/): {g[2]}' for g in GUIDES] + ['']
    L += ['## 사이트 안내'] + [f'- [{n}]({SITE}/{s_}/)' for s_, n in DOCS]
    open(os.path.join(OUT, 'llms.txt'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
