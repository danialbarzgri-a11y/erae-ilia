#!/usr/bin/env python3
"""Rebuild the self-contained SVG assets and the file://-safe inline JS bundle."""
import json
from pathlib import Path
from html import escape
ROOT = Path(__file__).resolve().parents[1]
D = {}
INK='var(--ink, #22352f)'; MUTED='var(--muted, #56665f)'; GOLD='var(--gold, #a07832)'; TEAL='var(--teal, #287c72)'; SAND='var(--sand, #dfd2b8)'; SURFACE='var(--panel, #f5f0e5)'
def text(x,y,s,size=24,color=INK,weight=400):
    lines=s.split('|')
    return f'<text x="{x}" y="{y}" text-anchor="middle" direction="rtl" fill="{color}" font-size="{size}" font-weight="{weight}">'+''.join(f'<tspan x="{x}" dy="{0 if i==0 else size*1.65}">{escape(line)}</tspan>' for i,line in enumerate(lines))+'</text>'
def rect(x,y,w,h,fill=SURFACE,stroke='none',r=18):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>'
def line(x,y,x2,y2,color=GOLD,width=2,dash=''):
    return f'<path d="M{x} {y} L{x2} {y2}" fill="none" stroke="{color}" stroke-width="{width}" stroke-dasharray="{dash}"/>'
def arrow(x,y,x2,y2):
    return line(x,y,x2,y2,TEAL,3)+f'<path d="M{x2+9} {y2-6} l-9 6 9 6" fill="none" stroke="{TEAL}" stroke-width="3"/>'
def shell(x,y,scale=1,color=GOLD):
    return f'<g transform="translate({x} {y}) scale({scale})" fill="none" stroke="{color}" stroke-width="3"><path d="M0 35 C-80 25 -76 -50 0 -55 C76 -50 80 25 0 35Z"/>'+''.join(f'<path d="M0 35 Q{dx/2} -4 {dx} {dy}"/>' for dx,dy in [(-55,-18),(-38,-42),(-18,-53),(0,-55),(18,-53),(38,-42),(55,-18)])+'</g>'
def svg(name,title,body,w=1000,h=510,desc='نمودار شماتیک آموزشی؛ اندازه‌ها و زمان‌ها مقیاس واقعی ندارند.'):
    D[name]=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-labelledby="{name}-title {name}-desc" font-family="Vazirmatn, Tahoma, sans-serif"><title id="{name}-title">{title}</title><desc id="{name}-desc">{desc}</desc>{body}</svg>'
# A cross-section, not a photograph or a geological timescale.
b='<path d="M0 255 L130 95 285 249 380 170 530 270 1000 270 V465 H0Z" fill="'+SAND+'"/>'
b+='<path d="M430 240 Q660 210 1000 230 V300 H490Z" fill="var(--water, #90bbb0)"/>'
for y in [320,365,410,455]: b+=line(0,y,1000,y,'var(--strata, #b09b77)',4)
b+=shell(700,355,.58)+shell(840,420,.42)+arrow(240,160,425,230)
b+=text(170,70,'فرسایش خشکی',26)+text(720,175,'دریا و رسوبات',26)+text(310,498,'لایه‌های رسوبی؛ بخشی از شواهد گذشته',24)
svg('landscape','زمین و لایه‌های رسوبی',b)
b=rect(65,90,300,300)+shell(215,230,1.15)+text(215,350,'فسیل',30,GOLD,700)
b+=arrow(635,240,405,240)+rect(660,90,280,300)+text(800,175,'شواهد گذشته',30,TEAL,700)+text(800,240,'فسیل‌ها|لایه‌های رسوبی',27)+text(500,455,'تفسیر و بازسازی تاریخچهٔ زمین',31,INK,700)
svg('evidence','فسیل و لایه‌های رسوبی، شواهد تاریخچهٔ زمین',b)
labels=[('فرسایش','جدا شدن ذرات|از سطح خشکی'),('انتقال','رسیدن ذرات|به دریا'),('رسوب‌گذاری','ته‌نشین شدن|ذرات در لایه‌ها'),('دفن بقایا','پوشیده شدن بقایا|در میان رسوبات'),('سنگ فسیل‌دار','سنگ شدن رسوبات|با گذشت زمان')]
b=''
for i,(a,c) in enumerate(labels):
 x=970-i*215
 b+=rect(x-95,35,190,165)+text(x,82,str(i+1).translate(str.maketrans('12345','۱۲۳۴۵')),27,TEAL,700)
 if i==0: b+=f'<path d="M{x-60} 174 l60 -70 65 70" fill="none" stroke="{GOLD}" stroke-width="4"/>'
 elif i==1: b+=line(x+45,130,x-45,170,TEAL,4)+line(x+45,110,x-30,145,TEAL,4)
 else:
  for yy in [135,155,175]: b+=line(x-62,yy,x+62,yy,GOLD,4)
  if i>=3:b+=shell(x,153,.35)
 b+=text(x,245,a,26,INK,700)+text(x,285,c,18,MUTED)
 if i<4:b+=arrow(x-100,120,x-115,120)
svg('formation','فرسایش، انتقال، رسوب‌گذاری، دفن بقایا و تشکیل سنگ رسوبی فسیل‌دار',b,1100,340)
b=rect(40,70,440,270)+rect(520,70,440,270)+shell(740,190,.9)+text(740,300,'قسمت‌های سخت',30,GOLD,700)
b+='<circle cx="260" cy="180" r="65" fill="none" stroke="'+TEAL+'" stroke-width="4"/><path d="M230 180 l20 20 45 -45" fill="none" stroke="'+TEAL+'" stroke-width="5"/>'
b+=text(260,300,'دور ماندن از تجزیهٔ فوری',28,TEAL,700)+text(500,410,'اکسیژن هوا · آب · گرما',25,MUTED)+text(500,460,'باکتری‌ها · موجودات زندهٔ دیگر',25,MUTED)
svg('conditions','دو عامل مهم حفظ شدن بقایا',b)
b=rect(500,40,455,420,'var(--water, #90bbb0)')+text(728,105,'محیط‌های دریایی',32,INK,700)
for yy in [160,185,210]: b+=f'<path d="M540 {yy} q35 -22 70 0 t70 0 t70 0 t70 0 t70 0" stroke="{TEAL}" fill="none" stroke-width="3"/>'
b+=shell(730,340,1.1)+text(728,425,'اقیانوس‌ها و دریاها',25)
b+=rect(40,40,420,420)+text(250,105,'محیط‌های غیردریایی',30,GOLD,700)+text(250,175,'یخچال طبیعی · خاکستر آتشفشانی|صمغ گیاهان · مواد نفتی|دریاچه · مرداب · باتلاق|معدن نمک',24)
svg('environments','محیط‌های دریایی و غیردریایی تشکیل فسیل',b)
b=''
for i,lab in enumerate(['مرگ جاندار','تجزیهٔ بخش نرم','ماندن بخش سخت','پوشیده شدن با رسوب']):
 x=870-i*245;b+=rect(x-110,35,220,145)+shell(x,105,.6)+text(x,225,lab,24)
 if i==3:
  for yy in [70,100,130,160]:b+=line(x-95,yy,x+95,yy,GOLD,2)
 if i<3:b+=arrow(x-115,108,x-130,108)
svg('hardparts','مراحل باقی ماندن قسمت‌های سخت',b,1000,265)
b=rect(55,25,410,190,'var(--water, #90bbb0)')+rect(535,25,410,190,SAND)+text(260,70,'یخچال طبیعی',27,TEAL,700)+text(740,70,'صمغ گیاهان',27,GOLD,700)
# Schematic mammoth in an ice block; an insect enclosed by a resin boundary.
b+=f'<path d="M190 82 L310 82 335 168 180 168Z" fill="{SURFACE}" opacity=".55"/><g fill="{INK}" transform="translate(255 127)"><ellipse rx="39" ry="24"/><circle cx="38" cy="-7" r="19"/><path d="M-31 13v27h11V13M13 13v27h11V13M48 -8q25 6 13 40h-9q10-28-9-24Z"/><path d="M46 12q22 10 20-12" fill="none" stroke="{GOLD}" stroke-width="3"/></g>'
b+=f'<ellipse cx="740" cy="126" rx="64" ry="46" fill="none" stroke="{GOLD}" stroke-width="3"/><g stroke="{INK}" fill="{INK}" transform="translate(740 128)"><ellipse rx="10" ry="19"/><circle cy="-23" r="7"/>'+''.join(f'<path d="M-7 {yy}l-22 -11M7 {yy}l22 -11" fill="none" stroke-width="2"/>' for yy in [-9,1,12])+'</g>'
b+=text(260,202,'ماموت · نمای شماتیک',20)+text(740,202,'حشره · نمای شماتیک',20)+text(500,264,'دور از عوامل تجزیه ← امکان حفظ قسمت‌های نرم',25,INK,700)
svg('preservation','حفظ کامل بدن در صمغ و یخ',b,1000,295)
b=rect(45,30,910,160)+shell(820,110,.7,GOLD)+shell(185,110,.7,TEAL)+arrow(710,100,290,100)
for x,y in [(650,70),(595,140),(510,65),(450,145),(365,65)]:b+=f'<circle cx="{x}" cy="{y}" r="7" fill="{TEAL}"/>'
b+=text(820,225,'مواد اولیه',24,GOLD)+text(500,225,'نفوذ آب زیرزمینی',24)+text(185,225,'مواد معدنی جانشین',24,TEAL)+text(500,282,'شکل ظاهری حفظ می‌شود؛ ترکیب شیمیایی تغییر می‌کند',25,INK,700)
svg('replacement','نفوذ آب و جانشینی تدریجی مواد معدنی',b,1000,315)
b=''
# Right-to-left parallel sequences distinguish an outside impression from inside filling.
for row,(label,subtitle) in enumerate([('قالب خارجی','ثبت نقش سطح بیرونی'),('قالب داخلی','ثبت نقش سطح درونی')]):
 y=15+row*180
 b+=rect(5,y,1090,160)+text(970,y+58,label,28,TEAL if row else GOLD,700)+text(970,y+100,subtitle,18,MUTED)
 for x in [730,460,170]:
  b+=rect(x-100,y+22,200,88,SAND)
  if row==0:
   # The intact shell is followed by a dashed impression of its OUTSIDE ribs.
   if x==730:b+=shell(x,y+67,.50)
   else:b+='<g stroke-dasharray="3 3">'+shell(x,y+67,.50)+'</g>'
   lab={730:'تماس سطح بیرونی',460:'ثبت نقش در رسوب',170:'قالب خارجی'}[x]
  else:
   # Start hollow, fill the INSIDE, then show the hardened interior alone.
   if x!=170:b+=shell(x,y+67,.5)
   if x!=730:b+=f'<path d="M{x-25} {y+66} q25 -28 50 0 q-25 25 -50 0Z" fill="{TEAL}"/>'
   lab={730:'صدف توخالی',460:'نفوذ و سخت شدن رسوب',170:'قالب داخلی'}[x]
  b+=text(x,y+144,lab,19)
 b+=arrow(615,y+65,575,y+65)+arrow(345,y+65,285,y+65)
svg('molds','دو مسیر تشکیل قالب خارجی و داخلی',b,1100,370,'ردیف بالا: ثبت نقش سطح خارجی صدف در رسوب. ردیف پایین: ورود رسوب نرم به داخل صدف، ثبت سطح داخلی و سخت شدن آن. شکل شماتیک است.')
b=''
# Connected concept map with one hub and five branches.
for x,y in [(870,60),(870,250),(230,60),(230,250),(550,375)]: b+=line(550,205,x,y+30,TEAL,2)
b+=rect(420,155,260,100,'var(--water, #90bbb0)')+text(550,218,'فسیل',38,INK,700)
nodes=[(715,5,370,130,'چیستی و اهمیت','بقایای بدن و آثار فعالیت|بازسازی تاریخچهٔ زمین'),(715,215,370,155,'شرایط حفظ','قسمت‌های سخت؛ دور ماندن از تجزیه|اکسیژن، آب، گرما، باکتری‌ها و دیگر جانداران'),(15,5,370,130,'مسیر تشکیل','فرسایش ← انتقال ← رسوب‌گذاری|دفن بقایا ← سنگ رسوبی فسیل‌دار'),(15,215,370,155,'محیط‌ها','دریا؛ یخچال؛ خاکستر؛ صمغ؛ نفت|دریاچه؛ مرداب؛ باتلاق؛ معدن نمک'),(300,385,500,125,'شیوه‌های حفظ','قسمت سخت · بدن کامل · جایگزینی معدنی|آثار فعالیت · قالب داخلی و خارجی')]
for x,y,w,h,title,body in nodes:b+=rect(x,y,w,h)+text(x+w/2,y+39,title,25,GOLD,700)+text(x+w/2,y+77,body,17,MUTED)
svg('concept','نقشهٔ مفهومی کامل فصل با مرکزیت فسیل',b,1100,525)
folder=ROOT/'assets/images/diagrams';folder.mkdir(parents=True,exist_ok=True)
for name,body in D.items():(folder/f'{name}.svg').write_text(body,encoding='utf-8')
(ROOT/'js/diagrams.js').write_text("'use strict';\n// Generated by tools/build_diagrams.py. No runtime network or file reads.\nwindow.DIAGRAMS = "+json.dumps(D,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print(f'Built {len(D)} original diagrams.')
