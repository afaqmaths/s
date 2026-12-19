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
function sectionsMarkup(groups,opts){
 const paper=opts.paper==='a4'?'a4':'a3',showLevel=opts.level!==false,showColors=opts.colors!==false;
 const sorted=groups.map(g=>({...g,rows:sortRows(g.rows,opts.sort)}));
 const max=Math.max(0,...sorted.map(g=>g.rows.length));
 // Keep names comfortably legible. A3 normally fits the three complete classes on one sheet.
 const cap=paper==='a3'?36:26,pages=Math.max(1,Math.ceil(max/cap)),chunk=Math.max(1,Math.ceil(max/pages));
 const palette=['a','b','c','d','e'];
 const legend=palette.map(k=>'<span class="of116-legend-band'+(showColors?' of116-band-'+k:'')+'">'+esc(band(k)[0])+' '+esc(({a:'٩٠٪ فأعلى',b:'٨٠–أقل من ٩٠٪',c:'٦٥–أقل من ٨٠٪',d:'٥٠–أقل من ٦٥٪',e:'أقل من ٥٠٪'})[k])+'</span>').join('');
 const rowMarkup=r=>'<tr class="'+(showColors?'of116-band-'+(OF_STAGE_COLORS[r.level]?r.level:'none'):'')+'"><td class="of116-serial">'+num(r.serial)+'</td><th scope="row" class="of116-name">'+esc(r.short_name)+'</th><td class="of116-mark">'+num(r.score)+(r.score!=null&&!r.complete?'*':'')+'</td>'+(showLevel?'<td class="of116-level">'+esc(band(r.level)[0])+'</td>':'')+'</tr>';
 return Array.from({length:pages},(_,page)=>{
  const from=page*chunk,to=from+chunk;
  return '<section class="of116-sheet '+paper+'"><header class="of116-heading"><div><b>وزارة التعليم — مدرسة الحسين بن علي للتعليم الأساسي</b><h1>كشف نتائج الأعمال الفصلية – الرياضيات (من ٦٠)</h1><span class="of116-support">يأتي إعلان النتائج بدعم من أكاديمية آفاق التعليمية</span></div><div class="of116-meta"><b>العام الدراسي ٢٠٢٦ / ٢٠٢٧ م</b><span>الفصل الدراسي '+esc(ofTerm(opts.term))+'</span><span>'+ (opts.sort==='desc'?'الترتيب حسب الدرجة داخل كل شعبة':'الترتيب حسب الرقم التسلسلي')+'</span></div></header>'+
   '<div class="of116-three">'+sorted.map(g=>'<section class="of116-group"><h2>'+esc(g.title)+' <small>'+num(g.rows.length)+' طالبًا</small></h2><table><colgroup><col class="no"><col class="name"><col class="mark">'+(showLevel?'<col class="level">':'')+'</colgroup><thead><tr><th>م</th><th>اسم الطالب</th><th>من ٦٠</th>'+(showLevel?'<th>المستوى</th>':'')+'</tr></thead><tbody>'+
   g.rows.slice(from,to).map(rowMarkup).join('')+(g.rows.slice(from,to).length?'':'<tr><td colspan="'+(showLevel?4:3)+'">—</td></tr>')+'</tbody></table></section>').join('')+'</div>'+
   '<footer class="of116-footer"><div class="of116-legend">'+legend+'</div><p>— غير مرصود ؛ * مجموع جزئي . المستوى للمكتمل من ٦٠ ، وللجزئي بحسب نسبة البنود المرصودة فقط . التشخيص والنهائي ونقاط A خارج المجموع .</p><div><span>إعداد : الأستاذ سعيد بن جمعة بن عبدالله البريكي</span><span>كشف مدرسي خاص • صفحة '+num(page+1)+' / '+num(pages)+'</span></div></footer></section>';
 }).join('');
}
function docMarkup(groups,opts){
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>كشف نتائج الرياضيات من ٦٠ – الشعب الثلاث</title><style id="of116-page">@page{size:'+(opts.paper==='a4'?'A4':'A3')+' landscape;margin:7mm}</style><style>'+
 '*{box-sizing:border-box}html{direction:rtl}body{margin:0;font-family:Tahoma,Arial,"Noto Sans Arabic",sans-serif;color:#203b4e;background:#e7edf2}button,select,input{font:inherit}'+
 '.of116-controls{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;padding:12px;background:#173d56;color:white;box-shadow:0 2px 9px #10263a44;font-size:14px}.of116-controls label{display:flex;align-items:center;gap:6px}.of116-controls select,.of116-controls button{border:1px solid #abc3d3;border-radius:7px;padding:8px 10px;background:#fff;color:#173d56;font-weight:700}.of116-controls button{cursor:pointer}.of116-controls button.primary{background:#e1bf68;color:#183a50;border-color:#e1bf68}.of116-hint{color:#526b7b;text-align:center;font-size:13px;padding:8px;margin:0}'+
 '.of116-scroll{overflow-x:auto;padding:10px 14px 24px}.of116-sheet{background:white;width:406mm;min-height:283mm;margin:0 auto 14px;padding:0;border:1px solid #afbec6;box-shadow:0 5px 18px #163a5222;display:flex;flex-direction:column;direction:rtl}.of116-sheet.a4{width:283mm;min-height:196mm}'+
 '.of116-heading{display:flex;justify-content:space-between;align-items:center;gap:3mm;border-bottom:1.4pt solid #b28a42;padding:2mm 2mm 2.2mm;margin-bottom:2mm}.of116-heading>div:first-child{flex:1}.of116-heading b{font-size:10.5pt}.of116-support{display:block;font-size:10pt;font-weight:bold;color:#164b75;margin-top:0.7mm;line-height:1.25}.of116-heading h1{font-size:19pt;color:#164b75;margin:1mm 0 0;line-height:1.2}.of116-meta{display:grid;gap:.7mm;text-align:left;font-size:10pt}.of116-meta b{font-size:10pt}'+
 '.of116-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:3mm;direction:rtl;padding:0 1mm}.of116-group{min-width:0}.of116-group h2{display:flex;justify-content:space-between;align-items:center;background:#dcecf6;color:#173d56;font-size:13pt;margin:0;padding:1.3mm 2mm;border:1px solid #376988;border-radius:2mm 2mm 0 0;line-height:1.2}.of116-group h2 small{font-size:9pt;font-weight:400}'+
 '.of116-group table{table-layout:fixed;border-collapse:collapse;width:100%;border:1px solid #7896aa;font-size:11pt;text-align:center}.of116-group col.no{width:9%}.of116-group col.mark{width:16%}.of116-group col.level{width:14%}.of116-group col.name{width:auto}.of116-group th,.of116-group td{border:0.65pt solid #8fa7b5;padding:.55mm .9mm;vertical-align:middle;line-height:1.18;height:6.35mm;color:#193c52}.of116-group thead{background:#e0edf5;display:table-header-group}.of116-group thead th{font-size:10pt;white-space:nowrap;height:6.7mm}.of116-group tbody tr{break-inside:avoid}.of116-group .of116-name{font-size:13pt;text-align:right;font-weight:800;white-space:normal;overflow-wrap:normal}.of116-mark{font-size:13pt;font-weight:800;white-space:nowrap}.of116-level{font-size:12pt;font-weight:800}.of116-serial{font-size:10pt}.of116-group tr,.of116-group td,.of116-group th,.of116-legend-band{-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
 Object.entries(OF_STAGE_COLORS).map(([k,v])=>'.of116-band-'+k+' td,.of116-band-'+k+' th,.of116-legend-band.of116-band-'+k+'{background:'+v[2]+'}').join('')+
 '.of116-footer{padding:2mm 2mm 1mm;margin-top:auto;border-top:1px solid #b1c0cb;font-size:9pt;line-height:1.45}.of116-footer p{margin:1mm 0}.of116-footer>div:last-child{display:flex;justify-content:space-between;gap:4mm}.of116-legend{display:flex;align-items:center;gap:2mm;flex-wrap:wrap}.of116-legend-band{border:1px solid #a8bac5;border-radius:1mm;padding:.5mm 1.7mm;white-space:nowrap}'+
 '.a4 .of116-heading h1{font-size:15pt}.a4 .of116-heading b,.a4 .of116-meta{font-size:9pt}.a4 .of116-three{gap:2mm}.a4 .of116-group h2{font-size:11pt}.a4 .of116-group thead th{font-size:8pt}.a4 .of116-group th,.a4 .of116-group td{height:5.6mm;padding:.45mm .6mm}.a4 .of116-group .of116-name{font-size:11.5pt}.a4 .of116-mark{font-size:11.5pt}.a4 .of116-level{font-size:10pt}.a4 .of116-serial{font-size:9pt}.a4 .of116-footer{font-size:8pt}'+
 '@media print{html,body{background:#fff;margin:0}.of116-controls,.of116-hint{display:none!important}.of116-scroll{overflow:visible;padding:0}.of116-sheet,.of116-sheet.a4{width:auto;min-height:0;border:0;box-shadow:none;margin:0;break-after:page;page-break-after:always}.of116-sheet:last-child{break-after:auto;page-break-after:auto}.of116-footer{margin-top:2mm}.of116-group h2,.of116-group thead{-webkit-print-color-adjust:exact;print-color-adjust:exact}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'+
 '</style></head><body><nav class="of116-controls" aria-label="خيارات الكشف">'+
 '<label>الترتيب<select id="of116Sort"><option value="serial"'+(opts.sort==='serial'?' selected':'')+'>الرقم التسلسلي</option><option value="desc"'+(opts.sort==='desc'?' selected':'')+'>الأعلى درجة إلى الأقل</option></select></label>'+
 '<label>حجم الورق<select id="of116Paper"><option value="a3"'+(opts.paper==='a3'?' selected':'')+'>A3 أفقي — ورقة واحدة غالبًا</option><option value="a4"'+(opts.paper==='a4'?' selected':'')+'>A4 أفقي — صفحات واضحة</option></select></label>'+
 '<label><input type="checkbox" id="of116Level"'+(opts.level?' checked':'')+'> إظهار رمز المستوى</label>'+
 '<label><input type="checkbox" id="of116Colors"'+(opts.colors?' checked':'')+'> ألوان المستويات</label>'+
 '<button type="button" id="of116Print" class="primary">طباعة / حفظ PDF</button><button type="button" id="of116Close">إغلاق</button></nav>'+
 '<p class="of116-hint">لطباعة الكشف أو إرساله : اختر «طباعة / حفظ PDF» ثم اختر حفظ كملف PDF من نافذة الطباعة . يُنصح بورق A3 أفقي لعرض الشعب الثلاث في ورقة واحدة وخط واضح .</p><main class="of116-scroll" id="of116Sheets">'+sectionsMarkup(groups,opts)+'</main></body></html>';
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
  const opts={term:selectedTerm,sort:sort==='desc'?'desc':'serial',paper:'a3',level:true,colors:true};
  pop.document.open();pop.document.write(docMarkup(groups,opts));pop.document.close();
  const d=pop.document;
  function refresh(){
   opts.sort=d.getElementById('of116Sort').value==='desc'?'desc':'serial';
   opts.paper=d.getElementById('of116Paper').value==='a4'?'a4':'a3';
   opts.level=d.getElementById('of116Level').checked;opts.colors=d.getElementById('of116Colors').checked;
   d.getElementById('of116-page').textContent='@page{size:'+(opts.paper==='a4'?'A4':'A3')+' landscape;margin:7mm}';
   d.getElementById('of116Sheets').innerHTML=sectionsMarkup(groups,opts);
  }
  for(const id of ['of116Sort','of116Paper','of116Level','of116Colors'])d.getElementById(id).addEventListener('change',refresh);
  d.getElementById('of116Print').addEventListener('click',()=>{if(token!==auth.token||!ofRead()){pop.close();return}pop.focus();pop.print()});
  d.getElementById('of116Close').addEventListener('click',()=>pop.close());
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