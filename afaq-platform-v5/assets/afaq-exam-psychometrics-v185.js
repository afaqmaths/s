/* V185 — protected, live aggregate analysis of final-exam scores only. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function'||!window.AfaqExamPsychStats185)return;
const maths=window.AfaqExamPsychStats185,api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-exam-psychometrics-v185';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':new Intl.NumberFormat('ar-OM',{maximumFractionDigits:d,minimumFractionDigits:0}).format(v);
const percent=v=>v==null?'—':fmt(v)+'٪',date=v=>v?new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(v)):'—';
const manager=()=>['teacher','supervisor'].includes(auth.user?.role)&&!!auth.token&&!window.AFAQ_ROLE_PREVIEW;
const director=()=>auth.user?.role==='director'&&auth.user?.username==='director'&&!!auth.token&&!window.AFAQ_ROLE_PREVIEW;
const can=()=>manager()||director();
let dlg=null,token='',epoch=0,term=1,klass='all',data=null,loadedAt=0,permissionExpires=null,offset=0,timer=null,loading=false;
function close(){epoch++;data=null;token='';loading=false;permissionExpires=null;if(timer){clearInterval(timer);timer=null}if(dlg){const d=dlg;dlg=null;d.close();d.remove()}}
function permitted(){return can()&&!!dlg&&dlg.open&&auth.token===token&&state.page==='dashboard'}
function allowedTime(){return !permissionExpires||Date.parse(permissionExpires)>Date.now()+offset}
function say(t){if(dlg)dlg.querySelector('[data-ep-status]').textContent=t}
function clearContent(msg){if(dlg)dlg.querySelector('[data-ep-content]').innerHTML='<p class="ep-empty">'+esc(msg)+'</p>'}
function stat(label,value,note=''){return '<article class="ep-stat"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong>'+(note?'<span>'+esc(note)+'</span>':'')+'</article>'}
function table(headers,rows){return '<div class="ep-table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+r.map((v,j)=>j===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
const levelLabels={pearl:'لؤلؤي',gold:'ذهبي',green:'أخضر',blue:'أزرق',pink:'وردي'};
function normalLabel(a){return !a.normal?'لا يمكن إجراء الاختبار':a.normal.reject?'لا يتوافق إحصائيًا مع الاعتدال':'لا توجد أدلة كافية لرفض الاعتدال'}
function renderPanel(){
 if(!permitted()||!data||!allowedTime())return;
 const nums=data.groups.map(maths.calculate),all=maths.calculate(maths.aggregate(data.groups));
 const a=klass==='all'?all:nums.find(g=>g.class_name===klass)||all;
 const root=dlg.querySelector('[data-ep-content]');
 const label=klass==='all'?'الشعب الثلاث مجتمعة':a.class_name;
 const classSelect=dlg.querySelector('[data-ep-class]');classSelect.innerHTML='<option value="all">جميع الشعب المسندة</option>'+nums.map(g=>'<option value="'+esc(g.class_name)+'"'+(klass===g.class_name?' selected':'')+'>'+esc(g.class_name)+'</option>').join('');
 const approved=a.approved===a.n&&a.n>0;
 const summary='<div class="ep-section-title"><div><h3>'+esc(label)+'</h3><p>العام الدراسي '+esc(data.academic_year)+' — الفصل '+(term===1?'الأول':'الثاني')+'</p></div><span class="ep-chip '+(approved?'ep-good':'ep-warn')+'">'+(approved?'نتائج معتمدة':'نتائج الرصد قبل اكتمال الاعتماد')+'</span></div>'+
 '<div class="ep-stats">'+stat('الرصيد المرصود',fmt(a.n,0)+' / '+fmt(a.roster,0),'عدد الطلاب المشمولين')+stat('متوسط الدرجة',fmt(a.mean)+' / ٤٠')+stat('معدل الأداء',percent(a.performance),'متوسط الدرجة ÷ ٤٠')+stat('من ٣٠ إلى ٤٠',fmt(a.high,0)+' طالبًا',percent(a.highPercent)+' من المرصودين')+stat('٢٠ فأكثر',fmt(a.half,0)+' طالبًا',percent(a.halfPercent)+' من المرصودين')+stat('الدرجة الكاملة',fmt(a.perfect,0)+' طالبًا')+'</div>'+
 '<p class="ep-source">مرصود : '+fmt(a.n,0)+' ؛ غير مرصود : '+fmt(a.missing,0)+' ؛ خارج النطاق : '+fmt(a.invalid,0)+' ؛ معتمد : '+fmt(a.approved,0)+' . المصدر : كشف الرصد الفعلي للاختبار النهائي فقط . لا تدخل أعمال الفصل أو نقاط A في التحليل .</p>';
 const comparison='<section class="ep-section"><h3>مقارنة الشعب المسندة</h3>'+table(['الشعبة','مرصود / إجمالي','متوسط / ٤٠','معدل الأداء','٣٠–٤٠','٢٠ فأكثر','الانحراف المعياري','دلالة Shapiro–Wilk (P)'],[...nums,all].map(g=>[g.class_name,fmt(g.n,0)+' / '+fmt(g.roster,0),fmt(g.mean),percent(g.performance),fmt(g.high,0)+(g.n?' ('+percent(g.highPercent)+')':''),fmt(g.half,0)+(g.n?' ('+percent(g.halfPercent)+')':''),fmt(g.sd),g.normal?fmt(g.normal.p,4):'—']))+'</section>';
 const missingItems='<section class="ep-section ep-item"><h3>التحليل السيكومتري لفقرات الاختبار</h3><p>المتاح حاليًا هو مجموع الدرجة من ٤٠ لكل طالب . لحساب مؤشرات كل فقرة والثبات يلزم كشف درجات الفقرات الفردية وحدودها العليا ، ولا يجوز اشتقاق هذه المؤشرات من الدرجة الكلية وحدها .</p><div class="ep-item-grid">'+[['معامل سهولة كل فقرة','يتطلب درجة الفقرة وحدها الأعلى'],['معامل تمييز الفقرة','يتطلب درجات الفقرة والمجموع دونها'],['الثبات الداخلي (ألفا كرونباخ / KR-20)','يتطلب مصفوفة درجات الفقرات'],['تحليل المشتتات','يتطلب اختيارات الطلاب للأسئلة الموضوعية'],['صدق المحتوى','يتطلب ورقة الاختبار وجدول المواصفات']].map(([k,v])=>'<article><strong>'+esc(k)+'</strong><span>غير متاح من المجموع الكلي</span><small>'+esc(v)+'</small></article>').join('')+'</div></section>';
 if(!a.n){root.innerHTML=summary+'<p class="ep-empty">لا توجد درجات نهائية مرصودة ضمن هذا النطاق والفصل . لن تُحتسب الدرجات الناقصة على أنها صفر .</p>'+comparison+missingItems;return}
 const levels='<section class="ep-section"><h3>توزيع مستويات التحصيل</h3><div class="ep-levels">'+a.bands.map(b=>'<article class="ep-'+b.color+'"><div><strong>المستوى '+esc(b.level)+' — '+esc(levelLabels[b.color])+'</strong><small>'+fmt(b.lo,0)+'–'+fmt(b.hi,0)+' / ٤٠</small></div><b>'+fmt(b.count,0)+'</b><span>'+percent(b.percent)+'</span><div class="ep-track"><i style="width:'+Math.max(0,Math.min(100,b.percent||0))+'%"></i></div></article>').join('')+'</div><p class="ep-source">الفئات هنا لأغراض التحليل التربوي . الحد ٢٠ من ٤٠ هو نصف الدرجة ، وليس حكمًا رسميًا بالنجاح أو الرسوب .</p></section>';
 const descriptive='<section class="ep-section"><h3>الإحصاء الوصفي ومؤشرات الاختبار الكلي</h3><div class="ep-metrics">'+[
 ['أعلى درجة',fmt(a.max,0)],['أدنى درجة',fmt(a.min,0)],['المدى',fmt(a.max-a.min,0)],['الوسيط',fmt(a.median)],['المنوال',a.modes.map(x=>fmt(x,0)).join(' ، ')],['الربع الأول',fmt(a.q1)],['الربع الثالث',fmt(a.q3)],['الانحراف المعياري',fmt(a.sd)],['التباين',fmt(a.variance)],['معامل الالتواء',fmt(a.skew,3)],['التفرطح الزائد',fmt(a.excess,3)],['السهولة العامة',percent(a.performance)],['الصعوبة العامة',percent(100-a.performance)],['أقل من نصف الدرجة',fmt(a.belowHalf,0)+' طالبًا']].map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div></section>';
 const normText=a.normal?(a.normal.reject?'عند مستوى دلالة ٥٪ ، تشير النتيجة إلى اختلاف التوزيع عن التوزيع الطبيعي .':'عند مستوى دلالة ٥٪ ، لا توجد أدلة إحصائية كافية لرفض الاعتدال ؛ وهذا لا يثبت أن التوزيع طبيعي تمامًا .'):'يتطلب هذا الاختبار ١٢ درجة مرصودة على الأقل وتباينًا غير صفري .';
 const normal='<section class="ep-section"><h3>اعتدالية التوزيع — Shapiro–Wilk</h3><div class="ep-normal"><div><h4>'+esc(normalLabel(a))+'</h4><p>'+esc(normText)+'</p></div>'+stat('إحصائية W',a.normal?fmt(a.normal.W,4):'—')+stat('الدلالة P',a.normal?(a.normal.p<.0001?'أقل من ٠٫٠٠٠١':fmt(a.normal.p,4)):'—')+'</div><p class="ep-source">معامل الالتواء '+fmt(a.skew,3)+' ؛ التفرطح الزائد '+fmt(a.excess,3)+' . الاختبار تقريبي للدرجات العددية المحدودة والمتكررة ؛ الاعتدال ليس شرطًا لصلاحية الاختبار أو جودة التدريس .</p><div class="ep-charts"><article><h4>منحنى توزيع الدرجات والمنحنى الطبيعي الملائم</h4><div class="ep-legend"><span><i class="ep-bar-key"></i>عدد الطلاب الفعلي</span><span><i class="ep-line-key"></i>المتوقع تحت التوزيع الطبيعي</span></div><canvas data-ep-hist width="980" height="430" role="img" aria-label="أعمدة التوزيع الفعلي وخط التوزيع الطبيعي المتوقع"></canvas><small>التوقعات من توزيع طبيعي بمتوسط وانحراف معياري العينة ، وتُحسب لكل فئة حسب حدودها . '+(a.expectedOutside==null?'لا يرسم المتوقع عند انعدام التباين .':'يتوقع النموذج '+fmt(a.expectedOutside)+' مشاهدة خارج مجال الدرجات الممكن ؛ لذا لا يلزم أن يساوي مجموع التوقعات داخل المجال عدد الطلاب .')+'</small></article><article><h4>مخطط الكميات الطبيعي Q–Q</h4><canvas data-ep-qq width="680" height="430" role="img" aria-label="مقارنة الكميات الفعلية بالكميات الطبيعية النظرية"></canvas><small>اقتراب النقاط من الخط المرجعي يشير إلى توافق أفضل مع الاعتدال ؛ تختلف النقاط عند وجود انحراف أو تكرار أو حدود للدرجة .</small></article></div><details><summary>جدول التكرارات الفعلية والمتوقعة</summary>'+table(['الفئة / ٤٠','عدد الطلاب الفعلي','التكرار الطبيعي المتوقع'],a.distribution.map(x=>[fmt(x.lo,0)+'–'+fmt(x.hi,0),fmt(x.count,0),fmt(x.expected)]))+'</details></section>';
 const recommendation='<section class="ep-section"><h3>التفسير التربوي والتوصيات</h3><ul><li>متوسط الأداء '+percent(a.performance)+' ، وحصل '+fmt(a.high,0)+' من أصل '+fmt(a.n,0)+' على ٣٠–٤٠ .</li><li>'+fmt(a.belowHalf,0)+' طالبًا دون نصف الدرجة ؛ يوصى بمراجعة نواتج التعلم والفقرات التي تعثروا فيها قبل وضع خطة علاجية .</li><li>يُستفاد من الطلاب ذوي التحصيل المرتفع في أنشطة الإثراء ، مع الرجوع إلى أدلة التعلم الفردية وليس الدرجة وحدها .</li><li>تُستخدم مقارنة الشعب لوصف النتائج ، دون استنتاج سبب الفروق أو جودة التدريس من المتوسطات وحدها .</li></ul></section>';
 root.innerHTML=summary+levels+descriptive+normal+comparison+recommendation+missingItems;
 drawHistogram(root.querySelector('[data-ep-hist]'),a);
 drawQQ(root.querySelector('[data-ep-qq]'),a);
}
function drawHistogram(c,a){
 if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height,left=66,right=30,top=25,bot=66,ph=h-top-bot,pw=w-left-right;
 g.clearRect(0,0,w,h);const max=Math.max(4,...a.distribution.map(x=>Math.max(x.count,x.expected||0))),step=Math.max(1,Math.ceil(max/5)),limit=step*5,y=v=>h-bot-ph*v/limit,dx=pw/a.distribution.length;
 g.font='17px Tahoma, Arial';g.textAlign='right';g.lineWidth=1;g.strokeStyle='#d5e0ea';g.fillStyle='#405a6b';
 for(let i=0;i<=5;i++){const v=i*step,Y=y(v);g.beginPath();g.moveTo(left,Y);g.lineTo(w-right,Y);g.stroke();g.fillText(fmt(v,0),left-9,Y+5)}
 g.textAlign='center';g.font='bold 17px Tahoma, Arial';
 a.distribution.forEach((b,i)=>{const x=left+i*dx+dx*.18,bw=dx*.64;g.fillStyle='#226b8a';g.fillRect(x,y(b.count),bw,Math.max(0,y(0)-y(b.count)));g.fillStyle='#173f5d';g.fillText(fmt(b.count,0),x+bw/2,Math.max(18,y(b.count)-8));g.font='16px Tahoma, Arial';g.fillText(fmt(b.lo,0)+'–'+fmt(b.hi,0),x+bw/2,h-bot+28);g.font='bold 17px Tahoma, Arial'});
 if(a.distribution.every(b=>b.expected!==null)){g.strokeStyle='#c17c22';g.fillStyle='#c17c22';g.lineWidth=4;g.beginPath();a.distribution.forEach((b,i)=>{const x=left+(i+.5)*dx,Y=y(b.expected);i?g.lineTo(x,Y):g.moveTo(x,Y)});g.stroke();for(let i=0;i<a.distribution.length;i++){g.beginPath();g.arc(left+(i+.5)*dx,y(a.distribution[i].expected),5,0,Math.PI*2);g.fill()}}
 g.font='16px Tahoma, Arial';g.fillStyle='#405a6b';g.fillText('الدرجة من ٤٠',w/2,h-10);
}
function drawQQ(c,a){
 if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height,L=55,R=30,T=25,B=66,ww=w-L-R,hh=h-T-B;
 g.clearRect(0,0,w,h);if(!a.qq.length){g.font='18px Tahoma';g.textAlign='center';g.fillStyle='#54636a';g.fillText('لا يمكن رسم المخطط دون تباين',w/2,h/2);return}
 const min=Math.min(0,...a.qq.map(p=>p.x)),max=Math.max(40,...a.qq.map(p=>p.x)),low=Math.floor(min/10)*10,high=Math.ceil(max/10)*10,X=v=>L+ww*(v-low)/(high-low),Y=v=>h-B-hh*(v-low)/(high-low);
 g.strokeStyle='#dce5ec';g.fillStyle='#405a6b';g.font='15px Tahoma';g.textAlign='center';g.lineWidth=1;
 for(let v=low;v<=high;v+=10){g.beginPath();g.moveTo(X(v),T);g.lineTo(X(v),h-B);g.stroke();g.beginPath();g.moveTo(L,Y(v));g.lineTo(w-R,Y(v));g.stroke();g.fillText(fmt(v,0),X(v),h-B+21);g.textAlign='right';g.fillText(fmt(v,0),L-8,Y(v)+5);g.textAlign='center'}
 g.strokeStyle='#c17c22';g.lineWidth=3;g.setLineDash([7,6]);g.beginPath();g.moveTo(X(low),Y(low));g.lineTo(X(high),Y(high));g.stroke();g.setLineDash([]);
 g.fillStyle='#226b8ab8';for(const p of a.qq){g.beginPath();g.arc(X(p.x),Y(p.y),4.5,0,Math.PI*2);g.fill()}
 g.fillStyle='#405a6b';g.fillText('الكميات النظرية',w/2,h-10);g.save();g.translate(13,h/2);g.rotate(-Math.PI/2);g.fillText('الدرجات الفعلية',0,0);g.restore();
}
async function refresh(quiet=false){
 if(!permitted())return;if(!allowedTime()){data=null;clearContent('انتهت صلاحية الاطلاع .');say('انتهت صلاحية الاطلاع .');return}
 const id=++epoch,current=term;loading=true;if(!quiet){data=null;clearContent('جارٍ تحميل بيانات كشف الرصد …');say('جارٍ التحقق من الصلاحية والتحميل …')}
 try{const r=await fetch(api,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'analyse',term:current})}),x=await r.json();if(!permitted()||epoch!==id||term!==current)return;
 if(!r.ok||!x.ok){if(r.status===403)throw Error('forbidden');throw Error('unavailable')}
 if(!Array.isArray(x.groups)||x.groups.some(g=>!Array.isArray(g.frequency)||g.frequency.length!==41))throw Error('unavailable');
 data=x;loadedAt=Date.now();permissionExpires=x.expires_at;offset=Date.parse(x.server_now)-Date.now();if(klass!=='all'&&!x.groups.some(g=>g.class_name===klass))klass='all';
 if(!allowedTime())throw Error('forbidden');renderPanel();say('آخر تحديث مباشر : '+date(x.server_now));
 }catch(e){if(permitted()&&epoch===id){data=null;clearContent(e.message==='forbidden'?'لا توجد صلاحية فعالة للاطلاع على التحليل .':'تعذر تحميل التحليل ؛ حاول التحديث مجددًا .');say(e.message==='forbidden'?'الإذن غير متاح أو منتهي':'تعذر التحديث')}}
 finally{if(epoch===id)loading=false}
}
function open(t=1){
 if(!can()||state.page!=='dashboard')return;close();token=auth.token;term=t===2?2:1;klass='all';dlg=document.createElement('dialog');dlg.id='ep185-dialog';dlg.dir='rtl';dlg.setAttribute('aria-label','مركز التحليل السيكومتري للاختبار النهائي');
 dlg.innerHTML='<header class="ep-header"><div><h2>مركز التحليل السيكومتري للاختبار النهائي</h2><p>أكاديمية آفاق التعليمية الشاملة — رياضيات الصف السادس</p></div><button type="button" data-ep-close>إغلاق</button></header><div class="ep-main"><div class="ep-toolbar"><label>الفصل الدراسي<select data-ep-term><option value="1"'+(term===1?' selected':'')+'>الفصل الأول</option><option value="2"'+(term===2?' selected':'')+'>الفصل الثاني</option></select></label><label>نطاق التحليل<select data-ep-class><option value="all">الشعب الثلاث مجتمعة</option></select></label><button type="button" data-ep-refresh>تحديث من كشف الرصد</button>'+(manager()?'<button type="button" data-ep-print>طباعة التقرير / PDF</button>':'<span class="ep-chip ep-good">اطلاع فقط</span>')+'</div><p data-ep-status aria-live="polite"></p><div data-ep-content></div></div>';
 document.body.appendChild(dlg);dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 dlg.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-ep-close'))return close();if(b.hasAttribute('data-ep-refresh'))return void refresh();if(b.hasAttribute('data-ep-print')&&manager()&&data&&allowedTime())window.print()});
 dlg.querySelector('[data-ep-term]').addEventListener('change',e=>{term=Number(e.target.value);klass='all';void refresh()});dlg.querySelector('[data-ep-class]').addEventListener('change',e=>{klass=e.target.value;if(data&&allowedTime())renderPanel()});
 dlg.showModal();void refresh();timer=setInterval(()=>{if(!permitted()){close();return}if(!allowedTime()){data=null;clearContent('انتهت صلاحية الاطلاع .');say('انتهت صلاحية الاطلاع .');return}if(!document.hidden&&!loading&&(director()||Date.now()-loadedAt>30000))void refresh(true)},10000);
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-psych185]');if(b){e.preventDefault();open(Number(b.dataset.psychTerm||1))}if(e.target.closest?.('#portalLogout'))close()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&permitted()&&!loading)void refresh(true)});
const originalPanel=staffPanel;staffPanel=function(...args){const out=originalPanel.apply(this,args);if(manager()&&auth.section==='overview')return '<section dir="rtl" class="ep185-launch"><div><h2>التحليل السيكومتري للاختبار النهائي</h2><p>توزيع درجات الاختبار من ٤٠ ، اعتدالية المنحنى ومقارنة الشعب الثلاث .</p></div><button type="button" data-psych185>فتح المركز الإحصائي</button></section>'+out;return out};
const originalRender=render;render=function(...args){if(dlg&&(!can()||auth.token!==token||state.page!=='dashboard'))close();return originalRender.apply(this,args)};
window.AfaqExamPsych185={open};
})();
