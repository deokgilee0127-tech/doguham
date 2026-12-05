"""English landing pages for the Google Sheets templates sold on Gumroad.
Run: python3 _src/sheets/gen.py <out_dir>   (Monday, after the Gumroad products are published: out_dir = sheets)
Images are copied from _src/gumroad/<code>/.
"""
import sys, os, shutil, json, html
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT=os.path.join(ROOT, sys.argv[1] if len(sys.argv)>1 else 'sheets')
G='https://deokgi.gumroad.com/l/'
P=[
 dict(slug='debt-payoff',code='dp',name='Debt Payoff Planner 2027',price=8,kw='debt snowball spreadsheet',
  lead='List your debts, add an extra payment, and see the exact month you will be debt-free. Snowball or avalanche, one dropdown.',
  feats=['Up to 10 debts: credit cards, car loan, student loans, medical bills','Snowball (smallest balance first) or avalanche (highest rate first)','Debt-free date, months to go, total interest and monthly budget','Payoff order with the month each debt is paid off','Month-by-month plan for 30 years; paid-off payments roll into the next debt','Charts: total debt over time and interest by debt'],
  lite='Lite plans 3 debts over 10 years.',shots=['shot_debts.png','shot_plan.png','shot_charts.png'],
  faq=[('What is the debt snowball method?','You pay the minimum on every debt and put every extra dollar on the smallest balance. When it is gone, its payment rolls into the next smallest. Quick wins keep you going.'),('Snowball or avalanche, which saves more?','Avalanche (highest interest rate first) usually costs less interest. Snowball usually feels faster. The planner shows both: switch the dropdown and compare the debt-free date and total interest.')]),
 dict(slug='reseller-tracker',code='rs',name='Reseller Tracker 2027',price=9,kw='reseller inventory spreadsheet',
  lead='Inventory and real profit for flippers. Fees, shipping and expenses counted for you, for eBay, Poshmark, Mercari, Depop, Etsy and more.',
  feats=['600-item inventory with cost, status, platform, sold price and shipping','Platform fee calculated from your own settings (percent + fixed fee)','Profit, ROI and days to sell for every item','Expenses tab for supplies, mileage and subscriptions','Dashboard: revenue, net profit, sell-through, inventory value','Monthly, platform and category reports with a profit chart'],
  lite='Lite tracks 50 items with fees and profit.',shots=['shot_dashboard.png','shot_inventory.png'],
  faq=[('Are the platform fees up to date?','Fees change often, so the Settings tab holds example fees you can edit. Enter the fees on your own account and every row updates.'),('Does it work for in-person sales?','Yes. Pick "In person" (no fee) or add your own platform in Settings.')]),
 dict(slug='reading-tracker',code='rt',name='Reading Tracker 2027',price=6,kw='reading tracker google sheets',
  lead='Log every book you read in 2027, set a yearly goal, and let the dashboard count books, pages and genres for you.',
  feats=['Library for 300 books with genre, format, pages, dates, rating and notes','Stars, days to finish and pages per day filled in automatically','Dashboard: goal progress, pages read, average rating','Books and pages by month with a chart, genre pie chart','2027 Reading Challenge with 24 prompts','Rename genres and change the year in Settings'],
  lite='Lite logs 40 books with ratings and pages per day.',shots=['shot_dashboard.png','shot_library.png'],
  faq=[('Can I keep a to-read list?','Yes. Add books with the status "To read" and no dates. The dashboard counts them separately.'),('Does it count audiobooks?','Yes. Pick Print, Ebook or Audiobook for each book and see the split on the dashboard.')]),
 dict(slug='habit-tracker',code='ht',name='Habit Tracker 2027',price=7,kw='habit tracker google sheets',
  lead='Track up to 15 daily habits for all of 2027. Type an x, watch your streaks and your year heat map grow.',
  feats=['12 monthly tabs with weekends shaded','Up to 15 habits, each with its own monthly goal','Done, percent, best streak and current streak for every habit','Optional mood tracker (1 to 5)','Year dashboard: habit by month heat map and chart'],
  lite='Lite covers January to March.',shots=['shot_month.png','shot_year.png'],
  faq=[('What counts as done?','Type any letter (x is easiest) in the box. The box turns color and the streaks update.'),('Can I change habits mid-year?','Yes. Rename a habit on the Habits tab. Past marks stay where they are.')]),
 dict(slug='money-planner',code='mp',name='Money Planner 2027',price=12,kw='budget planner google sheets',
  lead='A yearly budget, debt payoff, savings goals and net worth in one Google Sheets and Excel workbook.',
  feats=['Setup tab: monthly budget with categories you can rename','Transactions log with automatic totals','Dashboard: income vs spending and this month by category, with charts','Debt Payoff tab with total debt over time','Savings Goals with progress','Net Worth over the year'],
  lite='Lite includes the dashboard, transactions and setup.',shots=['shot_dashboard.png','shot_goals.png','shot_debt.png'],
  faq=[('Which currency does it use?','Any. Type your amounts; the sheet does not convert currencies.')]),
 dict(slug='bookkeeping',code='bk',name='Small Business Bookkeeping 2027',price=15,kw='small business bookkeeping spreadsheet',
  lead='Income, expenses, unpaid invoices and how much to set aside for tax. Bookkeeping for freelancers and small shops without accounting software.',
  feats=['Dashboard: yearly totals, profit by month, category charts','Income log with invoice number; unpaid rows turn red','Expense log with receipt check and renameable categories','Quarterly summary for estimated tax','Mileage log with your own rate','Tax set-aside estimate with your own percentage'],
  lite='Lite includes the dashboard, income and expenses.',shots=['shot_dashboard.png','shot_charts.png'],
  faq=[('Is this tax advice?','No. The set-aside is a savings estimate using the percentage you choose. Ask a tax professional what to report.')]),
]
CSS=''':root{--bg:#fbfaf8;--fg:#1c1917;--mute:#57534e;--line:#e7e5e4;--acc:#c4401a;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#1c1917;--fg:#f5f5f4;--mute:#a8a29e;--line:#44403c;--acc:#ff6b3d;--card:#292524}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 "IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:880px;margin:0 auto;padding:36px 16px 64px}a{color:var(--acc)}
h1{font-size:34px;line-height:1.2;margin:6px 0 12px}h2{font-size:21px;margin:36px 0 8px}
.kicker{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}.lead{font-size:18px;color:var(--mute)}
img{max-width:100%;height:auto;border-radius:10px;border:1px solid var(--line);display:block}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.btn{display:inline-block;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:600;border:1px solid var(--acc)}
.btn.p{background:var(--acc);color:#fff}.btn.s{color:var(--acc)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;margin-top:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;text-decoration:none;color:inherit}.card b{display:block;margin-top:10px;font-size:17px}.card span{color:var(--mute);font-size:14px}
ul{padding-left:20px}.shots{display:grid;gap:14px;margin-top:12px}details{border-bottom:1px solid var(--line);padding:10px 0}summary{cursor:pointer;font-weight:600}
footer{margin-top:48px;padding-top:16px;border-top:1px solid var(--line);font-size:14px;color:var(--mute)}'''
def page(title,desc,canon,body,ld=None):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)}</title><meta name="description" content="{html.escape(desc)}"><link rel="canonical" href="https://tteokdogu.com/{canon}"><meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><style>{CSS}</style>{'<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>' if ld else ''}</head><body><main>
{body}
<footer>Made by Jueun Company. Plain formulas, no scripts, works in Google Sheets and Excel. <a href="/sheets/">All templates</a> · <a href="/privacy/">Privacy</a></footer>
</main></body></html>
'''
os.makedirs(os.path.join(OUT,'img'),exist_ok=True)
for p in P:
    src=os.path.join(ROOT,'_src','gumroad',p['code'])
    for f in ['cover.jpg']+p['shots']:
        shutil.copy(os.path.join(src,f),os.path.join(OUT,'img',f"{p['slug']}-{f}"))
cards=''.join(f'<a class="card" href="/sheets/{p["slug"]}/"><img src="/sheets/img/{p["slug"]}-cover.jpg" alt="{p["name"]}" loading="lazy" width="1280" height="720"><b>{p["name"]}</b><span>{html.escape(p["lead"].split(". ")[0])}. Free Lite version.</span></a>' for p in P)
open(os.path.join(OUT,'index.html'),'w').write(page('Google Sheets Templates 2027: Budget, Debt, Habit, Reading, Reseller','Ready-made 2027 spreadsheet templates for Google Sheets and Excel. Each one has a free Lite version. Plain formulas, no scripts.','sheets/',
 f'<div class="kicker">Google Sheets + Excel</div><h1>Spreadsheet templates for 2027</h1><p class="lead">Fill in the yellow cells, the formulas do the rest. Every template has a free Lite version so you can try it first.</p><div class="grid">{cards}</div>'))
for p in P:
    d=os.path.join(OUT,p['slug']); os.makedirs(d,exist_ok=True)
    title=f"{p['name']}: {p['kw'].capitalize()} for Google Sheets & Excel"
    desc=p['lead']+' Free Lite version.'
    shots=''.join(f'<img src="/sheets/img/{p["slug"]}-{s}" alt="{p["name"]} screenshot" loading="lazy">' for s in p['shots'])
    faq=p['faq']+[('Does it work in Google Sheets and Excel?','Yes. After you get it, open the copy link to make your own Google Sheets copy, or download the .xlsx for Excel. It uses plain formulas only: no scripts, no add-ons, no permission pop-ups.'),('Is there a free version?',f"Yes. {p['lite']} You can upgrade to the full version any time.")]
    fq=''.join(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q,a in faq)
    ld=[{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}]
    body=f'''<div class="kicker"><a href="/sheets/">Templates</a> / Google Sheets + Excel</div><h1>{p['name']}</h1><p class="lead">{html.escape(p['lead'])}</p>
<div class="btns"><a class="btn p" href="{G}{p['slug']}-lite">Get the free Lite</a><a class="btn s" href="{G}{p['slug']}">Full version, ${p['price']}</a></div>
<img src="/sheets/img/{p['slug']}-cover.jpg" alt="{p['name']}" width="1280" height="720">
<h2>What is inside</h2><ul>{''.join(f'<li>{html.escape(f)}</li>' for f in p['feats'])}</ul>
<p>{html.escape(p['lite'])} The full version is a one-time ${p['price']} purchase.</p>
<h2>Screenshots</h2><div class="shots">{shots}</div>
<h2>Questions</h2>{fq}
<div class="btns"><a class="btn p" href="{G}{p['slug']}-lite">Get the free Lite</a><a class="btn s" href="{G}{p['slug']}">Full version, ${p['price']}</a></div>'''
    open(os.path.join(d,'index.html'),'w').write(page(title,desc,f"sheets/{p['slug']}/",body,ld))
print('ok',OUT)
