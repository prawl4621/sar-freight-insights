"""Build a deterministic public snapshot. No customer or route fields exported."""
import sys, csv, json
from datetime import datetime, date
from decimal import Decimal, ROUND_HALF_UP
from collections import defaultdict

rates = dict(INR='1', USD='83', AED='22.60')
cutoff = date(2026,12,15)
seen, jobs, issues = {}, [], defaultdict(list)
bridge = {k:[0,0,0] for k in ['Source at common FX','Unique jobs','Active jobs']}
def parse(s):
    return datetime.strptime(s,'%d/%m/%Y').date() if s else None

with open(sys.argv[1],encoding='utf-8-sig') as file:
    for line,x in enumerate(csv.DictReader(file),2):
        j = x['job_no']
        def flag(label, detail):
            issues[label].append(f'{j} · row {line} · {detail}')
        fx = Decimal(rates[x['currency']])
        r,c = [int((Decimal(x[k])*fx*100).quantize(Decimal(1),ROUND_HALF_UP)) for k in ('revenue','cost')]
        def account(stage):
            v=bridge[stage]
            v[0]+=1
            v[1]+=r
            v[2]+=r-c
        account('Source at common FX')
        if j in seen:
            if seen[j][0]!=x: raise ValueError('Conflicting '+j)
            flag('Exact duplicate',f'repeat of row {seen[j][1]}')
            continue
        seen[j]=(x,line)
        account('Unique jobs')
        status=x['status']
        inv,pay=map(parse,(x['invoice_date'],x['payment_date']))
        d,m,y=map(int,x['booking_date'].split('/'))
        if m not in (9,10,11) or (inv and date(y,m,d)>inv and d in (9,10,11) and date(y,d,m)<=inv):
            d,m=m,d
            flag('Reversed booking date',x['booking_date']+' → '+str(date(y,m,d)))
        elif m!=d and d in (9,10,11) and (not inv or date(y,d,m)<=inv):
            flag('Ambiguous booking date',x['booking_date']+' read day first')
        booked=date(y,m,d)
        z=x['zone']
        if x['branch']=='Pune' and z!='West':
            flag('Zone mismatch',z+' → West')
            z='West'
        s=' '.join(x['salesperson'].split()).title()
        s={'Priya N':'Priya Nair','Rahul S':'Rahul Sharma'}.get(s,s)
        if s!=x['salesperson']: flag('Owner variants',x['salesperson']+' → '+s)
        if fx!=1: flag('Foreign amounts',x['currency']+' '+x['revenue'])
        if status=='Cancelled':
            flag('Cancellation with value' if r or c else 'Zero cancellation',f'₹{r/100:g} billed')
            continue
        account('Active jobs')
        tags=[]
        def alert(label,detail):
            tags.append(label)
            flag(label,detail)
        if inv and inv<booked: alert('Early invoice',str(inv))
        days=(pay-inv).days if pay and inv else None
        if days is not None and days<0:
            alert('Early payment',f'{days} days')
            days=None
        age=(cutoff-inv).days if inv and not pay else None
        if age is not None and age>60: alert('Over 60 days',f'{age} days unpaid')
        if not inv and status=='Delivered': alert('Missing invoice','Delivered')
        if c>r: alert('Negative GP',f'₹{(r-c)/100:,.2f}')
        if max(r,c)>100000000: alert('Large amount',f'₹{max(r,c)/100:,.2f}')
        if min(r,c)>0 and max(r,c)>5*min(r,c): alert('Extreme ratio',f'₹{r/100:g} vs ₹{c/100:g}')
        jobs.append(dict(job=j,month=booked.strftime('%b'),branch=x['branch'],zone=z,owner=s,mode=x['mode'],
                         direction=x['direction'],r=r,g=r-c,days=days,age=age,tags=tags,status=status,
                         booking=str(booked),invoice=x['invoice_date'],payment=x['payment_date']))
print(bridge,{k:len(v) for k,v in issues.items()})
with open('data.js','w') as f:
    f.write('const snapshot='+json.dumps(dict(jobs=jobs,issues=issues,bridge=bridge),separators=(',',':'))+';\n')
