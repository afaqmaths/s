/* V116: confidential, read-only coursework summary for the three sixth-grade sections. */
(function(){
'use strict';
const CLASSES=['السادس / ٤','السادس / ٥','السادس / ٦'];
const TITLES=['سادس رابع','سادس خامس','سادس سادس'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v===null||v===undefined?'—':ofNumber(v);
const normalize=v=>String(v||'').normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/عبد\s+/g,'عبد').replace(/\s+/g,' ').trim();
function nameParts(name){
 const words=String(name||'').trim().split(/\s+/).filter(Boolean);
 if(!words.length)return {given:[],family:'—'};
 // Retain lineage meaning in the source; do not print "بن" between abbreviated names.
 const substantive=words.filter(w=>!['بن','ابن','بنت'].includes(normalize(w)));
 if(!substantive.length)return {given:[],family:words.join(' ')};
 let family=substantive.pop();
 if(substantive.length>1&&['ال','الـ','آل','ال','بيت','بني','بنو','بو','أبو'].some(w=>normalize(w)===normalize(substantive.at(-1))))family=substantive.pop()+' '+family;
 const given=[];
 for(let i=0;i<substantive.length;i++){
  const w=substantive[i];
  if(normalize(w)==='عبد'&&substantive[i+1])given.push(w+' '+substantive[++i]);else given.push(w);
 }
 return {given,family};
}
function uniqueNames(rows){
 const all=rows.map(r=>{const original=String(r.full_name||r.display_name||'—').trim();const p=nameParts(original);return {key:r.key,original,p,n:Math.min(2,p.given.length)}});
 const label=x=>[...x.p.given.slice(0,x.n),x.p.family].filter(Boolean).join(' ');
 // Add the third name only when two short names coincide; extend further only if needed.
 for(let round=0;round<20;round++){
  const groups=new Map();
  for(const item of all){const k=normalize(label(item));if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item)}
  let changed=false;
  for(const group of groups.values())if(group.length>1)for(const item of group)if(item.n<item.p.given.length){item.n++;changed=true}
  if(!changed)break;
 }
 return new Map(all.map(x=>[x.key,label(x)||x.original]));
}
function prepare(reports,term){
 if(!Array.isArray(reports)||reports.length!==CLASSES.length)throw Error('لم تصل كشوف الشعب الثلاث كاملة.');
 const classes=CLASSES.map((cls,i)=>{
  const r=reports.find(x=>x.class_name===cls);
  if(!r||Number(r.term)!==term||!Array.isArray(r.students))throw Error('تعذّر مطابقة الشعبة والفصل: '+cls);
  const rows=r.students.map(s=>{
   const key=cls+':'+String(s.serial_no);
   const m={};
   for(const [k,,max] of OF_FIELDS.slice(0,9)){const n=s.marks?.[k];if(n!==null&&n!==undefined&&n!==''&&Number.isInteger(Number(n))&&Number(n)>=0&&Number(n)<=max)m[k]=Number(n)}
   const c=ofCourse(m),stage=ofStage(m);
   return {key,serial:s.serial_no,full_name:s.full_name,display_name:s.display_name,score:c.seen?c.sum:null,complete:c.complete,level:stage.level,percent:stage.percent};
  });
  if(new Set(rows.map(r=>r.key)).size!==rows.length)throw Error('توجد أرقام تسلسلية مكررة في '+cls);
  return {title:TITLES[i],class_name:cls,rows};
 });
 const names=uniqueNames(classes.flatMap(c=>c.rows));
 return classes.map(c=>({...c,rows:c.rows.map(r=>({...r,short_name:names.get(r.key)}))}));
}
function sortRows(rows,sort){
 return [...rows].sort((a,b)=>{
  if(sort==='desc'){if(a.score==null&&b.score!=null)return 1;if(b.score==null&&a.score!=null)return -1;if(a.score!=null&&b.score!=null&&b.score!==a.score)return b.score-a.score}
  return Number(a.serial)-Number(b.serial)||String(a.key).localeCompare(String(b.key));
 });
}
const band=k=>OF_STAGE_COLORS[k]||OF_STAGE_COLORS.none;
// V120: a compact, independently captioned three-column sheet, with print-height reserve.
const compactRowHeight=count=>Math.min(4.85,150/Math.max(1,count));
const compactFont=height=>Math.min(10.75,Math.max(5,(height-.35)*72/25.4/1.13));
const pageCss=paper=>'@page{size:'+(paper==='a3'?'A3':'A4')+' landscape;margin:7mm}';
const NOTES='— غير مرصود ؛ * مجموع جزئي . المستوى للمكتمل من ٦٠ ، وللجزئي بحسب نسبة البنود المرصودة فقط . التشخيص والنهائي ونقاط A خارج المجموع .';
const LEGEND_TEXT={a:'٩٠٪ فأعلى',b:'٨٠–أقل من ٩٠٪',c:'٦٥–أقل من ٨٠٪',d:'٥٠–أقل من ٦٥٪',e:'أقل من ٥٠٪'};
const PALETTE=['a','b','c','d','e'];
function sectionsMarkup(groups,opts){
 const paper=['a4','a4-single'].includes(opts.paper)?opts.paper:'a3',single=paper==='a4-single',showLevel=opts.level!==false,showColors=opts.colors!==false;
 const sorted=groups.map(g=>({...g,rows:sortRows(g.rows,opts.sort)}));
 const max=Math.max(0,...sorted.map(g=>g.rows.length));
 // Keep names comfortably legible. A3 normally fits the three complete classes on one sheet.
 const cap=paper==='a3'?36:26,pages=single?1:Math.max(1,Math.ceil(max/cap)),chunk=Math.max(1,Math.ceil(max/pages));
 const h=compactRowHeight(max),compactStyle=single?' style="--of119-row:'+h.toFixed(3)+'mm;--of119-name:'+compactFont(h).toFixed(2)+'pt"':'';
 const legend=PALETTE.map(k=>'<span class="of116-legend-band'+(showColors?' of116-band-'+k:'')+'">'+esc(band(k)[0])+' '+esc(LEGEND_TEXT[k])+'</span>').join('');
 const compactFooter=i=>i===0?'<footer class="of120-column-footer of120-notes"><strong>ملاحظات الكشف</strong><p>'+esc(NOTES)+'</p></footer>':i===1?'<footer class="of120-column-footer of120-author"><span>إعداد :</span><strong>الأستاذ سعيد البريكي</strong><small>كشف مدرسي خاص • صفحة ١ / ١</small></footer>':'<footer class="of120-column-footer of120-key"><strong>مقياس ألوان المستويات</strong><div class="of116-legend of120-key-grid">'+legend+'</div></footer>';
 const rowMarkup=r=>'<tr class="'+(showColors?'of116-band-'+(OF_STAGE_COLORS[r.level]?r.level:'none'):'')+'"><td class="of116-serial">'+num(r.serial)+'</td><th scope="row" class="of116-name">'+(single?'<span class="of119-name-text">'+esc(r.short_name)+'</span>':esc(r.short_name))+'</th><td class="of116-mark">'+num(r.score)+(r.score!=null&&!r.complete?'*':'')+'</td>'+(showLevel?'<td class="of116-level">'+esc(band(r.level)[0])+'</td>':'')+'</tr>';
 return Array.from({length:pages},(_,page)=>{
  const from=page*chunk,to=from+chunk;
  return '<section class="of116-sheet '+paper+'"'+compactStyle+'><header class="of116-heading"><div><b>وزارة التعليم — مدرسة الحسين بن علي للتعليم الأساسي</b><h1>كشف نتائج الأعمال الفصلية – الرياضيات (من ٦٠)</h1><span class="of116-support">يأتي إعلان النتائج بدعم من أكاديمية آفاق التعليمية الشاملة</span></div><div class="of116-meta"><b>العام الدراسي ٢٠٢٦ / ٢٠٢٧ م</b><span>الفصل الدراسي '+esc(ofTerm(opts.term))+'</span><span>'+ (opts.sort==='desc'?'الترتيب حسب الدرجة داخل كل شعبة':'الترتيب حسب الرقم التسلسلي')+'</span></div></header>'+
   '<div class="of116-three">'+sorted.map((g,i)=>'<section class="of116-group"><h2>'+esc(g.title)+' <small>'+num(g.rows.length)+' طالبًا</small></h2><table><colgroup><col class="no"><col class="name"><col class="mark">'+(showLevel?'<col class="level">':'')+'</colgroup><thead><tr><th>م</th><th>اسم الطالب</th><th>من ٦٠</th>'+(showLevel?'<th>المستوى</th>':'')+'</tr></thead><tbody>'+
   g.rows.slice(from,to).map(rowMarkup).join('')+(g.rows.slice(from,to).length?'':'<tr><td colspan="'+(showLevel?4:3)+'">—</td></tr>')+'</tbody></table>'+(single?compactFooter(i):'')+'</section>').join('')+'</div>'+
   (single?'':'<footer class="of116-footer"><div class="of116-legend">'+legend+'</div><p>'+esc(NOTES)+'</p><div><span class="of120-full-author">إعداد : الأستاذ سعيد بن جمعة بن عبدالله البريكي</span><span>كشف مدرسي خاص • صفحة '+num(page+1)+' / '+num(pages)+'</span></div></footer>')+'</section>';
 }).join('');
}
function docMarkup(groups,opts){
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>كشف نتائج الرياضيات من ٦٠ – الشعب الثلاث</title><style id="of116-page">'+pageCss(opts.paper)+'</style><style>'+
 '*{box-sizing:border-box}html{direction:rtl}body{margin:0;font-family:Tahoma,Arial,"Noto Sans Arabic",sans-serif;color:#203b4e;background:#e7edf2}button,select,input{font:inherit}'+
 '.of116-controls{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;padding:12px;background:#173d56;color:white;box-shadow:0 2px 9px #10263a44;font-size:14px}.of116-controls label{display:flex;align-items:center;gap:6px}.of116-controls select,.of116-controls button{border:1px solid #abc3d3;border-radius:7px;padding:8px 10px;background:#fff;color:#173d56;font-weight:700}.of116-controls button{cursor:pointer}.of116-controls button.primary{background:#e1bf68;color:#183a50;border-color:#e1bf68}.of116-hint{color:#526b7b;text-align:center;font-size:13px;padding:8px;margin:0}'+
 '.of116-scroll{overflow-x:auto;padding:10px 14px 24px}.of116-sheet{background:white;width:406mm;min-height:283mm;margin:0 auto 14px;padding:0;border:1px solid #afbec6;box-shadow:0 5px 18px #163a5222;display:flex;flex-direction:column;direction:rtl}.of116-sheet.a4{width:283mm;min-height:196mm}'+
 '.of116-heading{display:flex;justify-content:space-between;align-items:center;gap:3mm;border-bottom:1.4pt solid #b28a42;padding:2mm 2mm 2.2mm;margin-bottom:2mm}.of116-heading>div:first-child{flex:1}.of116-heading b{font-size:10.5pt}.of116-support{display:block;font-size:10pt;font-weight:bold;color:#164b75;margin-top:0.7mm;line-height:1.25}.of116-heading h1{font-size:19pt;color:#164b75;margin:1mm 0 0;line-height:1.2}.of116-meta{display:grid;gap:.7mm;text-align:left;font-size:10pt}.of116-meta b{font-size:10pt}'+
 '.of116-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:3mm;direction:rtl;padding:0 1mm}.of116-group{min-width:0}.of116-group h2{display:flex;justify-content:space-between;align-items:center;background:#dcecf6;color:#173d56;font-size:13pt;margin:0;padding:1.3mm 2mm;border:1px solid #376988;border-radius:2mm 2mm 0 0;line-height:1.2}.of116-group h2 small{font-size:9pt;font-weight:400}'+
 '.of116-group table{table-layout:fixed;border-collapse:collapse;width:100%;border:1px solid #7896aa;font-size:11pt;text-align:center}.of116-group col.no{width:9%}.of116-group col.mark{width:16%}.of116-group col.level{width:14%}.of116-group col.name{width:auto}.of116-group th,.of116-group td{border:0.65pt solid #8fa7b5;padding:.55mm .9mm;vertical-align:middle;line-height:1.18;height:6.35mm;color:#193c52}.of116-group thead{background:#e0edf5;display:table-header-group}.of116-group thead th{font-size:10pt;white-space:nowrap;height:6.7mm}.of116-group tbody tr{break-inside:avoid}.of116-group .of116-name{font-size:13pt;text-align:right;font-weight:800;white-space:normal;overflow-wrap:normal}.of116-mark{font-size:13pt;font-weight:800;white-space:nowrap}.of116-level{font-size:12pt;font-weight:800}.of116-serial{font-size:10pt}.of116-group tr,.of116-group td,.of116-group th,.of116-legend-band{-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
 Object.entries(OF_STAGE_COLORS).map(([k,v])=>'.of116-band-'+k+' td,.of116-band-'+k+' th,.of116-legend-band.of116-band-'+k+'{background:'+v[2]+'}').join('')+
 '.of116-footer{padding:2mm 2mm 1mm;margin-top:auto;border-top:1px solid #b1c0cb;font-size:9pt;line-height:1.45}.of116-footer p{margin:1mm 0}.of116-footer>div:last-child{display:flex;justify-content:space-between;gap:4mm}.of116-legend{display:flex;align-items:center;gap:2mm;flex-wrap:wrap}.of116-legend-band{border:1px solid #a8bac5;border-radius:1mm;padding:.5mm 1.7mm;white-space:nowrap}'+
 '.a4 .of116-heading h1{font-size:15pt}.a4 .of116-heading b,.a4 .of116-meta{font-size:9pt}.a4 .of116-three{gap:2mm}.a4 .of116-group h2{font-size:11pt}.a4 .of116-group thead th{font-size:8pt}.a4 .of116-group th,.a4 .of116-group td{height:5.6mm;padding:.45mm .6mm}.a4 .of116-group .of116-name{font-size:11.5pt}.a4 .of116-mark{font-size:11.5pt}.a4 .of116-level{font-size:10pt}.a4 .of116-serial{font-size:9pt}.a4 .of116-footer{font-size:8pt}'+
 '.of116-sheet.a4-single{width:283mm;min-height:0;padding:0}.a4-single .of116-heading{gap:2mm;padding:.4mm 1mm .6mm;margin-bottom:.8mm;border-bottom-width:.7pt;line-height:1.12}.a4-single .of116-heading h1{font-size:13.5pt;margin:.25mm 0;line-height:1.1}.a4-single .of116-heading b,.a4-single .of116-meta{font-size:8pt}.a4-single .of116-support{font-size:8.2pt;margin:.2mm 0 0;line-height:1.12}.a4-single .of116-meta{gap:.3mm}.a4-single .of116-three{gap:1.5mm;padding:0 .4mm}.a4-single .of116-group h2{font-size:10.5pt;line-height:1.1;padding:.6mm .9mm;border-radius:1mm 1mm 0 0}.a4-single .of116-group h2 small{font-size:7.7pt;white-space:nowrap}.a4-single .of116-group table{font-size:var(--of119-name);border-width:.45pt}.a4-single .of116-group col.no{width:7%}.a4-single .of116-group col.mark{width:12%}.a4-single .of116-group col.level{width:11%}.a4-single .of116-group th,.a4-single .of116-group td{height:var(--of119-row);padding:0 .40mm;border-width:.45pt;line-height:1.1;white-space:nowrap;vertical-align:middle}.a4-single .of116-group thead th{font-size:8pt;height:4.25mm;padding:.1mm .25mm}.a4-single .of116-group .of116-name{font-size:var(--of119-name);font-weight:800;line-height:1.1;white-space:nowrap;overflow-wrap:normal}.a4-single .of119-name-text{display:inline-block;white-space:nowrap;line-height:1.1;font-weight:800}.a4-single .of116-mark,.a4-single .of116-level,.a4-single .of116-serial{font-size:var(--of119-name);line-height:1.1}.a4-single .of116-footer{margin-top:1.1mm;padding:.6mm 1mm .4mm;font-size:7.65pt;line-height:1.15}.a4-single .of116-footer p{margin:.35mm 0}.a4-single .of116-legend{gap:.8mm}.a4-single .of116-legend-band{border-width:.4pt;padding:.13mm .85mm;border-radius:.5mm}.a4-single .of116-footer>div:last-child{gap:1mm;white-space:nowrap}'+
 '.of120-full-author{font-weight:800;font-size:11pt}.a4-single .of120-column-footer{border-top:.5pt solid #a8bac5;margin-top:1.1mm;padding:.8mm .55mm 0;font-size:8pt;line-height:1.2;min-width:0;break-inside:avoid}.a4-single .of120-column-footer>strong{display:block;color:#164b75;font-size:8.6pt;margin:0 0 .4mm}.a4-single .of120-notes p{margin:0;font-size:7.7pt;line-height:1.3}.a4-single .of120-author{text-align:center;display:flex;flex-direction:column;align-items:center;gap:.5mm;color:#173d56}.a4-single .of120-author>strong{font-size:12pt;font-weight:900;line-height:1.15;margin:0;color:#164b75}.a4-single .of120-author small{font-size:7pt}.a4-single .of120-key-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.65mm}.a4-single .of120-key-grid .of116-legend-band{font-size:7.2pt;text-align:center;line-height:1.2;padding:.25mm .2mm}.of116-controls [hidden]{display:none!important}.of116-controls .of120-direct{background:#eff9e8;border-color:#a5d6a1;color:#195b31}'+
 '@media print{html,body{background:#fff;margin:0;min-height:0!important;height:auto!important;overflow:visible!important}.of116-controls,.of116-hint{display:none!important}.of116-scroll{overflow:visible;padding:0}.of116-sheet,.of116-sheet.a4,.of116-sheet.a4-single{width:auto;min-height:0;border:0;box-shadow:none;margin:0;break-after:page;page-break-after:always}.of116-sheet:last-child{break-after:auto;page-break-after:auto}.of116-footer{margin-top:2mm}.of116-sheet.a4-single{display:block!important;width:100%;max-width:283mm;break-inside:avoid;page-break-inside:avoid;break-after:auto;page-break-after:auto;overflow:visible}.a4-single .of116-three{align-items:start}.of116-group h2,.of116-group thead{-webkit-print-color-adjust:exact;print-color-adjust:exact}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'+
 '</style></head><body><nav class="of116-controls" aria-label="خيارات الكشف">'+
 '<label>الترتيب<select id="of116Sort"><option value="serial"'+(opts.sort==='serial'?' selected':'')+'>الرقم التسلسلي</option><option value="desc"'+(opts.sort==='desc'?' selected':'')+'>الأعلى درجة إلى الأقل</option></select></label>'+
 '<label>حجم الورق<select id="of116Paper"><option value="a3"'+(opts.paper==='a3'?' selected':'')+'>A3 أفقي — ورقة واحدة غالبًا</option><option value="a4"'+(opts.paper==='a4'?' selected':'')+'>A4 أفقي — صفحات واضحة</option><option value="a4-single"'+(opts.paper==='a4-single'?' selected':'')+'>A4 أفقي — الشعب الثلاث في صفحة واحدة</option></select></label>'+
 '<label><input type="checkbox" id="of116Level"'+(opts.level?' checked':'')+'> إظهار رمز المستوى</label>'+
 '<label><input type="checkbox" id="of116Colors"'+(opts.colors?' checked':'')+'> ألوان المستويات</label>'+
 '<button type="button" id="of116Print" class="primary">'+(opts.paper==='a4-single'?'طباعة الورقة':'طباعة / حفظ PDF')+'</button><button type="button" id="of120Direct" class="of120-direct"'+(opts.paper==='a4-single'?'':' hidden')+'>حفظ PDF مباشر — صفحة واحدة</button><button type="button" id="of116Close">إغلاق</button></nav>'+
 '<p class="of116-hint">لطباعة الكشف أو إرساله : اختر «طباعة / حفظ PDF» ثم اختر حفظ كملف PDF من نافذة الطباعة . اختر «A4 أفقي — الشعب الثلاث في صفحة واحدة» ثم «حفظ PDF مباشر — صفحة واحدة» للحصول على ملف A4 من صفحة واحدة دون إعدادات المتصفح . للطباعة المعتادة استخدم زر الطباعة واختر A4 أفقيًا مع إيقاف رؤوس وتذييلات المتصفح .</p><main class="of116-scroll" id="of116Sheets">'+sectionsMarkup(groups,opts)+'</main></body></html>';
}
// Fit long abbreviated names horizontally without truncating or wrapping them.
// Measure after rendering because Arabic glyph widths differ between installed fonts.
function fitCompact(doc){
 const sheet=doc.querySelector('.of116-sheet.a4-single');if(!sheet)return;
 const mm=96/25.4,max=Math.max(1,...Array.from(sheet.querySelectorAll('.of116-group tbody'),x=>x.rows.length));
 let h=compactRowHeight(max);
 const names=()=>{for(const cell of sheet.querySelectorAll('.of116-name')){
  const span=cell.querySelector('.of119-name-text');if(!span)continue;
  span.style.fontSize='';span.style.transform='';span.style.transformOrigin='right center';
  const cs=doc.defaultView.getComputedStyle(cell),available=cell.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-1;
  const width=span.getBoundingClientRect().width,base=parseFloat(doc.defaultView.getComputedStyle(span).fontSize);
  if(available>0&&width>available&&base>0){span.style.fontSize=Math.max(1,base*(available/width)*.98)+'px';}
 }};
 for(let i=0;i<4;i++){
  sheet.style.setProperty('--of119-row',h.toFixed(3)+'mm');
  sheet.style.setProperty('--of119-name',compactFont(h).toFixed(2)+'pt');
  names();
  // Keep an additional allowance for typical printer margins and browser print headers.
  const excess=sheet.getBoundingClientRect().height/mm-184;
  if(excess<=0)break;
  h=Math.max(.8,h-(excess+1)/max);
 }
}

// V120: local, high-resolution one-page PDF, independent of browser print settings.
// It uses the same sorted rows, scores, abbreviations, and color palette as the HTML.
function drawSingleCanvas(canvas,groups,opts){
 const dpi=350,pw=297,ph=210,margin=7,gap=1.7;
 canvas.width=Math.round(pw*dpi/25.4);canvas.height=Math.round(ph*dpi/25.4);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('تعذّر إنشاء صفحة PDF .');
 ctx.scale(canvas.width/pw,canvas.height/ph);ctx.direction='rtl';ctx.textBaseline='middle';
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,pw,ph);
 const dark='#193c52',blue='#164b75',line='#8fa7b5',head='#e0edf5',gold='#b28a42';
 const font=(size,bold)=>{ctx.font=(bold?'bold ':'')+size+'px Tahoma, "DejaVu Sans", Arial, "Noto Sans Arabic", sans-serif';};
 function txt(value,x,y,size,maxWidth,align='right',bold=false,color=dark){
  const v=String(value??'');font(size,bold);let w=ctx.measureText(v).width;
  if(maxWidth>0&&w>maxWidth){size=Math.max(.85,size*maxWidth/w*.985);font(size,bold);}
  ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(v,x,y);
 }
 function rect(x,y,w,h,fill,stroke=line,lw=.16){
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.strokeRect(x,y,w,h);}
 }
 function rule(x1,y,x2,color=line){ctx.strokeStyle=color;ctx.lineWidth=.22;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();}
 function wrap(value,max,size,bold=false){
  font(size,bold);const result=[];let row='';
  for(const word of String(value).split(/\s+/)){const candidate=row?row+' '+word:word;if(row&&ctx.measureText(candidate).width>max){result.push(row);row=word;}else row=candidate;}
  if(row)result.push(row);return result;
 }
 const sorted=groups.map(g=>({...g,rows:sortRows(g.rows,opts.sort)}));
 const showLevel=opts.level!==false,showColors=opts.colors!==false;
 const cw=(pw-margin*2-gap*2)/3,right=pw-margin;
 // Shared header; the right portion is for school, title and academy support.
 txt('وزارة التعليم — مدرسة الحسين بن علي للتعليم الأساسي',right,9.4,3.05,193,'right',true);
 txt('كشف نتائج الأعمال الفصلية – الرياضيات (من ٦٠)',right,14.1,4.65,193,'right',true,blue);
 txt('يأتي إعلان النتائج بدعم من أكاديمية آفاق التعليمية الشاملة',right,18.0,3.0,193,'right',true,blue);
 txt('العام الدراسي ٢٠٢٦ / ٢٠٢٧ م',margin,9.8,3.0,77,'left',true);
 txt('الفصل الدراسي '+ofTerm(opts.term),margin,13.5,2.9,77,'left');
 txt(opts.sort==='desc'?'الترتيب حسب الدرجة داخل كل شعبة':'الترتيب حسب الرقم التسلسلي',margin,17.1,2.7,77,'left');
 rule(margin,20,right,gold);
 const tableTop=21.1,titleH=5.05,headerH=4.4,rowTop=tableTop+titleH+headerH,footBudgets=[14.5,13,13.5];
 const rowH=Math.min(4.65,...sorted.map((g,i)=>(ph-margin-rowTop-footBudgets[i])/Math.max(1,g.rows.length)));
 if(!Number.isFinite(rowH)||rowH<=0)throw Error('عدد الصفوف أكبر من المساحة المتاحة .');
 const nameSize=Math.min(3.75,rowH*.80),numSize=Math.min(3.45,rowH*.77);
 for(const [i,g] of sorted.entries()){
  const x=right-(i+1)*cw-i*gap,rx=x+cw;
  rect(x,tableTop,cw,titleH,'#dcecf6','#376988',.21);
  txt(g.title,rx-1.0,tableTop+titleH/2,3.7,cw*.63,'right',true,blue);
  txt(num(g.rows.length)+' طالبًا',x+1,tableTop+titleH/2,2.8,cw*.33,'left');
  const widths=showLevel?[cw*.07,cw*.70,cw*.12,cw*.11]:[cw*.07,cw*.79,cw*.14];
  function cells(y,h,values,fill,isHeader=false){
   let at=rx;
   for(const [j,w] of widths.entries()){
    at-=w;rect(at,y,w,h,fill);
    const name=j===1,align=name&&!isHeader?'right':'center';
    txt(values[j],align==='right'?at+w-.65:at+w/2,y+h/2,isHeader?2.9:name?nameSize:numSize,w-1.15,align,true);
   }
  }
  cells(tableTop+titleH,headerH,showLevel?['م','اسم الطالب','من ٦٠','المستوى']:['م','اسم الطالب','من ٦٠'],head,true);
  for(const [j,row] of g.rows.entries()){
   const values=[num(row.serial),row.short_name,num(row.score)+(row.score!=null&&!row.complete?'*':'')];
   if(showLevel)values.push(band(row.level)[0]);
   cells(rowTop+j*rowH,rowH,values,showColors?band(row.level)[2]:'#ffffff');
  }
  const y=rowTop+g.rows.length*rowH+1.0;
  rule(x,y,rx);
  if(i===0){
   txt('ملاحظات الكشف',rx-.55,y+2.2,3.1,cw-1.1,'right',true,blue);
   const lines=wrap(NOTES,cw-1.2,2.65);
   for(let j=0;j<lines.length;j++)txt(lines[j],rx-.55,y+5.25+j*3.05,2.65,cw-1.1);
  }else if(i===1){
   txt('إعداد :',x+cw/2,y+2.2,2.9,cw-1.2,'center');
   txt('الأستاذ سعيد البريكي',x+cw/2,y+6.65,4.4,cw-1.2,'center',true,blue);
   txt('كشف مدرسي خاص • صفحة ١ / ١',x+cw/2,y+10.25,2.5,cw-1.2,'center');
  }else{
   txt('مقياس ألوان المستويات',rx-.55,y+2.15,3.05,cw-1.1,'right',true,blue);
   const badgeW=(cw-1.1-1.2)/3,badgeH=3.65;
   PALETTE.forEach((k,j)=>{
    const col=j%3,rr=Math.floor(j/3),bx=rx-.55-(col+1)*badgeW-col*.6,by=y+4.15+rr*(badgeH+.55);
    rect(bx,by,badgeW,badgeH,showColors?band(k)[2]:'#ffffff',line,.15);
    txt(band(k)[0]+' '+LEGEND_TEXT[k],bx+badgeW/2,by+badgeH/2,2.5,badgeW-1,'center',true);
   });
  }
 }
 return canvas;
}
// Embed the full-resolution JPEG on exactly one A4 landscape PDF page. No student data leaves the browser.
function singlePdfBytes(jpeg,width,height){
 const mediaW=(297/25.4*72).toFixed(4),mediaH=(210/25.4*72).toFixed(4),enc=new TextEncoder();
 const chunks=[],offsets=[0];let total=0;
 const add=v=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);total+=b.length;};
 const begin=n=>{offsets[n]=total;add(n+' 0 obj\n');},end=()=>add('\nendobj\n');
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 begin(1);add('<< /Type /Catalog /Pages 2 0 R >>');end();
 begin(2);add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');end();
 begin(3);add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+mediaW+' '+mediaH+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');end();
 begin(4);add('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream');end();
 const program='q\n'+mediaW+' 0 0 '+mediaH+' 0 0 cm\n/Im0 Do\nQ\n';
 begin(5);add('<< /Length '+enc.encode(program).length+' >>\nstream\n'+program+'endstream');end();
 const xref=total;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const output=new Uint8Array(total);let at=0;for(const part of chunks){output.set(part,at);at+=part.length;}return output;
}
function downloadSinglePdf(doc,groups,opts){
 const canvas=drawSingleCanvas(doc.createElement('canvas'),groups,opts);
 const raw=atob(canvas.toDataURL('image/jpeg',.985).split(',')[1]),jpeg=Uint8Array.from(raw,c=>c.charCodeAt(0));
 const pdf=singlePdfBytes(jpeg,canvas.width,canvas.height),blob=new Blob([pdf],{type:'application/pdf'}),url=URL.createObjectURL(blob);
 const a=doc.createElement('a');a.href=url;a.download='كشف_الأعمال_الفصلية_٦٠_الشعب_الثلاث_الفصل_'+ofTerm(opts.term)+'_A4.pdf';
 doc.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

async function open(term,sort){
 if(!ofRead()||!auth.token||state.page!=='dashboard'||!['official_register','class_results'].includes(auth.section))return;
 if(ofState.savingAll||ofState.loading||ofChangedStudents().length){alert('احفظ جميع التعديلات في سجل الرصد قبل إعداد الكشف.');return}
 const token=auth.token,selectedTerm=Number(term)===2?2:1;
 const pop=window.open('','_blank');if(!pop){alert('اسمح بفتح نافذة المعاينة للطباعة أو حفظ PDF.');return}
 try{
  pop.opener=null;pop.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>إعداد كشف الأعمال الفصلية</title><body style="font:18px Tahoma;text-align:center;margin:50px">جارٍ جلب الشعب الثلاث من سجل الرصد الفعلي …</body></html>');
  const result=await ofCall('all_reports',{term:selectedTerm});
  if(pop.closed)return;
  if(token!==auth.token||!ofRead()){pop.close();return}
  const groups=prepare(result.reports,selectedTerm);
  const opts={term:selectedTerm,sort:sort==='desc'?'desc':'serial',paper:'a4-single',level:true,colors:true};
  pop.document.open();pop.document.write(docMarkup(groups,opts));pop.document.close();
  const d=pop.document;
  const fit=()=>{if(!pop.closed&&token===auth.token&&ofRead())fitCompact(d)};
  function refresh(){
   opts.sort=d.getElementById('of116Sort').value==='desc'?'desc':'serial';
   opts.paper=['a4','a4-single'].includes(d.getElementById('of116Paper').value)?d.getElementById('of116Paper').value:'a3';
   opts.level=d.getElementById('of116Level').checked;opts.colors=d.getElementById('of116Colors').checked;
   d.getElementById('of116-page').textContent=pageCss(opts.paper);
   d.getElementById('of116Sheets').innerHTML=sectionsMarkup(groups,opts);
   d.getElementById('of120Direct').hidden=opts.paper!=='a4-single';
   d.getElementById('of116Print').textContent=opts.paper==='a4-single'?'طباعة الورقة':'طباعة / حفظ PDF';
   fit();d.fonts?.ready.then(fit);
  }
  for(const id of ['of116Sort','of116Paper','of116Level','of116Colors'])d.getElementById(id).addEventListener('change',refresh);
  d.getElementById('of116Print').addEventListener('click',()=>{if(token!==auth.token||!ofRead()){pop.close();return}fit();pop.focus();pop.print()});
  d.getElementById('of120Direct').addEventListener('click',()=>{
   if(token!==auth.token||!ofRead()){pop.close();return}
   if(opts.paper!=='a4-single')return;
   try{downloadSinglePdf(d,groups,opts)}catch(err){pop.alert('تعذّر حفظ PDF مباشرة : '+ofError(err))}
  });
  d.getElementById('of116Close').addEventListener('click',()=>pop.close());
  pop.addEventListener('beforeprint',fit);
  fit();d.fonts?.ready.then(fit);
  pop.focus();
 }catch(err){if(!pop.closed)pop.close();alert('تعذّر إعداد كشف الأعمال الفصلية: '+ofError(err))}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-of116-open]');if(!b)return;
 ev.preventDefault();
 const isRegister=b.dataset.of116Open==='register';
 void open(isRegister?ofState.term:b.dataset.term,isRegister?ofSortMode:b.dataset.sort);
});
})();