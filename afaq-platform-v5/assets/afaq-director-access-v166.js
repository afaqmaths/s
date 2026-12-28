/* V166 — director read-only center and teacher/supervisor permissions. */
(function(){
'use strict';
if(typeof auth==='undefined'||typeof staffPanel!=='function')return;
const api='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-director-access';
const groups={grades:'درجات الطلاب الفعلية',analytics:'المستويات والمنحنيات الوصفية',certificates:'شهادات تقدير المتميزين',record:'التحضير والسجل المهني',work_document:'مرفق مكتبة الأعمال',work_video:'فيديو تعليمي',evidence:'شاهد مهني',material:'مستند أو صورة أو فيديو'};
const fs=[['oral_1','شفوي ١'],['oral_2','شفوي ٢'],['homework_1','واجب ١'],['homework_2','واجب ٢'],['question_1','سؤال ١'],['question_2','سؤال ٢'],['exam_1','اختبار ١'],['exam_2','اختبار ٢'],['project','المشروع'],['final_exam','النهائي']];
const colors={'أ':'#e9e8df','ب':'#66a9e7','ج':'#75be8d','د':'#e8be5f','هـ':'#e4a3ba'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>x==null?'—':new Intl.NumberFormat('ar-OM',{maximumFractionDigits:1}).format(x);
const dt=x=>x?new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(x)):'مستمر حتى الإلغاء';
const role=()=>auth.user?.role,manager=()=>!!auth.token&&['teacher','supervisor'].includes(role()),reader=()=>!!auth.token&&role()==='director'&&auth.user?.username==='director';
const scopes=['grades','analytics','certificates'];
let ctx='',data=null,busy=false,msg='',term=1,section='grades',klass='all',offset=0,gen=0,query='',modal=null;
function reset(){if(ctx!==(auth.token||'')){ctx=auth.token||'';data=null;busy=false;msg='';term=1;section='grades';klass='all';query='';gen++;modal?.remove();modal=null}}
const valid=p=>!!p?.enabled&&(!p.expires_at||Date.parse(p.expires_at)>Date.now()+offset);
const scopeRight=s=>data?.permissions?.find(p=>p.scope===s&&(p.resource_id==='*'||reader()));
const allowed=s=>{const p=scopeRight(s);return !!p?.active&&(!p.expires_at||Date.parse(p.expires_at)>Date.now()+offset)};
const activeItem=x=>!x.expires_at||Date.parse(x.expires_at)>Date.now()+offset;
function error(e){return ({forbidden:'لا توجد صلاحية فعالة لهذا الإجراء .',invalid_file:'اختر ملفًا صالحًا من الأنواع المحددة لا يتجاوز ١٠ ميغابايت .',file_too_large:'تجاوز حجم الملف الحد المسموح .',expired:'انتهت مدة الإذن .',invalid_link:'هذا الرابط غير صالح للمشاركة .'}[e.message]||'تعذّر تنفيذ الطلب ؛ أعد المحاولة بعد التحقق من الاتصال .')}
async function call(action,extra={}){
 const token=auth.token,headers={'Authorization':'Bearer '+token};let body;
 if(extra instanceof FormData){extra.set('action',action);body=extra}else{headers['Content-Type']='application/json';body=JSON.stringify({action,...extra})}
 const res=await fetch(api,{method:'POST',headers,body,cache:'no-store'}),x=await res.json();
 if(token!==auth.token)throw Error('session_changed');if(!res.ok||!x.ok)throw Error(x.error||'unavailable');return x
}
const status=(p,isBase=false)=>p&&valid(p)?'<span class="da166-good">مفعّل</span><small> '+esc(dt(p.expires_at))+'</small>':p?.enabled?'<span class="da166-warn">منتهي</span>':'<span class="da166-off">غير ممنوح</span>';
function duration(base){return '<select data-da-duration aria-label="مدة الإذن">'+[[1,'ساعة'],[6,'٦ ساعات'],[24,'يوم واحد'],[48,'يومان'],[168,'أسبوع'],[720,'٣٠ يومًا'],[2160,'٩٠ يومًا'],[0,'مستمر حتى الإلغاء']].map(([v,t])=>'<option value="'+v+'"'+(v===(base?0:24)?' selected':'')+'>'+t+'</option>').join('')+'</select>'}
function controls(x,p,isBase=false){return '<div class="da166-controls" data-da-scope="'+esc(x.scope)+'" data-da-id="'+esc(x.resource_id)+'">'+duration(isBase)+'<button type="button" class="da166-primary" data-da-grant>'+ (valid(p)?'تجديد / تغيير المدة':'منح الإذن')+'</button><button type="button" data-da-revoke'+(!valid(p)?' disabled':'')+'>إلغاء الإذن</button></div>'}
function managerBody(){
 if(!data)return '<p class="da166-hint">اضغط تحديث الصلاحيات لتحميل السجلات الأصلية .</p>';
 const map=new Map(data.permissions.map(x=>[x.scope+':'+x.resource_id,x]));
 const base=scopes.map(s=>{const p=map.get(s+':*');return '<article class="da166-perm"><div><h4>'+esc(groups[s])+'</h4>'+status(p,true)+'</div>'+controls({scope:s,resource_id:'*'},p,true)+'</article>'}).join('');
 const items=data.items.filter(x=>!query||[x.title,x.detail,groups[x.scope]].join(' ').includes(query));
 return '<h4>١ . الصلاحيات الأساسية للمدير</h4><div class="da166-list">'+base+'</div><h4>٢ . الأذونات الخاصة حسب المستند أو السجل</h4><p>لا يطلع المدير على الملفات الخاصة إلا بعد اختيار الملف ومنح الإذن له .</p><label>بحث عن سجل أو مستند<input type="search" data-da-search value="'+esc(query)+'" placeholder="التحضير ، خطة ، فيديو ..."></label><div data-da-material-list class="da166-list">'+(items.length?items.map(x=>{const p=map.get(x.scope+':'+x.resource_id);return '<article class="da166-perm"><div><strong>'+esc(x.title)+'</strong><p>'+esc(groups[x.scope])+' — '+esc(x.detail)+'</p>'+status(p)+'</div>'+controls(x,p)+'</article>'}).join(''):'<p>لا توجد سجلات مطابقة .</p>')+'</div><h4>٣ . رفع مستند جديد للاطلاع الخاص</h4><form data-da-upload class="da166-upload"><label>عنوان المستند<input name="title" required maxlength="240" placeholder="مثال : شاهد تنفيذ الدرس"></label><label>ملف PDF أو صورة JPG / PNG / WebP أو فيديو MP4 / WebM (حتى ١٠ MB)<input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp,video/mp4,video/webm" required></label><input type="hidden" name="hours" value="0"><button class="da166-primary" type="submit">رفع الملف وحفظه بشكل خاص</button><p>بعد الرفع اختره في قائمة الأذونات وحدد مدة الاطلاع ؛ لا يُمنح الإذن تلقائيًا .</p></form><p class="da166-hint">الإذن لا يسمح بالتعديل أو الحذف . الروابط الخارجية تتبع صلاحيات موقعها الأصلي ؛ استخدم الملفات الخاصة عند الحاجة إلى تقييد مدة الوصول .</p>';
}
function tab(s,label){return '<button type="button" data-da-tab="'+s+'" aria-pressed="'+String(section===s)+'">'+label+'</button>'}
function schoolTable(rows){return '<div class="da166-table"><table><thead><tr><th>الشعبة</th><th>اسم الطالب</th><th>الرقم</th>'+fs.map(x=>'<th>'+x[1]+'</th>').join('')+'<th>الأعمال /٦٠</th><th>المجموع /١٠٠</th><th>المستوى المرحلي</th><th>A</th><th>الحالة</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.class_name)+'</td><th scope="row">'+esc(r.name)+'</th><td>'+n(r.serial_no)+'</td>'+fs.map(([k])=>'<td>'+n(r.marks[k])+'</td>').join('')+'<td>'+n(r.coursework)+(r.coursework_recorded&&!r.coursework_complete?' <small>جزئي</small>':'')+'</td><td>'+n(r.total)+'</td><td>'+(r.level?'<span class="da166-level" style="background:'+colors[r.level]+'">'+esc(r.level)+' · '+n(r.stage)+'٪</span>':'—')+'</td><td>'+n(r.a_indicator)+'</td><td>'+esc(({approved:'معتمد',draft:'مسودة',not_started:'غير مرصود'})[r.status]||r.status)+'</td></tr>').join('')+'</tbody></table></div>'}
function indicatorTable(rows){return '<div class="da166-table"><table><thead><tr><th>الشعبة</th><th>الرقم</th><th>اسم الطالب</th><th>صافي A /١٠٠</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.class_name)+'</td><td>'+n(r.serial_no)+'</td><th scope="row">'+esc(r.name)+'</th><td>'+n(r.a_indicator)+'</td></tr>').join('')+'</tbody></table></div>'}
function analytics(list){return list.map((r,i)=>'<article class="da166-chart"><h4>'+esc(r.class_name)+'</h4><div class="da166-metrics"><div><strong>'+n(r.count)+'</strong><span>طلاب</span></div><div><strong>'+n(r.recorded)+'</strong><span>مرصود مرحليًا</span></div><div><strong>'+n(r.complete)+'</strong><span>مكتمل من ١٠٠</span></div><div><strong>'+n(r.mean)+(r.mean==null?'':'٪')+'</strong><span>متوسط النسب المرحلية</span></div></div><div class="da166-bars">'+Object.entries(r.levels).map(([l,v])=>'<div><b>'+esc(l)+'</b><span class="da166-bar"><i style="width:'+ (r.recorded?100*v/r.recorded:0)+'%;background:'+colors[l]+'"></i></span><strong>'+n(v)+'</strong></div>').join('')+'</div><p>غير مرصود : '+n(r.unrecorded)+' — المعتمد المكتمل : '+n(r.approved)+'</p><h5>منحنى متوسط كل أداة تقويمية (%)</h5><canvas data-da-curve="'+i+'" width="900" height="250" aria-label="منحنى متوسط أدوات التقويم"></canvas><div class="da166-table"><table><thead><tr><th>الأداة</th>'+r.points.map(p=>'<th>'+esc(p.label)+'</th>').join('')+'</tr></thead><tbody><tr><th>المتوسط %</th>'+r.points.map(p=>'<td>'+n(p.mean)+'</td>').join('')+'</tr><tr><th>عدد المرصودين</th>'+r.points.map(p=>'<td>'+n(p.count)+'</td>').join('')+'</tr></tbody></table></div></article>').join('')||'<p>لا توجد بيانات للفصل المختار .</p>'}
function directorBody(){
 if(!data)return '<p class="da166-hint">يُجلب المحتوى المصرح به من الخادم .</p>';
 const available=(data.items||[]).filter(activeItem);
 const classes=[...new Set([...(data.grades||[]).map(r=>r.class_name),...(data.analytics||[]).map(r=>r.class_name),...(data.certificates||[]).map(r=>r.class_name)])];
 const filt=a=>a.filter(r=>klass==='all'||r.class_name===klass);
 const live=scopes.filter(allowed);
 if(section!=='files'&&!live.includes(section))section=live[0]||'files';
 let out='';
 if(section==='grades'&&allowed('grades')){
  const rows=filt(data.grades||[]), folding=window.AfaqDirectorFolds182;
  const report='<p>الدرجة غير المرصودة تظهر «—» ؛ لا يُحسب مجموع من ١٠٠ حتى تكتمل جميع المكونات .</p>'+folding.byClass(rows,'grades:'+term,schoolTable);
  const indicator='<p>صافي مؤشر المشاركة A من ١٠٠ (الموجبان مطروحًا منهما السالب) ؛ مستقل عن الدرجة الدراسية .</p>'+folding.byClass(rows,'indicator:'+term,indicatorTable);
  out=folding.fold('grades:root:'+term,'نتائج الطلاب — الدرجات الفعلية',report,rows.length)+folding.fold('indicator:root:'+term,'نتائج المشاركة — مؤشر A (+ / −)',indicator,rows.length);
 }
 if(section==='analytics'&&allowed('analytics'))out='<h4>المستويات والتحليل الوصفي</h4><p>النسب المرحلية تُحسب من الدرجات المرصودة فقط ، ويفصل المنحنى بين المكونات غير المرصودة ولا يعاملها كأصفار .</p>'+analytics(filt(data.analytics||[]));
 if(section==='certificates'&&allowed('certificates')){
  const list=filt(data.certificates||[]), folding=window.AfaqDirectorFolds182;
  const plus=list.filter(x=>String(x.category||'').includes('A+')),rest=list.filter(x=>!String(x.category||'').includes('A+'));
  const cards=items=>'<div class="da166-list">'+(items.length?items.map(x=>'<article class="da166-perm"><div><strong>'+esc(x.name)+'</strong><p>'+esc(x.class_name)+' — '+esc(x.category)+'</p></div><button data-da-cert="'+esc(x.id)+'" type="button">معاينة شهادة التقدير</button></article>').join(''):'<p>لا توجد شهادات مطابقة من لوحة الشرف .</p>')+'</div>';
  out='<h4>شهادات تقدير لوحة الشرف</h4><p>معاينة الشهادات من مدخلات لوحة الشرف المنشورة ذات الموافقة والمسندة للطلاب في شعب المعلم ؛ لا إصدار أو تعديل .</p>'+folding.fold('certificates:a-plus','نتائج التميز في A موجب (A+) وشهاداته',cards(plus),plus.length)+folding.fold('certificates:other','شهادات تقدير الطلاب الأخرى',cards(rest),rest.length);
 }
 if(section==='files')out='<h4>المستندات والتحاضير والصور والفيديوهات المسموح بها</h4><div class="da166-list">'+(available.length?available.map(x=>'<article class="da166-perm"><div><strong>'+esc(x.title)+'</strong><p>'+esc(groups[x.scope])+' — '+esc(x.detail)+'</p><small>الإذن : '+esc(dt(x.expires_at))+'</small></div><button type="button" data-da-open="'+esc(x.scope)+'" data-da-id="'+esc(x.resource_id)+'">اطلاع</button></article>').join(''):'<p>لم يمنح المعلم أو المشرف إذنًا لهذه المستندات بعد .</p>')+'</div>';
 return '<div class="da166-permissions">'+scopes.map(s=>'<span class="'+(allowed(s)?'da166-good':'da166-off')+'">'+esc(groups[s])+' : '+(allowed(s)?'مسموح':'غير متاح')+'</span>').join('')+'</div><div class="da166-top-controls"><label>الفصل<select data-da-term><option value="1"'+(term===1?' selected':'')+'>الأول</option><option value="2"'+(term===2?' selected':'')+'>الثاني</option></select></label><label>الشعبة<select data-da-class><option value="all">كل الشعب</option>'+classes.map(c=>'<option value="'+esc(c)+'"'+(klass===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label></div><nav class="da166-tabs">'+live.map(s=>tab(s,groups[s])).join('')+tab('files','المستندات المصرح بها')+(allowed('analytics')&&!window.AFAQ_ROLE_PREVIEW?'<button type="button" class="da166-primary" data-psych185 data-psych-term="'+term+'">التحليل السيكومتري للاختبار النهائي</button>':'')+'</nav><div data-da-view>'+out+'</div>';
}
function panel(){reset();return '<section class="da166" dir="rtl" data-da-panel><header><div><h2>'+(manager()?'مركز أذونات مدير المدرسة':'لوحة اطلاع مدير المدرسة')+'</h2><p>'+(manager()?'منح وتجديد وإلغاء الأذونات — نطاق معلم الرياضيات سعيد البريكي وشعبه المسندة .':'قراءة فقط — معلم الرياضيات سعيد البريكي ، العام الدراسي ٢٠٢٦/٢٠٢٧ .')+'</p></div><button type="button" data-da-refresh>'+ (busy?'جارٍ التحديث …':'تحديث الصلاحيات والبيانات')+'</button></header><p data-da-message role="status">'+esc(msg)+'</p><div data-da-body>'+ (manager()?managerBody():directorBody())+'</div></section>'}
function draw(root){if(!reader()||section!=='analytics')return;const list=(data?.analytics||[]).filter(r=>klass==='all'||r.class_name===klass);
 for(const c of root.querySelectorAll('[data-da-curve]')){const r=list[Number(c.dataset.daCurve)];if(!r)continue;const g=c.getContext('2d'),w=c.width,h=c.height,l=35,rim=25,t=15,b=35;g.clearRect(0,0,w,h);g.font='15px Tahoma';g.fillStyle='#536a76';g.strokeStyle='#d9e4e9';
 for(let v=0;v<=100;v+=25){const y=h-b-(h-b-t)*v/100;g.beginPath();g.moveTo(l,y);g.lineTo(w-rim,y);g.stroke();g.fillText(String(v),3,y+5)}
 let prev=null;g.strokeStyle='#156d87';g.fillStyle='#156d87';g.lineWidth=3;
 r.points.forEach((p,i)=>{const x=l+(w-rim-l)*i/Math.max(1,r.points.length-1);if(p.mean==null){prev=null;return}const y=h-b-(h-b-t)*p.mean/100;if(prev){g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(x,y);g.stroke()}g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();g.fillText(String(p.mean)+'%',x-15,Math.max(14,y-10));prev={x,y}});g.lineWidth=1;
 }}
function paint(){const r=document.querySelector('[data-da-panel]');if(!r||!(manager()||reader()))return;r.querySelector('[data-da-body]').innerHTML=manager()?managerBody():directorBody();r.querySelector('[data-da-message]').textContent=msg;r.querySelector('[data-da-refresh]').disabled=busy;draw(r)}
async function refresh(quiet=false){
 reset();if(busy||!(manager()||reader()))return;
 const mine=++gen,old=data;busy=true;if(!quiet){msg='جارٍ التحقق من الأذونات وتحميل البيانات …';if(reader())data=null;paint()}
 try{const x=await call(manager()?'manage':'view',{term});if(mine!==gen)return;data=x;offset=Date.parse(x.server_now)-Date.now();msg='آخر تحديث : '+dt(x.server_now);if(quiet&&modal?.open){const s=modal.dataset.rightScope,i=modal.dataset.rightId;const ok=s==='certificates'?allowed(s):(data.items||[]).some(x=>x.scope===s&&x.resource_id===i&&activeItem(x));if(!ok){modal.close();modal?.remove();modal=null}}}
 catch(e){if(mine!==gen)return;data=reader()?null:old;msg=error(e)}
 finally{if(mine===gen){busy=false;paint()}}
}
function dialog(content,scope,id=''){modal?.remove();const d=document.createElement('dialog');modal=d;d.className='da166-dialog';d.dataset.rightScope=scope;d.dataset.rightId=id;d.innerHTML='<div class="da166-dialog-top"><strong>اطلاع فقط</strong><button type="button" data-da-close>إغلاق</button></div>'+content;document.body.append(d);d.querySelector('[data-da-close]').onclick=()=>{d.close();d.remove();modal=null};d.addEventListener('close',()=>{d.remove();if(modal===d)modal=null});d.showModal()}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest?.('[data-da-refresh],[data-da-grant],[data-da-revoke],[data-da-tab],[data-da-cert],[data-da-open]');if(!b||!b.closest('[data-da-panel]')||!(manager()||reader()))return;
 if(b.hasAttribute('data-da-refresh')){void refresh();return}
 if(b.hasAttribute('data-da-tab')&&reader()){section=b.dataset.daTab;paint();return}
 if(b.hasAttribute('data-da-cert')&&reader()&&allowed('certificates')){const c=(data?.certificates||[]).find(x=>String(x.id)===b.dataset.daCert);if(!c)return;dialog('<div class="da166-certificate"><img src="assets/afaq-math-mark.svg?v=153" alt="شعار آفاق"><h3>أكاديمية آفاق التعليمية الشاملة</h3><p>مدرسة الحسين بن علي للتعليم الأساسي</p><h2>شهادة تقدير</h2><p>تقديرًا للطالب</p><strong>'+esc(c.name)+'</strong><p>'+esc(c.class_name)+' — '+esc(c.category)+'</p><p>'+esc(c.achievement)+'</p><div>إعداد وإشراف الأستاذ سعيد بن جمعة البريكي</div><small>معاينة من سجل لوحة الشرف ؛ ليست إصدارًا جديدًا .</small></div>','certificates');return}
 if(b.hasAttribute('data-da-open')&&reader()){
  const item=(data?.items||[]).find(x=>x.scope===b.dataset.daOpen&&x.resource_id===b.dataset.daId);if(!item||!activeItem(item))return;
  let win=null;if(item.scope!=='record'){win=window.open('','_blank');if(!win){alert('اسمح بفتح نافذة جديدة .');return}win.opener=null;win.document.body.textContent='جارٍ التحقق من الإذن …'}
  try{const x=await call('open',{scope:item.scope,resource_id:item.resource_id});if(x.url&&win){if(new URL(x.url).protocol!=='https:')throw Error();win.location.replace(x.url)}else if(x.record){const r=x.record;dialog('<div class="da166-record"><h2>'+esc(r.title)+'</h2><p>'+esc([r.unit,r.lesson].filter(Boolean).join(' — '))+'</p>'+r.details.map(x=>'<section><h4>'+esc(x.label)+'</h4><p>'+esc(x.value)+'</p></section>').join('')+'</div>',item.scope,item.resource_id)}else throw Error()}catch(e){win?.close();alert(error(e))}return;
 }
 if(!manager()||busy)return;
 const control=b.closest('[data-da-scope]');if(!control)return;
 const enabled=b.hasAttribute('data-da-grant'),hours=Number(control.querySelector('[data-da-duration]').value),scope=control.dataset.daScope,id=control.dataset.daId;
 if(enabled&&!confirm('منح مدير المدرسة إذن الاطلاع فقط '+(hours===0?'حتى الإلغاء':'لمدة '+hours+' ساعة')+' ؟ تأكد من أن المحتوى مصرح بمشاركته .'))return;
 b.disabled=true;try{await call('grant',{scope,resource_id:id,enabled,hours});await refresh()}catch(e){alert(error(e));b.disabled=false}
});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.closest?.('[data-da-panel]'))return;if(t.matches('[data-da-term]')){term=Number(t.value);void refresh()}else if(t.matches('[data-da-class]')){klass=t.value;paint()}else if(t.matches('[data-da-search]')){query=t.value.trim();paint()}});
document.addEventListener('submit',async ev=>{const f=ev.target;if(!f.matches?.('[data-da-upload]'))return;ev.preventDefault();if(!manager()||busy)return;const d=new FormData(f),file=d.get('file'),b=f.querySelector('button[type=submit]');if(!file?.size||file.size>10485760){alert('اختر ملفًا لا يتجاوز ١٠ ميغابايت .');return}b.disabled=true;b.textContent='جارٍ الرفع …';try{await call('upload',d);await refresh();msg='تم رفع الملف بشكل خاص ؛ اختره وحدد إذن المدير .';paint()}catch(e){alert(error(e));b.disabled=false;b.textContent='رفع الملف وحفظه بشكل خاص'}});
const old=staffPanel;
staffPanel=function(...args){reset();if(reader()&&['official_register','class_results','companion_register','study_reports','lesson_preparation','staff_hub','work_library'].includes(auth.section))return '<button type="button" class="outline" data-tab="overview">العودة إلى لوحة المدير</button>'+panel();const root=old.apply(this,args);if((manager()||reader())&&auth.section==='overview')return panel()+root;return root};
const oldRender=render;render=function(...args){reset();const out=oldRender.apply(this,args);const el=document.querySelector('[data-da-panel]');if(el){draw(el);if(new URLSearchParams(location.search).get('director_permissions')==='1'&&!window.__da166Jump){window.__da166Jump=true;setTimeout(()=>document.querySelector('[data-da-panel]')?.scrollIntoView({block:'start'}),0)}if(!data&&!busy&&!msg)Promise.resolve().then(()=>refresh())}return out};
setInterval(()=>{reset();if(reader()&&document.querySelector('[data-da-panel]')&&!document.hidden&&!busy)void refresh(true)},20000);
document.addEventListener('visibilitychange',()=>{reset();if(reader()&&!document.hidden&&document.querySelector('[data-da-panel]'))void refresh(true)});
if(typeof state!=='undefined'&&state.page==='dashboard'&&(manager()||reader()))render();
})();