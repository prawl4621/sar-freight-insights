"""Cross-check snapshot against CSV using SQLite, independent of prepare.py."""
import sqlite3, csv, sys, json
db=sqlite3.connect(':memory:')
with open(sys.argv[1],encoding='utf-8-sig') as f:
    rows=csv.reader(f)
    db.execute('create table raw('+','.join(next(rows))+')')
    db.executemany('insert into raw values('+','.join(['?']*16)+')',rows)
db.executescript("""
create view priced as select *,
 case currency when 'USD' then 8300 when 'AED' then 2260 when 'INR' then 100 end as factor
 from raw;
create view unique_jobs as select distinct * from priced;
create view active as select * from unique_jobs where status!='Cancelled';
""")
data=json.loads(open('data.js').read().split('=',1)[1].strip().rstrip(';'))
for name,expected in zip(['priced','unique_jobs','active'],data['bridge'].values()):
    actual=db.execute(f'select count(*),sum(round(revenue*factor)),sum(round(revenue*factor)-round(cost*factor)) from {name}').fetchone()
    print(name,actual)
    assert list(actual)==expected
def day(k):
    return f"julianday(substr({k},7)||'-'||substr({k},4,2)||'-'||substr({k},1,2))"
inv=day('invoice_date')
checks=db.execute(f"""select count(distinct job_no),sum(cost*1.0>revenue*1.0),
 sum(case when payment_date='' and julianday('2026-12-15')-{inv}>60 then 1 else 0 end),
 sum(status='Delivered' and invoice_date=''),count(nullif(payment_date,'')),sum({day('payment_date')}-{inv}) from active""").fetchone()
print(checks)
a=data['jobs']
assert checks==(len(a),*[sum(k in x['tags'] for x in a) for k in ['Negative GP','Over 60 days','Missing invoice']],sum(x['days']!=None for x in a),sum(x['days'] or 0 for x in a))
assert all('customer' not in x for x in a)
