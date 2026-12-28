/* V5 saved term A participation results and certificate linkage. */
(function(){
'use strict';
if(typeof ofCall!=='function'||typeof ofA100!=='function')return;
let seq=0,dlg=null,ranked=[],owner='',scope='class',context=null;
const safe=ofSafe,num=ofNumber;
const css='dialog#a100-results-dialog{width:min(1050px,95vw);max-height:90vh;border:1px solid #b6d0dd;border-radius:14px;padding:0;background:white;color:#194059;overflow:auto}#a100-results-dialog::backdrop{background:#102b5077}.a100-top{position:sticky;top:0;z-index:2;background:#174f37;color:white;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px}.a100-body{padding:14px}.a100-tools{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.a100-tools button,.a100-grid button,.a100-top button{border:1px solid #b1ccdb;background:#f3f9fd;color:#17465c;border-radius:7px;padding:8px;font-weight:700;cursor:pointer}.a100-tools button[aria-pressed=true]{background:#176878;color:white}.a100-scroll{overflow:auto;max-height:62vh}.a100-grid{width:100%;border-collapse:collapse;font:13px/1.5 Tahoma,Arial,sans-serif}.a100-grid td,.a100-grid th{border:1px solid #b8cbd0;padding:6px;text-align:center}.a100-grid th{background:#edf4f7}.a100-grid td:nth-child(2){text-align:right}.a100-green{background:#e1f3d9!important}.a100-yellow{background:#fff1bc!important}.a100-red{background:#ffe0df!important}.a100-white{background:white!important;font-weight:bold}.a100-hint{color:#536977;font-size:12px;line-height:1.8}.a100-status{font-weight:bold;margin:8px 0;color:#265d54}@media print{.a100-grid{font-size:11px}.a100-grid td,.a100-grid th{padding:4px}body{margin:0;color:#142e40;direction:rtl;font-family:Tahoma,Arial,sans-serif}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}';
function close(){seq++;ranked=[];owner='';context=null;if(dlg){dlg.close();dlg.remove();dlg=null}}
function active(){return dlg?.open&&owner===auth.token&&state.page==='dashboard'&&auth.section==='official_register'&&ofRead()&&context?.term===ofState.term&&context?.className===ofState.className}
function buildRank(reports,term){
 const seen=new Set(),rows=[];
 for(const report of reports){
  for(const s of report.students||[]){
   const id=String(s.student_id||report.class_name+'|'+s.serial_no);
   if(seen.has(id))continue;seen.add(id);
   const m=s.marks||{},net=ofA100(m);
   if(net===null)continue;
   rows.push({id,name:String(s.full_name||'الطالب'),section:String(s.class_name||report.class_name),serial:Number(s.serial_no),first:m.a_plus_points,second:m.a_plus_second,minus:m.a_minus_points,net,term});
  }
 }
 rows.sort((a,b)=>b.net-a.net||a.section.localeCompare(b.section,'ar')||a.serial-b.serial);
 let last=null,rank=0;const counts=new Map(),positions=new Map(),lastBy=new Map(),rankBy=new Map();
 for(const r of rows)counts.set(r.section,(counts.get(r.section)||0)+1);
 rows.forEach((r,i)=>{if(r.net!==last){rank=i+1;last=r.net}r.allRank=rank;r.allCount=rows.length;const n=(positions.get(r.section)||0)+1;positions.set(r.section,n);if(lastBy.get(r.section)!==r.net){lastBy.set(r.section,r.net);rankBy.set(r.section,n)}r.classRank=rankBy.get(r.section);r.classCount=counts.get(r.section)});
 return rows;
}
function shown(){return scope==='class'?ranked.filter(r=>r.section===context.className):ranked}
const mark=v=>v===null||v===undefined||v===''?'—':num(v);
function table(rows,buttons){
 return '<table class="a100-grid"><thead><tr><th>م</th><th>اسم الطالب</th><th>الشعبة</th><th class="a100-green">A+١ /٥٠</th><th class="a100-yellow">A+٢ /٥٠</th><th class="a100-red">A− /١٠٠</th><th class="a100-white">صافي A /١٠٠</th><th>ترتيب الشعبة</th><th>ترتيب الشعب الثلاث</th>'+(buttons?'<th>شهادة</th>':'')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+num(i+1)+'</td><td>'+safe(r.name)+'</td><td>'+safe(r.section)+'</td><td class="a100-green">'+mark(r.first)+'</td><td class="a100-yellow">'+mark(r.second)+'</td><td class="a100-red">'+mark(r.minus)+'</td><td class="a100-white">'+num(r.net)+'</td><td>'+num(r.classRank)+' / '+num(r.classCount)+'</td><td>'+num(r.allRank)+' / '+num(r.allCount)+'</td>'+(buttons?'<td><button type="button" data-a100-cert="'+ranked.indexOf(r)+'">شهادة تقدير</button></td>':'')+'</tr>').join('')+'</tbody></table>';
}
function draw(){
 if(!active())return;const rows=shown();
 dlg.querySelectorAll('[data-a100-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a100Scope===scope)));
 dlg.querySelector('.a100-status').textContent='الطلاب ذوو الرصد المحفوظ: '+num(rows.length);
 dlg.querySelector('.a100-scroll').innerHTML=rows.length?table(rows,ofEdit()&&typeof window.afaqOpenAPointsCertificate==='function'):'<p>لا توجد نقاط A محفوظة في نطاق العرض المختار.</p>';
 dlg.querySelector('[data-a100-print]').disabled=!rows.length;
}
function print(){
 if(!active()||!shown().length)return;const pop=window.open('','_blank');if(!pop){alert('اسمح بفتح نافذة الطباعة.');return}
 const title='كشف ترتيب نقاط A — '+(scope==='class'?context.className:'جميع الشعب الثلاث')+' — الفصل '+ofTerm(context.term);
 pop.document.open();pop.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>'+safe(title)+'</title><style>@page{size:A4 landscape;margin:10mm}'+css+'</style><h2>'+safe(title)+'</h2><p>الترتيب بين الطلاب ذوي الرصد المحفوظ فقط. المتساوون يحصلون على الترتيب نفسه. صافي A خارج المجموع الدراسي.</p>'+table(shown(),false)+'</html>');pop.document.close();try{pop.opener=null;pop.focus();pop.print()}catch{}
}
async function open(){
 if(state.page!=='dashboard'||auth.section!=='official_register'||!ofRead()||!auth.token||ofState.loading||ofState.savingAll)return;
 if(ofChangedStudents().length){alert('احفظ تعديلات الدرجات قبل استخراج النتائج والترتيب.');return}
 close();const n=++seq;owner=auth.token;context={term:ofState.term,className:ofState.className};scope='class';
 dlg=document.createElement('dialog');dlg.id='a100-results-dialog';dlg.dir='rtl';
 dlg.innerHTML='<style>'+css+'</style><div class="a100-top"><strong>نتائج نقاط A وترتيب الطلاب</strong><button type="button" data-a100-close>إغلاق</button></div><div class="a100-body"><p class="a100-hint">الموجب الأول (50) + الموجب الثاني (50) − الخصم (100). المحصلة من صفر إلى 100. لا يدخل المؤشر في مجموع الدرجات الدراسية. لا يُرتّب الطالب غير المرصود، والمتساوون يحصلون على الترتيب نفسه.</p><div class="a100-tools"><button type="button" data-a100-scope="class" aria-pressed="true">الشعبة الحالية</button><button type="button" data-a100-scope="all" aria-pressed="false">جميع الشعب</button><button type="button" data-a100-print disabled>طباعة الكشف / PDF</button>'+(window.AfaqParticipationPreview184?.can()?'<button type="button" data-a100-preview184>معاينة A موجب وسالب</button>':'')+'</div><p class="a100-status" role="status">جارٍ جلب الدرجات المحفوظة…</p><div class="a100-scroll"></div></div>';
 document.body.appendChild(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 dlg.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-a100-close')){close();return}if(!active())return;if(b.dataset.a100Scope){scope=b.dataset.a100Scope;draw();return}if(b.hasAttribute('data-a100-preview184')){close();window.AfaqParticipationPreview184?.open();return}if(b.hasAttribute('data-a100-print')){print();return}if(b.hasAttribute('data-a100-cert')&&ofEdit()){const r=ranked[Number(b.dataset.a100Cert)];if(!r)return;const row={...r};close();window.afaqOpenAPointsCertificate?.(row)}});
 dlg.showModal();
 try{const data=await ofCall('all_reports',{term:context.term});if(n!==seq||!active())return;if(!Array.isArray(data.reports)||data.reports.length!==OF_CLASSES.length)throw Error('لم تصل بيانات الشعب الثلاث كاملة.');ranked=buildRank(data.reports,context.term);draw()}catch(err){if(n===seq&&active())dlg.querySelector('.a100-status').textContent='تعذر تحميل النتائج: '+ofError(err)}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-a100-results]')){e.preventDefault();void open()}if(e.target.closest('#portalLogout'))close()});
const previous=render;render=function(){if(dlg&&!active())close();return previous.apply(this,arguments)};
})();