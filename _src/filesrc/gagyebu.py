# 찰떡도구 무료 가계부 엑셀 (한국어). python3 gagyebu.py out.xlsx
import sys, datetime, random
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import BarChart, PieChart, Reference
from openpyxl.formatting.rule import FormulaRule, DataBarRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter as CL
OUT=sys.argv[1]; YEAR=2027; N=2000
INK='22201E'; ACC='C4401A'; MUTE='77706B'; LINE='E6DED8'; IN_BG='FFF8E6'
F='맑은 고딕'
def font(sz=10,b=False,c=INK): return Font(name=F,size=sz,bold=b,color=c)
fill=lambda c: PatternFill('solid',fgColor=c)
box=Border(bottom=Side(style='thin',color=LINE))
W='#,##0;[Red]-#,##0'
wb=Workbook()
def sheet(n,w,tab=ACC):
    ws=wb.create_sheet(n); ws.sheet_view.showGridLines=False; ws.sheet_properties.tabColor=tab
    for i,x in enumerate(w,1): ws.column_dimensions[CL(i)].width=x
    return ws
def title(ws,t,s):
    ws['B2']=t; ws['B2'].font=font(18,True); ws['B3']=s; ws['B3'].font=font(10,c=MUTE); ws.row_dimensions[2].height=28
def header(ws,r,c,ls):
    for j,l in enumerate(ls):
        x=ws.cell(r,c+j,l); x.font=font(10,True,'FFFFFF'); x.fill=fill(ACC); x.alignment=Alignment(horizontal='center',vertical='center')
    ws.row_dimensions[r].height=22
def inp(c,fmt=None):
    c.fill=fill(IN_BG); c.border=box; c.font=font(10)
    if fmt: c.number_format=fmt
def out(c,fmt=None,b=False):
    c.border=box; c.font=font(10,b)
    if fmt: c.number_format=fmt
st=wb.active; st.title='사용법'; st.sheet_view.showGridLines=False; st.sheet_properties.tabColor=INK
st.column_dimensions['A'].width=3; st.column_dimensions['B'].width=16; st.column_dimensions['C'].width=80
title(st,f'{YEAR} 가계부','찰떡도구(tteokdogu.com)에서 무료로 받은 가계부예요. 엑셀과 구글 시트에서 열려요.')
for k,(a,b) in enumerate([('1. 설정','연도, 수입·지출 분류, 분류별 한 달 예산을 적어요. 노란 칸만 고치면 돼요.'),('2. 내역','쓴 돈과 들어온 돈을 한 줄씩 적어요. 날짜, 내용, 분류, 금액만 넣으면 수입인지 지출인지는 자동으로 나와요.'),('3. 월별 요약','달마다 분류별로 얼마 썼는지, 예산과 비교해 남은 돈이 얼마인지 보여 줘요.'),('4. 연간','1년 수입, 지출, 저축률과 달별 그래프를 보여 줘요.'),('팁','예시 내역은 지우고 시작하세요(행 선택 후 Delete). 내역은 2,000줄까지 계산돼요.')]):
    r=5+k; st.cell(r,2,a).font=font(10,True); c=st.cell(r,3,b); c.font=font(10); c.alignment=Alignment(wrap_text=True,vertical='top'); st.row_dimensions[r].height=30
su=sheet('설정',[3,18,16,4,18,16])
title(su,'설정','노란 칸을 고쳐요. 분류 이름은 내역의 선택 목록이 돼요.')
su['B5']='연도'; su['B5'].font=font(10); su['C5']=YEAR; inp(su['C5'],'0')
header(su,7,2,['수입 분류','']); header(su,7,5,['지출 분류','한 달 예산'])
su.merge_cells('B7:C7')
inc=['월급','부수입','용돈','이자·배당','기타 수입']
exp=[('식비',600000),('외식·배달',250000),('카페·간식',80000),('생활용품',100000),('교통',120000),('통신',80000),('주거·관리비',300000),('보험',150000),('의료',50000),('교육',100000),('경조사',100000),('쇼핑·의류',150000),('문화·여가',100000),('구독',30000),('기타 지출',100000)]
for i in range(8): c=su.cell(8+i,2,inc[i] if i<len(inc) else None); inp(c)
for i in range(20):
    a,b=(exp[i] if i<len(exp) else (None,None)); inp(su.cell(8+i,5,a)); inp(su.cell(8+i,6,b),W)
su['E29']='예산 합계'; su['E29'].font=font(10,True); su['F29']='=SUM(F8:F27)'; out(su['F29'],W,True)
YR='설정!$C$5'
ns=sheet('내역',[3,12,26,14,8,14,12,20])
title(ns,'내역','한 줄에 하나씩. 날짜는 2027-01-05처럼 넣어요.')
header(ns,5,2,['날짜','내용','분류','구분','금액','결제수단','메모'])
dv=DataValidation(type='list',formula1='=설정!$J$8:$J$35',allow_blank=True); ns.add_data_validation(dv); dv.add(f'D6:D{5+N}')
dvp=DataValidation(type='list',formula1='"카드,현금,계좌이체,간편결제"',allow_blank=True); ns.add_data_validation(dvp); dvp.add(f'G6:G{5+N}')
# combined category list on 설정 (hidden helper col J)
for i in range(8): su.cell(8+i,10,f'=IF(B{8+i}="","",B{8+i})')
for i in range(20): su.cell(16+i,10,f'=IF(E{8+i}="","",E{8+i})')
su.column_dimensions['J'].hidden=True
for r in range(6,6+N):
    inp(ns.cell(r,2),'yyyy-mm-dd'); inp(ns.cell(r,3)); inp(ns.cell(r,4)); inp(ns.cell(r,6),W); inp(ns.cell(r,7)); inp(ns.cell(r,8))
    c=ns.cell(r,5,f'=IF(D{r}="","",IF(COUNTIF(설정!$B$8:$B$15,D{r})>0,"수입","지출"))'); c.font=font(10,c=MUTE); c.alignment=Alignment(horizontal='center'); c.border=box
ns.freeze_panes='B6'
ns.conditional_formatting.add(f'B6:H{5+N}',FormulaRule(formula=['$E6="수입"'],font=Font(color='1F7A4C')))
ND=f'내역!$B$6:$B${5+N}'; NC=f'내역!$D$6:$D${5+N}'; NA=f'내역!$F$6:$F${5+N}'; NT=f'내역!$E$6:$E${5+N}'
# 월별 요약
ms=sheet('월별 요약',[3,16,14,14,14,4,16]+[11]*12+[13])
title(ms,'월별 요약','B5 칸에서 달을 고르면 그 달의 예산 대비 지출을 보여 줘요.')
ms['B5']='달 선택'; ms['B5'].font=font(10,True); ms['C5']=1; inp(ms['C5'],'0"월"')
dvm=DataValidation(type='whole',operator='between',formula1='1',formula2='12'); ms.add_data_validation(dvm); dvm.add('C5')
lo=f'DATE({YR},$C$5,1)'; hi=f'EDATE(DATE({YR},$C$5,1),1)'
ms['B7']='이달 수입'; ms['C7']=f'=SUMIFS({NA},{NT},"수입",{ND},">="&{lo},{ND},"<"&{hi})'
ms['B8']='이달 지출'; ms['C8']=f'=SUMIFS({NA},{NT},"지출",{ND},">="&{lo},{ND},"<"&{hi})'
ms['B9']='남은 돈'; ms['C9']='=C7-C8'
for a in ('B7','B8','B9'): ms[a].font=font(10,True)
for a in ('C7','C8','C9'): ms[a].number_format=W; ms[a].font=font(12,True,ACC)
header(ms,11,2,['지출 분류','예산','쓴 돈','남은 예산'])
for i in range(20):
    r=12+i; c=ms.cell(r,2,f'=IF(설정!E{8+i}="","",설정!E{8+i})'); c.font=font(10)
    out(ms.cell(r,3,f'=IF(B{r}="","",N(설정!F{8+i}))'),W)
    out(ms.cell(r,4,f'=IF(B{r}="","",SUMIFS({NA},{NC},B{r},{ND},">="&{lo},{ND},"<"&{hi}))'),W)
    out(ms.cell(r,5,f'=IF(B{r}="","",C{r}-D{r})'),W,True)
ms.conditional_formatting.add('E12:E31',FormulaRule(formula=['AND(E12<>"",E12<0)'],font=Font(color='C0392B',bold=True),fill=fill('FBE3DD')))
ms.conditional_formatting.add('D12:D31',DataBarRule(start_type='num',start_value=0,end_type='max',color='F0A889'))
# 12-month grid
header(ms,11,7,['분류']+[f'{m}월' for m in range(1,13)]+['합계'])
for i in range(20):
    r=12+i; ms.cell(r,7,f'=B{r}').font=font(10)
    for m in range(1,13):
        lo2=f'DATE({YR},{m},1)'; hi2=f'DATE({YR},{m+1},1)' if m<12 else f'DATE({YR}+1,1,1)'
        out(ms.cell(r,7+m,f'=IF($G{r}="","",SUMIFS({NA},{NC},$G{r},{ND},">="&{lo2},{ND},"<"&{hi2}))'),W)
    out(ms.cell(r,20,f'=IF($G{r}="","",SUM(H{r}:S{r}))'),W,True)
# 연간
yr=sheet('연간',[3,10,14,14,14,10],INK)
title(yr,'연간 요약','1년 동안 들어오고 나간 돈이에요.')
header(yr,5,2,['달','수입','지출','남은 돈','저축률'])
for m in range(1,13):
    r=5+m; lo2=f'DATE({YR},{m},1)'; hi2=f'DATE({YR},{m+1},1)' if m<12 else f'DATE({YR}+1,1,1)'
    yr.cell(r,2,f'{m}월').font=font(10)
    out(yr.cell(r,3,f'=SUMIFS({NA},{NT},"수입",{ND},">="&{lo2},{ND},"<"&{hi2})'),W)
    out(yr.cell(r,4,f'=SUMIFS({NA},{NT},"지출",{ND},">="&{lo2},{ND},"<"&{hi2})'),W)
    out(yr.cell(r,5,f'=C{r}-D{r}'),W,True)
    out(yr.cell(r,6,f'=IF(C{r}=0,"",E{r}/C{r})'),'0%')
yr.cell(18,2,'합계').font=font(10,True)
for c in (3,4,5): out(yr.cell(18,c,f'=SUM({CL(c)}6:{CL(c)}17)'),W,True)
out(yr.cell(18,6,'=IF(C18=0,"",E18/C18)'),'0%',True)
ch=BarChart(); ch.title='달별 수입과 지출'; ch.height=8; ch.width=18
ch.add_data(Reference(yr,min_col=3,max_col=4,min_row=5,max_row=17),titles_from_data=True); ch.set_categories(Reference(yr,min_col=2,min_row=6,max_row=17))
ch.series[0].graphicalProperties.solidFill='2E8B57'; ch.series[1].graphicalProperties.solidFill=ACC
yr.add_chart(ch,'H5')
pc=PieChart(); pc.title='1년 지출 분류'; pc.height=8; pc.width=12
pc.add_data(Reference(ms,min_col=20,min_row=12,max_row=31)); pc.set_categories(Reference(ms,min_col=7,min_row=12,max_row=31))
yr.add_chart(pc,'H23')
# 예시 내역
random.seed(5); r=6
for m in (1,2):
    rows=[(datetime.date(YEAR,m,25),'월급','월급',3200000,'계좌이체')]
    for k in range(18):
        cat,b=random.choice(exp[:14]); amt=random.choice([4500,8900,12000,15800,23000,35000,48000,62000,9800,5500])
        rows.append((datetime.date(YEAR,m,random.randint(1,28)),{'식비':'마트 장보기','외식·배달':'배달 주문','카페·간식':'커피','교통':'교통카드 충전','통신':'휴대폰 요금','주거·관리비':'관리비','구독':'OTT 구독'}.get(cat,cat),cat,amt*(8 if cat=='주거·관리비' else 1),random.choice(['카드','카드','간편결제','현금'])))
    for d,a,c,v,p in sorted(rows):
        ns.cell(r,2,d); ns.cell(r,3,a); ns.cell(r,4,c); ns.cell(r,6,v); ns.cell(r,7,p); r+=1
wb._sheets=[wb[n] for n in ['사용법','내역','월별 요약','연간','설정']]
wb.save(OUT); print('saved',OUT)
