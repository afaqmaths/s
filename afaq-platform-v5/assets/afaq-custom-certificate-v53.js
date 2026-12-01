/* V5 independent, editable appreciation certificate. No database writes or student data storage. */
(function(){
'use strict';
if(typeof hubPrintCenter!=='function'||typeof hubPrintableList!=='function'||typeof canEdit!=='function')return;
const KEY='custom_appreciation';
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Muscat',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=k=>p.find(x=>x.type===k)?.value;return v('year')+'-'+v('month')+'-'+v('day')};
const defaults=()=>({ministry:'وزارة التعليم',school:'مدرسة الحسين بن علي للتعليم الأساسي',issuer:'منصة آفاق ماث',title:'شهادة تقدير',name:'',section:'',activity:'',reason:'تقديرًا لجهوده المتميزة ومشاركته الفاعلة، مع أطيب الأمنيات له بدوام التفوق والنجاح.',date:today(),year:'2026 / 2027',sign1:'معلم المادة',name1:'الأستاذ سعيد بن جمعة بن عبدالله البريكي',sign2:'مدير المدرسة',name2:'الأستاذ عبد الله بن علي العيسائي',theme:'gold',orientation:'landscape'});
let draft=defaults(),owner=null;
const allowed=()=>canEdit()&&state.page==='dashboard'&&auth.section==='hub_print';
function session(){const t=auth.token||auth.user;if(owner!==t){draft=defaults();owner=t}}
const palette={gold:['#12375a','#ad8437','#fffaf0'],blue:['#174f82','#5795b8','#f5faff'],green:['#17634b','#a98b45','#f4fbf7']};
const styles='.ac53-paper{box-sizing:border-box;width:100%;max-width:100%;background:var(--ac-bg);color:var(--ac-ink);border:5px double var(--ac-accent);padding:5mm;text-align:center;font-family:Tahoma,Arial,sans-serif;line-height:1.55;overflow-wrap:anywhere;print-color-adjust:exact;-webkit-print-color-adjust:exact}.ac53-paper *{box-sizing:border-box}.ac53-inner{border:1px solid var(--ac-accent);padding:5mm 8mm;display:flex;flex-direction:column;justify-content:space-between;min-height:155mm;gap:2mm}.ac53-paper.portrait .ac53-inner{min-height:240mm}.ac53-org{font-size:12pt;font-weight:700}.ac53-issuer{font-size:11pt;color:var(--ac-accent);font-weight:700}.ac53-title{font-size:30pt;color:var(--ac-accent);margin:0;line-height:1.2}.ac53-name{font-size:25pt;font-weight:800;line-height:1.25;margin:1mm 0;color:var(--ac-ink)}.ac53-activity{font-size:18pt;font-weight:800;margin:1mm 0}.ac53-reason{font-size:13pt;white-space:pre-wrap;max-width:95%;margin:2mm auto}.ac53-meta{font-size:11pt}.ac53-signs{display:flex;justify-content:space-around;align-items:end;gap:5mm;margin-top:2mm}.ac53-signs>div{flex:1;min-width:0;font-size:11pt}.ac53-line{border-top:1px solid var(--ac-accent);width:65%;margin:7mm auto 1mm}.ac53-note{font-size:9pt;color:var(--ac-ink)}.ac53-preview{overflow:auto;border:1px solid #d6e2ec;padding:10px;border-radius:10px;margin-top:12px;background:#f5f7fa}.ac53-preview .ac53-paper{max-width:900px;margin:auto}.ac53-preview .ac53-paper.portrait{max-width:650px}.ac53-editor .ac53-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.ac53-editor label{display:block}.ac53-editor input,.ac53-editor textarea,.ac53-editor select{width:100%;box-sizing:border-box}.ac53-editor textarea{min-height:90px}.ac53-editor .ac53-wide{grid-column:1/-1}.ac53-editor .ac53-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.ac53-editor h2{margin:0 0 6px}.ac53-editor .ac53-hint{font-size:13px;color:#52677c}@media(max-width:650px){.ac53-preview .ac53-inner{padding:4mm 2mm;min-height:110mm}.ac53-preview .ac53-title{font-size:21pt}.ac53-preview .ac53-name{font-size:17pt}.ac53-preview .ac53-activity{font-size:14pt}.ac53-preview .ac53-reason{font-size:11pt}.ac53-preview .ac53-signs>div{font-size:9pt}}';
function paper(d,preview=false){
 const [ink,accent,bg]=palette[d.theme]||palette.gold;
 const lines=[d.ministry,d.school].filter(Boolean).map(x=>'<div>'+safe(x)+'</div>').join('');
 const sign=(label,name)=>label||name?'<div><b>'+safe(label)+'</b><div class="ac53-line"></div><strong>'+safe(name)+'</strong></div>':'';
 return '<article dir="rtl" class="ac53-paper '+(d.orientation==='portrait'?'portrait':'landscape')+'" style="--ac-ink:'+ink+';--ac-accent:'+accent+';--ac-bg:'+bg+'"><div class="ac53-inner"><div><div class="ac53-org">'+lines+'</div><div class="ac53-issuer">'+safe(d.issuer)+'</div></div><div><div class="ac53-title">'+safe(d.title||'شهادة تقدير')+'</div><p style="margin:2mm 0;font-size:12pt">تُمنح هذه الشهادة إلى</p><div class="ac53-name">'+safe(d.name||'اسم الطالب / الطالبة')+'</div>'+(d.section?'<div class="ac53-meta">'+safe(d.section)+'</div>':'')+'<div class="ac53-activity">'+safe(d.activity||'عنوان النشاط أو الإنجاز')+'</div><div class="ac53-reason">'+safe(d.reason)+'</div></div><div><div class="ac53-meta">'+[d.year?'العام الدراسي: '+safe(d.year):'',d.date?'التاريخ: '+safe(d.date.split('-').reverse().join(' / ')):''].filter(Boolean).join(' &nbsp; • &nbsp; ')+'</div><div class="ac53-signs">'+sign(d.sign1,d.name1)+sign(d.sign2,d.name2)+'</div>'+(preview?'<div class="ac53-note">معاينة قبل الطباعة</div>':'')+'</div></div></article>';
}
const input=(label,key,max=100,req=false)=>'<label>'+safe(label)+'<input name="'+key+'" maxlength="'+max+'" '+(req?'required ':'')+'value="'+safe(draft[key])+'"></label>';
const select=(key,options)=>'<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'"'+(draft[key]===v?' selected':'')+'>'+t+'</option>').join('')+'</select>';
function editor(){
 const roster=Array.isArray(auth.students)?auth.students:[], choices=roster.map((s,i)=>({i,name:s.full_name||s.display_name||'',section:s.class_name||''})).filter(s=>s.name);
 return '<style>'+styles+'</style><section id="ac53-editor" class="hub-main ac53-editor" dir="rtl"><h2>شهادة تقدير مخصصة للطالب</h2><p>أنشئ شهادة لأي نشاط أو مشاركة أو إنجاز دون الارتباط بالدرجات. جميع البيانات قابلة للتعديل.</p><form id="ac53-form"><div class="ac53-fields">'+
 (choices.length?'<label class="ac53-wide">اختيار طالب من القائمة المحمّلة (اختياري)<select id="ac53-roster"><option value="">إدخال يدوي</option>'+choices.map(s=>'<option value="'+s.i+'">'+safe(s.name)+(s.section?' — '+safe(s.section):'')+'</option>').join('')+'</select></label>':'')+
 input('عنوان الشهادة','title',70,true)+input('اسم الطالب / الطالبة','name',100,true)+input('الصف والشعبة (اختياري)','section',60)+input('النشاط أو الإنجاز','activity',120,true)+
 '<label class="ac53-wide">عبارة التقدير (نص حر)<textarea name="reason" maxlength="450">'+safe(draft.reason)+'</textarea></label>'+
 input('الوزارة (اختياري)','ministry',90)+input('المدرسة / الجهة','school',100)+input('اسم المنصة أو الجهة المانحة','issuer',90)+
 '<label>التاريخ<input type="date" name="date" value="'+safe(draft.date)+'"></label>'+input('العام الدراسي','year',30)+
 input('الصفة الأولى','sign1',60)+input('اسم الموقّع الأول','name1',100)+input('الصفة الثانية','sign2',60)+input('اسم الموقّع الثاني','name2',100)+
 '<label>ألوان التصميم'+select('theme',[['gold','ذهبي وكحلي'],['blue','أزرق'],['green','أخضر وذهبي']])+'</label><label>اتجاه الورق'+select('orientation',[['landscape','A4 أفقي'],['portrait','A4 عمودي']])+'</label></div>'+
 '<div class="ac53-actions"><button type="submit" class="hub-primary">طباعة الشهادة / حفظ PDF</button><button type="button" data-ac53="preview" class="hub-secondary">معاينة الشهادة</button><button type="button" data-ac53="word" class="hub-secondary">تصدير Word</button><button type="button" data-ac53="reset" class="hub-secondary">شهادة جديدة / مسح البيانات</button></div></form><p class="ac53-hint">هذه شهادة تحفيزية قابلة للتعبئة؛ لا تُعد شهادة درجات رسمية. لا تُحفظ بيانات الشهادة في قاعدة البيانات، وتبقى المسودة في هذه الجلسة فقط.</p><div id="ac53-preview" class="ac53-preview" aria-live="polite">'+paper(draft,true)+'</div></section>';
}
function read(){if(!allowed())return false;session();const f=document.getElementById('ac53-form');if(!f)return false;const d=new FormData(f);for(const k of Object.keys(draft)){if(d.has(k))draft[k]=String(d.get(k)).trim()}if(!palette[draft.theme])draft.theme='gold';draft.orientation=draft.orientation==='portrait'?'portrait':'landscape';return true}
function preview(){if(!read())return;const area=document.getElementById('ac53-preview');if(area)area.innerHTML=paper(draft,true)}
function valid(){if(!read())return false;const f=document.getElementById('ac53-form');if(!f.reportValidity())return false;if(!draft.title||!draft.name||!draft.activity){alert('أدخل عنوان الشهادة واسم الطالب والنشاط.');return false}return true}
function printCert(){
 if(!valid())return;
 const pop=window.open('','_blank','width=1100,height=850');
 if(!pop){alert('اسمح بفتح نافذة الطباعة الجديدة.');return}
 const orientation=draft.orientation==='portrait'?'portrait':'landscape';
 const printCSS='@page{size:A4 '+orientation+';margin:8mm}body{margin:0;padding:0}'+styles+'.ac53-paper{break-inside:avoid;page-break-inside:avoid}.ac53-inner{min-height:'+(orientation==='portrait'?'243':'158')+'mm}.ac53-paper.portrait .ac53-inner{min-height:243mm}@media print{.ac53-printbar{display:none}}';
 pop.document.open();pop.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>شهادة تقدير — '+safe(draft.name)+'</title><style>'+printCSS+'</style></head><body><div class="ac53-printbar" style="margin:8px;text-align:center"><button onclick="window.print()">طباعة / حفظ PDF</button></div>'+paper(draft)+'</body></html>');pop.document.close();
 try{pop.opener=null;pop.focus();pop.setTimeout(()=>pop.print(),250)}catch{}
}
function word(){
 if(!valid())return;
 const blob=new Blob(['\ufeff','<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>'+styles+'</style></head><body>'+paper(draft)+'</body></html>'],{type:'application/msword;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='شهادة-تقدير.doc';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
const oldList=hubPrintableList;
hubPrintableList=function(){const list=oldList();return canEdit()?[[KEY,'شهادة تقدير مخصصة للطالب','تعبئة حرة لأي نشاط'],...list]:list};
const oldCenter=hubPrintCenter;
hubPrintCenter=function(){const result=oldCenter();if(!canEdit())return result;session();return result.replace('<section class="hub-main"><h2>اختيار محتوى للطباعة</h2>',editor()+'<section class="hub-main"><h2>اختيار محتوى للطباعة</h2>')};
const oldPaper=hubPaper;
hubPaper=function(){if(allowed()&&hub.printChosen===KEY){read();return paper(draft,true)}return oldPaper()};
const oldPrint=hubPdfPrint;hubPdfPrint=function(){if(allowed()&&hub.printChosen===KEY)return printCert();return oldPrint()};
const oldWord=hubExportWord;hubExportWord=function(){if(allowed()&&hub.printChosen===KEY)return word();return oldWord()};
document.addEventListener('input',e=>{if(e.target.closest('#ac53-form'))preview()});
document.addEventListener('change',e=>{if(!allowed())return;if(e.target.id==='ac53-roster'){if(e.target.value!==''){const s=auth.students?.[Number(e.target.value)],f=document.getElementById('ac53-form');if(s&&f){f.elements.name.value=s.full_name||s.display_name||'';f.elements.section.value=s.class_name||''}}preview()}else if(e.target.closest('#ac53-form'))preview();else if(e.target.id==='hubPrintSource'&&e.target.value===KEY)document.getElementById('ac53-editor')?.scrollIntoView({block:'start'});else if(e.target.id==='hubPrintOrientation'&&hub.printChosen===KEY){const f=document.getElementById('ac53-form');if(f){f.elements.orientation.value=e.target.value;preview()}}});
document.addEventListener('submit',e=>{if(e.target.id!=='ac53-form')return;e.preventDefault();if(allowed())printCert()});
document.addEventListener('click',e=>{if(e.target.closest('#portalLogout')){draft=defaults();owner=null}const btn=e.target.closest('[data-ac53]');if(!btn||!allowed())return;if(btn.dataset.ac53==='preview'){preview();document.getElementById('ac53-preview')?.scrollIntoView({block:'nearest'})}else if(btn.dataset.ac53==='word')word();else if(btn.dataset.ac53==='reset'){draft=defaults();render()}});
})();