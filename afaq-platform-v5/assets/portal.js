/* أكاديمية آفاق التعليمية الشاملة — الإصدار المتصل v2. لا تُدرج رموز السر أو مفاتيح الإدارة في هذا الملف. */
'use strict';
/* V172: storage access may be denied by browser privacy settings. Keep credentials only in this document's memory when denied. */
window.AFAQ_STORAGE ||= (()=>{const make=name=>{const memory=new Map();let native=null;try{native=window[name];native?.getItem('__afaq_storage_probe__')}catch{native=null}return Object.freeze({getItem(key){key=String(key);if(memory.has(key))return memory.get(key);try{return native?.getItem(key)??null}catch{return null}},setItem(key,value){key=String(key);value=String(value);try{if(native){native.setItem(key,value);memory.delete(key);return true}}catch{}memory.set(key,value);return false},removeItem(key){key=String(key);try{native?.removeItem(key)}catch{}memory.set(key,null)}})};return Object.freeze({session:make('sessionStorage'),local:make('localStorage')})})();

const API_BASE='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-platform-api';
const COMPETITION_API='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-contest-v2';
const AFAQ_TEACHER_MODE=new URLSearchParams(location.search).get('teacher')==='1';
const AFAQ_SESSION_KEY=AFAQ_TEACHER_MODE?'afaq_teacher_v79_token':'afaq_access_token_v2';
const auth={token:window.AFAQ_STORAGE.session.getItem(AFAQ_SESSION_KEY)||'',user:null,profile:null,contestReport:null,contestStaff:null,stats:null,students:[],roster:[],content:[],messages:[],selectedStudent:'',section:'overview',busy:false,error:'',message:''};
const staffRoles=['supervisor','supervisor_assistant','director','deputy','it_viewer','teacher'];
const roleLabel={teacher:'المعلم سعيد البريكي — 1MA4',supervisor:'المشرف الرئيسي',supervisor_assistant:'المشرف المساعد',it_viewer:'مشرف تقنية المعلومات — عرض فقط',director:'مدير المدرسة',deputy:'مساعد المدير',student:'طالب',demo:'حساب رمزي'};
const kindLabel={lesson:'درس',activity:'نشاط',worksheet:'تمرين',short1:'الاختبار القصير الأول',short2:'الاختبار القصير الثاني',final:'اختبار نهائي',project:'مشروع',library:'المكتبة',initiative:'مبادرة',game:'لعبة',contest:'مسابقة متنوعة',announcement:'إعلان',excellence:'طالب مجيد',parent:'ولي أمر مساهم',staff:'كادر أكاديمي'};
const noteTemplates={positive:['متميز علميًا وسلوكيًا','يشارك بفاعلية ويحترم زملاءه','يُنجز الواجبات والأنشطة بانتظام','يبادر بمساعدة زملائه في التعلم'],needs_improvement:['التحدث أثناء الشرح','عدم إكمال الدفتر','عدم الانضباط السلوكي','الأكل أو الشرب داخل الحصة دون إذن','رمي المخلفات في المدرسة أو الصف','عدم الاهتمام بالنظافة العامة'],academic:['يحتاج إلى تعزيز المهارات الأساسية','تحسن ملحوظ في فهم المفاهيم','يحتاج إلى تدريبات إضافية في حل المسائل'],behavior:['إيجابي ومتعاون في الحصة','يحتاج إلى متابعة قواعد الصف']};
const e=v=>escapeHtml(v??'');
function scoreView(p){const s=p?.scores||{};const plus=Number(s.plus_points||0),minus=Number(s.minus_points||0);const challenge=Math.max(0,Math.min(50,plus-minus));const oral=Number(s.oral_score||0),written=Number(s.written_score||0),homework=Number(s.homework_score||0);return {plus,minus,challenge,oral,written,homework,total:challenge+oral+written+homework}};
async function api(action,payload={}){const response=await fetch(API_BASE,{method:'POST',headers:{'Content-Type':'application/json',...(auth.token?{Authorization:'Bearer '+auth.token}:{})},body:JSON.stringify({action,...payload}),cache:'no-store'});let x;try{x=await response.json()}catch{throw Error('تعذر الاتصال بخادم المنصة')};if(!response.ok||!x.ok){if(response.status===401&&action!=='login'){auth.token='';auth.user=null;window.AFAQ_STORAGE.session.removeItem(AFAQ_SESSION_KEY)}throw Error(x.error==='weekly_limit'?`بلغت الحد الأسبوعي المسموح (${x.limit||3} مرات).`:({invalid_credentials:'بيانات الدخول غير صحيحة'+(action==='login'&&payload.role==='student'&&Number.isInteger(x.attempts_left)?' . المحاولات المتبقية : '+x.attempts_left:''),temporarily_locked:'تم إيقاف المحاولات مؤقتًا لحماية الحساب .'+(Number(x.retry_after)>0?' حاول بعد '+(Number(x.retry_after)<60?x.retry_after+' ثانية':Math.ceil(Number(x.retry_after)/60)+' دقيقة تقريبًا')+' .':''),retry_login:'تزامنت عدة محاولات . أعد المحاولة بعد لحظات .',invalid_new_pin:'الرقم السري الجديد يجب أن يتكوّن من أربعة أرقام',invalid_student_target:'حدد طالبًا أو شعبة صحيحة',student_not_found:'الحساب غير موجود أو غير مفعّل',forbidden:'هذه الوظيفة غير متاحة لصلاحياتك',demo_read_only:'الحسابات الرمزية للعرض والتدريب فقط',unauthorized:'انتهت الجلسة؛ سجل دخولك مجددًا',invalid_score:'الدرجات المدخلة غير صحيحة',invalid_current_pin:'رقم المشرف الحالي غير صحيح',invalid_content:'بيانات المورد غير صحيحة',invalid_note:'الملاحظة غير صحيحة'})[x.error]||'تعذر تنفيذ الطلب: '+(x.error||response.status))};return x}
async function contestApi(action,payload={}){const response=await fetch(COMPETITION_API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.token},body:JSON.stringify({action,...payload}),cache:'no-store'});const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'تعذر جلب النتائج');return data}
const canEdit=()=>['supervisor','supervisor_assistant','teacher'].includes(auth.user?.role);
const isAdmin=()=>auth.user?.role==='supervisor';
const isStaff=()=>staffRoles.includes(auth.user?.role);
const getRole=()=>auth.user?.role||'guest';
/* V104: one account choice and only the fields required for that role. */
let loginUiPreviousRole='';
function afaqStudentClassField(){
 const role=document.getElementById('loginRole'),input=document.getElementById('loginUser'),wrap=document.getElementById('loginClassWrap'),cls=document.getElementById('loginClass');
 if(!role||!input||!wrap||!cls)return;
 const student=role.value==='student',serial=student&&/^[0-9٠-٩۰-۹]{1,2}$/.test(input.value.trim());
 wrap.hidden=!serial;
 if(!serial)cls.value='';
 const help=document.getElementById('loginStudentHelp');if(help)help.hidden=!student;
}
function loginUi(){
 const r=document.getElementById('loginRole').value;
 const input=document.getElementById('loginUser'),lbl=document.getElementById('loginUserLabel');
 const password=document.getElementById('loginPass'),status=document.getElementById('loginStatus');
 const fixed=['supervisor','supervisor_assistant','director','deputy'].includes(r);
 const changed=loginUiPreviousRole!==r;
 if(changed){input.value='';password.value='';status.textContent='';loginUiPreviousRole=r;}
 document.getElementById('loginGradeWrap').hidden=r!=='demo';
 afaqStudentClassField();
 const grade=document.getElementById('loginGrade');
 [...grade.options].forEach(o=>{o.hidden=r==='demo'&&o.value==='6';o.disabled=r==='demo'&&o.value==='6';});
 if(r==='demo'&&!['5','7','8'].includes(grade.value))grade.value='5';
 document.getElementById('loginUserWrap').hidden=fixed;
 input.disabled=fixed;input.inputMode='text';input.autocomplete='section-afaq-'+r.replaceAll('_','-')+' username';
 password.autocomplete='section-afaq-'+r.replaceAll('_','-')+' current-password';
 if(fixed){input.value=r==='supervisor'?'':r;}
 else{
  lbl.textContent=r==='it_viewer'?'اسم مستخدم تقنية المعلومات':r==='teacher'?'اسم المستخدم للمعلم':'اسم المستخدم';
  input.placeholder=r==='it_viewer'?'IT01 أو IT02 أو IT03':r==='student'?'أدخل اسم المستخدم الخاص بك':'أدخل اسم المستخدم';
 }
}
function selectEntryGate(gate){
 if(AFAQ_TEACHER_MODE){location.href='teacher.html';return;}
 const groups={
  all:{roles:['student','teacher','demo','supervisor','supervisor_assistant','it_viewer','director','deputy'],start:'student',title:'تسجيل الدخول'},
  student:{roles:['student'],start:'student',title:'دخول الطالب — الصف السادس'},
  student_security:{roles:['supervisor'],start:'supervisor',title:'إدارة كلمات مرور الطلاب — دخول المشرف الرئيسي'},
  teacher:{roles:['teacher'],start:'teacher',title:'دخول المعلم'},
  other_students:{roles:['demo'],start:'demo',title:'دخول طلاب الصفوف الأخرى'},
  supervision:{roles:['supervisor','supervisor_assistant','it_viewer'],start:'supervisor',title:'دخول المشرفين'},
  management:{roles:['director','deputy'],start:'director',title:'دخول إدارة مدرسة الحسين بن علي'}
 };
 const dialog=document.getElementById('authDialog');
 if(gate==='guest'){if(dialog?.open)dialog.close();route('home');return;}
 const options=groups[gate];if(!options)return;
 const roleSelect=document.getElementById('loginRole');if(!roleSelect)return;
 Array.from(roleSelect.options).forEach(o=>{o.hidden=!options.roles.includes(o.value);o.disabled=!options.roles.includes(o.value)});
 roleSelect.value=options.start;
 roleSelect.hidden=options.roles.length===1;
 const caption=document.getElementById('loginGroupCaption');caption.hidden=options.roles.length===1;caption.textContent='نوع الحساب';
 document.getElementById('loginDialogTitle').textContent=options.title;
 document.getElementById('loginChangeGate').hidden=true;
 loginUi();document.getElementById('loginClass').value='';afaqStudentClassField();document.getElementById('loginPass').value='';document.getElementById('loginStatus').textContent='';
 if(!dialog.open)dialog.showModal();
 const user=document.getElementById('loginUser');if(!user.disabled)user.focus();else if(!roleSelect.hidden)roleSelect.focus();else document.getElementById('loginPass').focus();
}
/* V105: teachers authenticate with the same existing teacher service and isolated session as teacher.html. */
let teacherLoginBusy=false;
async function loginTeacherFromDialog(username,pin){
 if(teacherLoginBusy)return;
 const status=document.getElementById('loginStatus'),button=document.getElementById('demoBtn');
 const dialog=document.getElementById('authDialog'),role=document.getElementById('loginRole');
 if(!username||!pin){status.textContent='أدخل اسم المستخدم والرقم السري.';return}
 teacherLoginBusy=true;button.disabled=true;status.textContent='جارٍ التحقق من الحساب...';
 try{
  const response=await fetch('https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-owner-teacher-v79',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',username,pin}),cache:'no-store'});
  const x=await response.json();
  if(!response.ok||!x.ok||!x.token){
   const errors={invalid_credentials:'بيانات الدخول غير صحيحة.',temporarily_locked:'توقف الدخول مؤقتًا لحماية الحساب.',account_inactive:'حساب المعلم غير مفعّل.',change_pin_required:'يجب تغيير الرقم السري المؤقت.'};
   let message=errors[x.error]||'تعذر تسجيل دخول المعلم.';
   if(x.error==='invalid_credentials'&&Number.isInteger(x.attempts_left))message+=' المحاولات المتبقية: '+x.attempts_left+'.';
   if(x.error==='temporarily_locked'&&Number(x.retry_after)>0)message+=' حاول بعد '+Math.ceil(Number(x.retry_after)/60)+' دقيقة تقريبًا.';
   throw Error(message);
  }
  if(!dialog.open||role.value!=='teacher')return;
  const persisted=window.AFAQ_STORAGE.session.setItem('afaq_teacher_v79_token',x.token);
  document.getElementById('loginPass').value='';
  if(persisted){location.assign(x.must_change?'teacher.html?settings=1':'./?teacher=1#dashboard');return;}
  if(x.must_change){status.textContent='يمنع المتصفح حفظ الجلسة . افتح صفحة المعلم لتغيير كلمة المرور المؤقتة.';return;}
  // In-memory session for this document only; never place credentials in the URL or another storage type.
  auth.token=x.token;
  const me=await api('me');auth.user=me.user;
  if(auth.user?.role!=='teacher'){auth.token='';auth.user=null;throw Error('تعذّر التحقق من حساب المعلم .');}
  dialog.close();auth.section='overview';await reloadDashboard();document.getElementById('accountBtn').textContent='حسابي • '+(roleLabel[auth.user.role]||'المعلم');route('dashboard');
 }catch(err){if(dialog.open&&role.value==='teacher')status.textContent=err.message||'تعذر الاتصال بخادم المعلم.';}
 finally{teacherLoginBusy=false;button.disabled=false;}
}
let v121LoginBusy=false;
async function doLogin(){
 const r=document.getElementById('loginRole').value,status=document.getElementById('loginStatus'),button=document.getElementById('demoBtn');
 const pin=document.getElementById('loginPass').value,user=document.getElementById('loginUser').value.trim();
 if(r==='teacher')return loginTeacherFromDialog(user,pin);if(v121LoginBusy)return;
 afaqStudentClassField();const grade=+document.getElementById('loginGrade').value,cls=document.getElementById('loginClass').value;
 if(r==='student'){
  if(!user){status.textContent='أدخل اسم دخول الطالب أو رقمه التسلسلي .';return;}
  if(/^[0-9٠-٩۰-۹]{1,2}$/.test(user)&&!cls){status.textContent='اختر الشعبة عند استخدام الرقم التسلسلي .';return;}
  if(!/^[0-9٠-٩۰-۹]{4}$/.test(pin)){status.textContent='أدخل الرقم السري للطالب (أربعة أرقام) .';return;}
 }
 v121LoginBusy=true;button.disabled=true;status.textContent='جارٍ التحقق من الحساب...';
 try{
  const username=r==='supervisor'?'':['supervisor_assistant','director','deputy'].includes(r)?r:user;
  const x=await api('login',{role:r,username,pin,grade:r==='student'?6:grade,...(r==='student'?{class_name:cls}:{})});
  auth.token=x.token;auth.user=x.user;window.AFAQ_STORAGE.session.setItem(AFAQ_SESSION_KEY,auth.token);document.getElementById('loginPass').value='';
  document.getElementById('authDialog').close();auth.section='overview';await reloadDashboard();document.getElementById('accountBtn').textContent='حسابي • '+(roleLabel[auth.user.role]||'مستخدم');route('dashboard');
 }catch(err){status.textContent=err.message}finally{v121LoginBusy=false;button.disabled=false}
}
async function reloadDashboard(){if(!auth.user)return;auth.error='';try{
 if(auth.user.role==='it_viewer'){
  const x=await api('it_overview');
  auth.itOverview=x;auth.stats={total_students:x.summary.students,summary:x.summary.classes};
  auth.roster=x.students||[];auth.content=[];auth.students=[];auth.contestStaff=[];
  auth.profile=null;render();return;
 }
 if(isStaff()){let [dash,content,roster]=await Promise.all([api('dashboard'),api('content_list'),api('public_roster')]);auth.stats=dash;auth.content=content.items||[];auth.roster=roster.students||[];auth.contestStaff=null;try{if(auth.user.role!=='teacher')auth.contestStaff=(await contestApi('staff_results')).students||[]}catch(err){console.warn('تعذر جلب نتائج المسابقة للموظفين',err.message)}if(canEdit()){const s=await api('students');auth.students=s.students||[]}if(isAdmin()){const m=await api('messages');auth.messages=m.messages||[]}}else{const p=await api('profile');auth.profile=p.profile;auth.contestReport=null;if(auth.user.role==='student'){try{auth.contestReport=(await contestApi('my_results')).report}catch(err){console.warn('تعذر جلب نتائج المسابقة الجديدة',err.message)}}}}catch(err){auth.error=err.message}render()}
async function publicContent(){try{const x=await api('public_content');auth.publicItems=x.items||[];if(['grade','library','initiatives','games','stars','parents','faculty','learning'].includes(state.page))render()}catch(err){console.warn('تعذر تحميل المواد المنشورة',err.message)}}
function infoMessage(){return `<div class="notice" role="status">${e(auth.error||auth.message)}</div>`}
function scoreTiles(s){return `<div class="scoregrid"><div class="scorebox"><b dir="ltr">${s.challenge} / 50</b><small>A+ (${s.plus}) − A− (${s.minus})</small></div><div class="scorebox"><b dir="ltr">${s.oral} / 20</b><small>التقييم الشفوي</small></div><div class="scorebox"><b dir="ltr">${s.written} / 20</b><small>التقييم الكتابي</small></div><div class="scorebox"><b dir="ltr">${s.homework} / 10</b><small>الواجبات</small></div><div class="scorebox"><b dir="ltr">${s.total} / 100</b><small>المجموع الحالي</small></div></div>`}
function competitionView(p){
 const r=auth.contestReport;
 const head='<div class="panel afaq-progress-panel"><h3>🏆 مسابقة نجوم آفاق الرياضيات — تقدمي</h3>';
 if(auth.user?.role==='student'&&!auth.user.pin_changed)return head+
 '<p style="color:#8c4e1a;font-weight:850">🔒 يجب تغيير الرقم السري الأولي بنفسك لتفعيل دخول مسابقة نجوم آفاق الرياضيات. جميع الدروس والمكتبة والأنشطة الأخرى متاحة لك.</p>'+
 '<p>انتقل إلى نموذج «تغيير الرقم السري الخاص بي» في هذه الصفحة، ثم احفظ رقمًا جديدًا من أربعة أرقام.</p></div>';
 if(!r){
  return head+'<p>لا توجد نتائج رسمية بعد؛ تستطيع التدرب دون احتساب أي محاولة.</p><a class="primary" href="competition.html">الدخول إلى بوابة المسابقة المستقلة</a></div>';
 }
 const total=Number(r.total||0),needed=Math.max(0,Number(r.points_needed??(350-total)));
 const finished=Number(r.completed_units??(r.parts||[]).filter(x=>x.finished).length);
 const remaining=Number(r.attempts_remaining??(r.parts||[]).reduce((sum,x)=>sum+Number(x.attempts_remaining||0),0));
 const metrics='<div class="afaq-progress-grid">'+
   '<div><strong>'+e(total)+' / ٤٠٠</strong><small>نتيجتي الرسمية الحالية</small></div>'+
   '<div><strong>'+e(finished)+' / ٤</strong><small>الوحدات المنجزة</small></div>'+
   '<div><strong>'+e(remaining)+'</strong><small>المحاولات المتبقية</small></div>'+
   '<div><strong>'+e(needed)+'</strong><small>نقطة مطلوبة للوصول إلى ٣٥٠</small></div></div>';
 const percent=Math.max(0,Math.min(100,Math.round(total/400*100)));
 const track='<div class="afaq-progress-track"><span style="width:'+percent+'%"></span></div>';
 const description=Boolean(r.qualified)?
   '🏅 تهانينا! اكتملت الوحدات الأربع وتحققت درجة التأهل.':
   needed===0?'بلغت ٣٥٠ نقطة؛ أكمل الوحدات المتبقية حتى يتحقق شرط إتمام المسابقة.':
   'للتأهل تحتاج إلى مجموع ٣٥٠ نقطة فأكثر من أصل ٤٠٠، بعد إكمال الوحدات الأربع.';
 const units='<div class="afaq-unit-progress">'+(r.parts||[]).map(x=>{
  const attempts=Number(x.attempts_remaining||0);
  return '<div><b>الوحدة '+e(x.section)+(x.finished?' ✓':'')+'</b><span>أفضل نتيجة: '+e(x.best??'لم تبدأ')+' / ١٠٠</span><small>المحاولات الباقية: '+e(attempts)+' من ٢</small></div>';
 }).join('')+'</div>';
 const newer=head+metrics+track+'<p>'+description+'</p>'+units+
   '<a href="competition.html" class="primary">🏆 فتح بوابة نجوم آفاق الرياضيات</a></div>';
 const legacy=p?.competition?'<div class="panel"><h3>سجل الألعاب التعليمية السابقة</h3><p>مجموع الألعاب السابقة: '+e(p.competition.total)+' / '+e(p.competition.max)+'. هذه الألعاب مستقلة عن نتيجة مسابقة النجوم الجديدة.</p></div>':'';
 return newer+legacy;
}
function studentPinPanel(){
 return '<details class="panel student-self-pin"'+(auth.user?.pin_changed?'':' open')+'><summary>🔑 تغيير الرقم السري الخاص بي '+(auth.user?.pin_changed?'✓ مكتمل':'— مطلوب لدخول المسابقة')+'</summary>'+
 '<p>إذا كان لديك الرقم السري الأولي لحسابك، فادخل به إلى المنصة، ثم غيّره هنا بنفسك إلى رقم جديد من ٤ أرقام. لا يمكن عرض الرقم السري القديم أو استرجاعه من الخادم.</p>'+
 '<form id="portalStudentPinForm" class="student-pin-form">'+
 '<label>رقمك السري الحالي<input type="password" autocomplete="current-password" id="portalPinCurrent" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" required></label>'+
 '<label>الرقم الجديد<input type="password" autocomplete="new-password" id="portalPinNext" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" required></label>'+
 '<label>تأكيد الرقم الجديد<input type="password" autocomplete="new-password" id="portalPinConfirm" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" required></label>'+
 '<button type="submit" class="primary">حفظ الرقم الجديد</button></form>'+
 '<p id="portalPinStatus" role="status" class="muted"></p></details>';
}
function personalPanel(p){if(!p)return `<div class="panel">لم تُحمَّل بيانات الحساب. ${infoMessage()}</div>`;return `<div class="dashboard-banner"><div><h2>أهلًا ${e(p.student?.full_name||p.student?.display_name||'بك')}</h2><p>${e(p.student?.class_name||'حساب تجريبي')} ${p.student?.serial_no?'• رقمك في الشعبة: '+e(p.student.serial_no):''} ${p.demo?'— حساب رمزي للعرض والتدريب؛ لا تُعتمد منه نتائج فردية':''}</p></div><button class="outline" id="portalLogout">تسجيل الخروج</button></div>${p.demo?`<div class="notice">الحسابان ١٠٠٠ و٢٠٠٠ مخصصان للتجربة للصفوف الخامس والسابع والثامن؛ لا يشكلان سجلًا فرديًا لطالب بعينه.</div>`:
'<div class="panel afaq-student-identity"><h3>📋 بطاقة بيانات حسابي — تظهر لصاحب الحساب فقط</h3>'+
'<p>الاسم: <strong>'+e(p.student?.full_name||p.student?.display_name||'')+'</strong> • الشعبة: <strong>'+e(p.student?.class_name||'')+'</strong> • رقمي في الشعبة: <strong>'+e(p.student?.serial_no||'')+'</strong></p>'+
'<p>حالة الرقم السري: <strong>'+(auth.user?.pin_changed?'تم تغيير الرقم السري ✓':'الرقم الأولي لم يُغيَّر بعد')+'</strong>. لا تعرض المنصة كلمات مرور الطلاب ولا بيانات زملائهم.</p></div>'+(p.scores?scoreTiles(scoreView(p)):'<div class="notice">تظهر الدرجات الفعلية المحفوظة في لوحة «نتائجي في الرياضيات» أعلاه مع حالة الاعتماد .</div>')}${competitionView(p)}${p.demo?'':studentPinPanel()}<div id="studyStudentDashboard"></div><div class="panel"><h3>الملاحظات التربوية المنشورة لك</h3>${p.notes?.length?p.notes.map(n=>`<p><span class="tag">${e(n.category)}</span> ${e(n.note)} <small>${e((n.created_at||'').slice(0,10))}</small></p>`).join(''):'<p class="muted">لا توجد ملاحظات منشورة حتى الآن.</p>'}</div><div class="toolbar"><button class="primary" data-route="learning">الدروس والأنشطة</button>${auth.user?.role==='student'&&!auth.user?.pin_changed?'<span class="outline" aria-label="المسابقة مغلقة حتى تغيير الرقم السري">🔒 مسابقة نجوم آفاق — غيّر الرقم السري أولًا</span>':'<a class="outline" href="competition.html">مسابقة نجوم آفاق</a>'}<button class="soft" data-route="library">مكتبة الرياضيات</button></div>`}
const staffMenu=[['overview','الملخص العام'],['students','الطلاب والدرجات'],['content','الموارد والاختبارات'],['messages','المراسلات'],['security','الحسابات والصلاحيات']];
function staffPanel(){const role=auth.user.role,sections=staffMenu.filter(([key])=>isAdmin()||key==='overview'||key==='content'||canEdit()&&key==='students');return `<div class="dashboard-banner"><div><h2>${e(roleLabel[role])}</h2><p>لوحة حقيقية متصلة بقاعدة البيانات — الصلاحيات تُتحقق منها على الخادم</p></div><button class="outline" id="portalLogout">خروج آمن</button></div><div class="chips">${sections.map(([k,label])=>`<button class="chip ${auth.section===k?'sel':''}" data-tab="${k}">${label}</button>`).join('')}</div>${auth.error||auth.message?infoMessage():''}${auth.section==='overview'?staffOverview():auth.section==='students'&&canEdit()?studentAdmin():auth.section==='content'?contentAdmin():auth.section==='messages'&&isAdmin()?messagesAdmin():auth.section==='security'&&isAdmin()?securityAdmin():'<div class="notice">هذا القسم غير متاح لحسابك.</div>'}`}
function staffContestView(){
 const students=auth.contestStaff;if(!students)return '<div class="panel"><h3>نتائج مسابقة نجوم آفاق</h3><p>لا يمكن عرض النتائج في الوقت الحالي. افتح بوابة المسابقة لعرضها عند توفر الاتصال.</p></div>';
 const detail=['supervisor','supervisor_assistant','teacher'].includes(auth.user?.role);
 const list=[...students].sort((a,b)=>(b.total||0)-(a.total||0));
 const count=list.filter(x=>x.qualified).length;
 return '<div class="panel"><h3>🏆 نتائج مسابقة نجوم آفاق الرياضيات</h3>'+
 '<p>عدد الطلاب المتأهلين بعد إكمال الوحدات وتحقيق ٣٥٠ نقطة: <strong>'+e(count)+'</strong> — تُحتسب أفضل نتيجة من محاولتين في كل وحدة.</p>'+
 '<div style="overflow:auto;max-height:420px"><table class="contest-admin-table"><thead><tr><th>الطالب</th><th>الرقم داخل الشعبة</th><th>النتيجة</th><th>الوحدات الأربع</th><th>الحالة</th>'+(detail?'<th>الرقم الأصلي</th>':'')+'</tr></thead><tbody>'+
 list.map(x=>'<tr><td>'+e(x.full_name)+'</td><td>'+e(x.class_name)+' / '+e(x.serial_no)+'</td><td>'+e(x.total)+' / ٤٠٠</td><td>'+x.parts.map(p=>e(p.best??'—')).join(' | ')+'</td><td>'+(x.qualified?'متأهل':'جارٍ استكمال الوحدات')+'</td>'+(detail?'<td>'+e(x.student_id||'')+'</td>':'')+'</tr>').join('')+'</tbody></table></div>'+
 '<p><a class="primary" href="competition.html">فتح لوحة مسابقة نجوم آفاق</a></p></div>';
}
function staffOverview(){const s=auth.stats;const rosterMarkup=(auth.roster||[]).map(x=>'<div class="admin-row" data-roster-row="'+e(x.class_name+' '+x.serial_no+' '+(x.full_name||x.display_name||''))+'"><strong>'+e(x.class_name)+' — رقم '+e(x.serial_no)+' — '+e(x.full_name||x.display_name||'')+'</strong><span>التقييم: '+(x.total==null?'لم يرصد':e(x.total)+'/١٠٠')+'</span></div>').join('');return `<div class="scoregrid"><div class="scorebox"><b>${s?.total_students??'—'}</b><small>طلاب السادس المسجلون</small></div><div class="scorebox"><b>${auth.content.filter(x=>x.published).length}</b><small>مواد منشورة</small></div><div class="scorebox"><b>${auth.content.length}</b><small>إجمالي مواد الإدارة</small></div>${s?.budget?`<div class="scorebox"><b>${s.budget.used} / ${s.budget.limit}</b><small>تسجيل الدخول هذا الأسبوع</small></div>`:''}</div><div class="panel"><h3>نتائج الطلاب العامة</h3>${(s?.summary||[]).map(x=>`<div class="admin-row"><strong>${e(x.class_name)}</strong><span>${x.count} طالبًا، ${x.graded} تقييمًا، المتوسط ${x.average??'—'}/١٠٠</span></div>`).join('')||'<p>لا توجد إحصاءات منشورة</p>'}<p class="muted">للمدير ومساعده الاطلاع على المؤشرات العامة دون الوصول إلى الملاحظات الخاصة بالطلاب أو تعديلها.</p></div>${staffContestView()}<div id="studyStaffDashboard"></div><div class="panel"><h3>الطلاب حسب الرقم داخل كل شعبة</h3><p class="muted">يعاد الترقيم من ١ في كل شعبة؛ الأرقام الأصلية متاحة للمشرف ومساعده فقط.</p><label>بحث بالاسم أو الرقم أو الشعبة</label><input id="rosterFilter" autocomplete="off" placeholder="مثال: السادس / ٥ أو ١٠"><div id="rosterRows" style="max-height:360px;overflow-y:auto">${rosterMarkup}</div></div><div class="panel"><h3>موارد المكتبة المسموح بعرضها</h3>${auth.content.filter(x=>x.published).slice(0,8).map(x=>`<div class="admin-row"><b>${e(x.title)}</b><span>${e(kindLabel[x.kind]||x.kind)}</span></div>`).join('')||'<p class="muted">المكتبة الرئيسية متاحة من شريط التنقل.</p>'}</div>`}
function studentAdmin(){const selected=auth.students.find(x=>x.student_id===auth.selectedStudent);const p=auth.selectedProfile;return `<div class="panel"><h3>متابعة الطالب وتقييمه</h3><label>البحث برقم الطالب في الشعبة أو بالرقم الأصلي</label><div class="two"><select id="studentLookupClass"><option value="السادس / ٤">السادس / ٤</option><option value="السادس / ٥">السادس / ٥</option><option value="السادس / ٦">السادس / ٦</option></select><input id="studentLookup" inputmode="numeric" placeholder="رقم الطالب داخل الشعبة أو الرقم الأصلي" autocomplete="off"></div><button class="soft" id="studentLookupBtn" type="button">بحث عن الطالب</button><label>الطالب</label><select id="studentSelect"><option value="">اختر الطالب...</option>${auth.students.map(x=>`<option value="${e(x.student_id)}" ${x.student_id===auth.selectedStudent?'selected':''}>${e(x.class_name)} — رقم ${e(x.serial_no)} — ${e(x.full_name||x.display_name)} — الرقم الأصلي: ${e(x.student_id)}</option>`).join('')}</select>${selected?`<div class="notice">${e(selected.full_name)} | ${e(selected.class_name)} | الرقم في الشعبة: ${e(selected.serial_no)} | الرقم الأصلي (للمشرف فقط): ${e(selected.student_id)}</div>${p?scoreTiles(scoreView(p))+'<div class="panel"><h3>سجل الملاحظات</h3>'+(p.notes||[]).map(n=>`<p>${e(n.note)} <small>${e(n.created_at?.slice(0,10))}</small></p>`).join('')+'</div>':''}<form id="scoreForm"><div class="two">${[['plus_points','A+ النقاط الموجبة',500],['minus_points','A− النقاط السالبة',500],['oral_score','الشفوي',20],['written_score','الكتابي',20],['homework_score','الواجبات',10]].map(([k,t,max])=>`<div><label>${t}</label><input type="number" name="${k}" min="0" max="${max}" required value="${e(p?.scores?.[k]||0)}"></div>`).join('')}</div><button class="primary" type="submit">حفظ التقييم وتحديث نتيجة الطالب</button></form><hr><form id="noteForm"><h3>إضافة ملاحظة علمية أو سلوكية</h3><label>تصنيف الملاحظة</label><select id="noteCategory"><option value="positive">إيجابية</option><option value="needs_improvement">تحتاج إلى تحسين</option><option value="academic">علمية</option><option value="behavior">سلوكية</option></select><label>ملاحظة جاهزة</label><select id="notePreset"></select><label>النص</label><textarea id="noteBody" rows="3" maxlength="700" required placeholder="ملاحظة تربوية محددة وواضحة"></textarea><label><input type="checkbox" id="noteVisible" checked> إظهار هذه الملاحظة للطالب</label><button class="primary" type="submit">إضافة الملاحظة</button></form>`:''}</div>`}
function contentAdmin(){const editable=isAdmin();return `<div class="panel"><h3>المواد التعليمية والمكتبة</h3>${editable?`<p>يمكن للمشرف إضافة درس أو نشاط أو اختبار أو مشروع ثم نشره للطلاب أو الاحتفاظ به كمسودة.</p><form id="contentForm"><input type="hidden" id="contentId"><div class="two"><div><label>نوع المحتوى</label><select id="contentKind">${Object.entries(kindLabel).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div><div><label>الصف</label><select id="contentGrade"><option value="">جميع الصفوف / ثقافة عامة</option>${grades.map(g=>`<option value="${g}">الصف ${gradeName(g)}</option>`).join('')}</select></div></div><label>الوحدة أو الباب</label><input id="contentUnit" maxlength="150" placeholder="مثلًا: الوحدة الثانية – القياس"><label>العنوان</label><input id="contentTitle" maxlength="180" required><label>محتوى الدرس / النشاط / الاختبار</label><textarea id="contentBody" rows="7" required maxlength="8000"></textarea><label>رابط اختياري (HTTPS)</label><input id="contentUrl" type="url" placeholder="https://..."><label><input type="checkbox" id="contentPublished"> نشر المورد للطلاب الآن</label><button type="submit" class="primary">حفظ المورد</button><button type="button" id="clearContentForm" class="outline">مورد جديد</button></form><hr>`:''}<h3>سجل الموارد (${auth.content.length})</h3>${auth.content.length?auth.content.map(x=>`<div class="admin-row"><div><strong>${e(x.title)}</strong><p class="muted">${e(kindLabel[x.kind]||x.kind)} ${x.grade?'• الصف '+gradeName(x.grade):''} ${x.published?'• منشور':'• مسودة'}</p></div>${editable?`<button class="soft" data-edit-content="${e(x.id)}">تعديل</button>`:''}</div>`).join(''):'<p class="muted">لا توجد موارد مضافة حتى الآن؛ المكتبة الثقافية التأسيسية متاحة بالفعل في الصفحة العامة.</p>'}</div>`}
function messagesAdmin(){return `<div class="panel"><h3>الاقتراحات والشكاوى الخاصة</h3><p class="muted">تظهر هذه الرسائل للمشرف الرئيسي فقط ولا تُنشر للعامة.</p>${auth.messages.length?auth.messages.map(m=>`<div class="admin-row"><div><b>${m.kind==='complaint'?'شكوى':'اقتراح'} — ${e(m.sender)}</b><p>${e(m.body)}</p><small>${e((m.created_at||'').slice(0,16))}</small></div></div>`).join(''):'<p>لا توجد رسائل حتى الآن.</p>'}</div>`}
function securityAdmin(){return `<div class="panel"><h3>إدارة كلمات المرور لجميع الأدوار</h3><p class="notice">لا تُعرض كلمات المرور الحالية في أي لوحة. يتطلب التغيير تأكيد رمز المشرف الحالي، وتُلغى جلسات الحساب بعد التغيير.</p><form id="passwordForm"><div class="two"><div><label>نوع الحساب المستهدف</label><select id="targetRole"><option value="student">طالب</option><option value="demo">حساب رمزي</option><option value="director">مدير المدرسة</option><option value="deputy">مساعد المدير</option><option value="supervisor_assistant">المشرف المساعد</option><option value="supervisor">المشرف الرئيسي</option></select></div><div><label>رقم الحساب</label><input id="targetUser" placeholder="رقم الطالب في الشعبة أو الرقم الأصلي / 1000 / director"></div></div><label>شعبة الطالب (عند استعمال رقم محلي)</label><select id="targetStudentClass"><option value="السادس / ٤">السادس / ٤</option><option value="السادس / ٥">السادس / ٥</option><option value="السادس / ٦">السادس / ٦</option></select><label>الصف (للحساب الرمزي فقط)</label><select id="targetGrade"><option value="5">الخامس</option><option value="7">السابع</option><option value="8">الثامن</option></select><label>رمز المشرف الحالي (للتفويض)</label><input id="currentAdminPin" type="password" autocomplete="off" required><div class="two"><div><label>الرقم السري الجديد</label><input id="newPin" type="password" autocomplete="new-password" required minlength="4" maxlength="12"></div><div><label>تأكيد الرقم الجديد</label><input id="confirmPin" type="password" autocomplete="new-password" required minlength="4" maxlength="12"></div></div><button class="primary" type="submit">حفظ الرقم الجديد وإلغاء الجلسات القديمة</button></form></div><div class="panel"><h3>حد دخول المدير ومساعده</h3><p>عدد مرات تسجيل الدخول المسموح بها أسبوعيًا، ويُحسب خادميًا بتوقيت سلطنة عمان.</p><form id="limitForm"><label>حد أسبوعي (بين ٠ و٣٠)</label><input type="number" id="weeklyLimit" min="0" max="30" value="3" required><button type="submit" class="primary">تحديث الحد الأسبوعي</button></form></div>`}
function newDashboard(){if(!auth.user)return `<div class="container">${head('حسابي','يرجى تسجيل الدخول','يمكن للطالب والإدارة الدخول باستخدام حساباتهم المعتمدة.') }<button id="showLogin" class="primary">تسجيل الدخول</button></div>`;return `<div class="container">${head('حساب المنصة','لوحة '+e(roleLabel[auth.user.role]||'المستخدم'),'البيانات المرتبطة بحسابك وآخر تحديث من قاعدة بيانات المنصة.')}${isStaff()?staffPanel():personalPanel(auth.profile)}</div>`}
// ربط العرض العام بالمحتويات الحقيقية المنشورة، مع الإبقاء على المحتوى الثقافي التأسيسي.
const oldDashboard=dashboard;dashboard=newDashboard;
const oldGrade=gradePage;gradePage=function(){const s=oldGrade();const rows=(auth.publicItems||[]).filter(x=>x.grade===state.grade&&['lesson','activity','worksheet','short1','short2','final','project'].includes(x.kind));const cards=`<div class="container"><div class="section-heading"><div><h2>مواد الصف ${gradeName(state.grade)} المنشورة</h2><p>مواد متجددة يضيفها مشرف المنصة ويحدّثها.</p></div></div>${rows.length?rows.map(x=>`<article class="panel"><span class="tag">${e(kindLabel[x.kind])} — ${e(x.unit||'عام')}</span><h3>${e(x.title)}</h3><p style="white-space:pre-wrap">${e(x.body)}</p>${x.resource_url?`<a class="outline" href="${e(x.resource_url)}" target="_blank" rel="noopener noreferrer">فتح المورد</a>`:''}</article>`).join(''):'<div class="notice">لا توجد مواد إضافية منشورة لهذا الصف بعد. يضاف المحتوى من لوحة المشرف.</div>'}</div>`;return s+cards};
const oldLibrary=library;library=function(){const base=oldLibrary();const units={history:'تاريخ الرياضيات',scholars:'علماء الرياضيات',books:'كتب ومراجع'};const items=(auth.publicItems||[]).filter(x=>x.kind==='library'&&x.unit===units[state.libraryTab]);return base+`<div class="container"><h2>إضافات المكتبة المعتمدة من المشرف</h2>${items.length?`<div class="grid">${items.map(x=>`<article class="panel"><h3>${e(x.title)}</h3><p>${e(x.body)}</p>${x.resource_url?`<a class="outline" href="${e(x.resource_url)}" target="_blank" rel="noopener noreferrer">فتح المرجع</a>`:''}</article>`).join('')}</div>`:'<p class="muted">لا توجد مراجع إضافية منشورة لهذا الجناح بعد.</p>'}</div>`};
const oldGeneric=genericSection;genericSection=function(p){const s=oldGeneric(p);const filter={initiatives:'initiative',stars:'excellence',games:'game',minicontests:'contest',parents:'parent',faculty:'staff'}[p];if(!filter)return s;const items=(auth.publicItems||[]).filter(x=>x.kind===filter);return s+`<div class="container">${items.map(x=>`<div class="panel"><h3>${e(x.title)}</h3><p>${e(x.body)}</p>${x.resource_url?`<a class="outline" target="_blank" rel="noopener noreferrer" href="${e(x.resource_url)}">فتح الرابط</a>`:''}</div>`).join('')}</div>`};
const oldFeedback=feedback;feedback=function(type){const suggestion=type==='suggestions';return `<div class="container">${head('مشاركة تربوية',suggestion?'إرسال اقتراح':'إرسال شكوى خاصة','تُحفظ الرسالة في حساب خاص بالمشرف الرئيسي ولا تظهر للطلاب أو الإدارة العامة.')}<div class="panel">${auth.user&&auth.user.role!=='demo'?`<form id="feedbackForm"><label>اسم المرسل</label><input id="feedbackName" required maxlength="100" placeholder="الاسم"><label>${suggestion?'الاقتراح':'الشكوى'}</label><textarea id="feedbackBody" required minlength="5" maxlength="2000" rows="6" placeholder="اكتب رسالتك باحترام ووضوح"></textarea><button class="primary" type="submit">إرسال ${suggestion?'الاقتراح':'الشكوى'} بشكل خاص</button></form>`:'<div class="notice">لإرسال رسالة خاصة يلزم تسجيل الدخول بحساب فردي. يمكن استخدام البريد أو الواتساب من قسم التواصل في حال عدم توفر حساب.</div>'}${auth.message?infoMessage():''}</div></div>`};
const oldRender=render;render=function(){oldRender();attachPortal()};
function attachPortal(){document.getElementById('showLogin')?.addEventListener('click',()=>selectEntryGate('all'));document.getElementById('portalStudentPinForm')?.addEventListener('submit',async ev=>{
 ev.preventDefault();
 const current=document.getElementById('portalPinCurrent').value;
 const next=document.getElementById('portalPinNext').value;
 const confirm=document.getElementById('portalPinConfirm').value;
 const status=document.getElementById('portalPinStatus');
 if(!/^\d{4}$/.test(next)||next!==confirm||next===current){status.textContent='اختر رقمًا جديدًا من ٤ أرقام، وتأكد من تطابق التأكيد.';return}
 try{
  await api('student_change_pin',{current_pin:current,new_pin:next,confirm_pin:confirm});
  ev.target.reset();auth.user.pin_changed=true;auth.message='تم تغيير رقمك السري بنجاح؛ أصبح دخول مسابقة نجوم آفاق الرياضيات متاحًا لك بالرقم الجديد.';auth.contestReport=null;
  render();
 }catch(err){status.textContent=err.message}
});
document.getElementById('portalLogout')?.addEventListener('click',async()=>{try{await api('logout')}catch{}auth.token='';auth.user=null;auth.profile=null;auth.section='overview';window.AFAQ_STORAGE.session.removeItem(AFAQ_SESSION_KEY);document.getElementById('accountBtn').textContent='دخول المنصة';route('home')});document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{auth.section=b.dataset.tab;auth.message='';render()}));document.getElementById('rosterFilter')?.addEventListener('input',event=>{const query=event.target.value.trim().replace(/[٠-٩۰-۹]/g,c=>String(Math.max('٠١٢٣٤٥٦٧٨٩'.indexOf(c),'۰۱۲۳۴۵۶۷۸۹'.indexOf(c))));document.querySelectorAll('[data-roster-row]').forEach(row=>{const text=(row.getAttribute('data-roster-row')||'').replace(/[٠-٩۰-۹]/g,c=>String(Math.max('٠١٢٣٤٥٦٧٨٩'.indexOf(c),'۰۱۲۳۴۵۶۷۸۹'.indexOf(c))));row.hidden=!text.includes(query)})});
document.getElementById('studentLookupBtn')?.addEventListener('click',async()=>{const raw=document.getElementById('studentLookup').value.trim();const number=raw.replace(/[٠-٩۰-۹]/g,c=>String(Math.max('٠١٢٣٤٥٦٧٨٩'.indexOf(c),'۰۱۲۳۴۵۶۷۸۹'.indexOf(c))));const cls=document.getElementById('studentLookupClass').value;const selected=auth.students.find(x=>x.student_id===number||(x.class_name===cls&&String(x.serial_no)===number));if(!selected){auth.error='لم أجد طالبًا بالرقم والشعبة المحددين.';render();return}auth.selectedStudent=selected.student_id;auth.selectedProfile=null;try{const p=await api('profile',{student_id:selected.student_id});auth.selectedProfile=p.profile;auth.error='';render()}catch(err){auth.error=err.message;render()}});
document.getElementById('studentSelect')?.addEventListener('change',async ev=>{auth.selectedStudent=ev.target.value;auth.selectedProfile=null;if(auth.selectedStudent)try{const x=await api('profile',{student_id:auth.selectedStudent});auth.selectedProfile=x.profile}catch(err){auth.error=err.message}render()});document.getElementById('scoreForm')?.addEventListener('submit',async ev=>{ev.preventDefault();const data=Object.fromEntries(new FormData(ev.target));try{const x=await api('save_score',{student_id:auth.selectedStudent,...Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Number(v)]))});auth.selectedProfile=x.profile;auth.message='تم تحديث الدرجة وحفظها في قاعدة البيانات.';auth.error='';render()}catch(err){auth.error=err.message;render()}});const preset=document.getElementById('notePreset');if(preset){const cat=document.getElementById('noteCategory');const load=()=>{preset.innerHTML='<option value="">اكتب ملاحظة خاصة أو اختر...</option>'+noteTemplates[cat.value].map(n=>`<option value="${e(n)}">${e(n)}</option>`).join('')};load();cat.addEventListener('change',load);preset.addEventListener('change',()=>{if(preset.value)document.getElementById('noteBody').value=preset.value})}document.getElementById('noteForm')?.addEventListener('submit',async ev=>{ev.preventDefault();try{await api('add_note',{student_id:auth.selectedStudent,category:document.getElementById('noteCategory').value,note:document.getElementById('noteBody').value,visible_to_student:document.getElementById('noteVisible').checked});const x=await api('profile',{student_id:auth.selectedStudent});auth.selectedProfile=x.profile;auth.message='تم حفظ الملاحظة.';auth.error='';render()}catch(err){auth.error=err.message;render()}});document.querySelectorAll('[data-edit-content]').forEach(b=>b.addEventListener('click',()=>{const c=auth.content.find(x=>x.id===b.dataset.editContent);if(!c)return;for(let [id,val] of Object.entries({contentId:c.id,contentKind:c.kind,contentGrade:c.grade||'',contentUnit:c.unit,contentTitle:c.title,contentBody:c.body,contentUrl:c.resource_url||''}))document.getElementById(id).value=val;document.getElementById('contentPublished').checked=c.published;document.getElementById('contentTitle').scrollIntoView({behavior:'smooth'})}));document.getElementById('clearContentForm')?.addEventListener('click',()=>document.getElementById('contentForm').reset());document.getElementById('contentForm')?.addEventListener('submit',async ev=>{ev.preventDefault();const payload={id:document.getElementById('contentId').value||undefined,kind:document.getElementById('contentKind').value,grade:document.getElementById('contentGrade').value||null,unit:document.getElementById('contentUnit').value,title:document.getElementById('contentTitle').value,body:document.getElementById('contentBody').value,resource_url:document.getElementById('contentUrl').value,published:document.getElementById('contentPublished').checked};try{await api('save_content',payload);auth.message='حُفظ المورد في قاعدة البيانات.';auth.error='';const c=await api('content_list');auth.content=c.items||[];render();publicContent()}catch(err){auth.error=err.message;render()}});document.getElementById('passwordForm')?.addEventListener('submit',async ev=>{ev.preventDefault();const target=document.getElementById('targetRole').value;try{await api('change_password',{class_name:target==='student'?document.getElementById('targetStudentClass').value:null,target_role:target,username:target==='supervisor'?'':document.getElementById('targetUser').value,grade:+document.getElementById('targetGrade').value,current_pin:document.getElementById('currentAdminPin').value,new_pin:document.getElementById('newPin').value,confirm_pin:document.getElementById('confirmPin').value});auth.message='تم تغيير الرقم السري وإلغاء جلسات الحساب المستهدف.';auth.error='';if(target==='supervisor'){auth.token='';auth.user=null;window.AFAQ_STORAGE.session.removeItem(AFAQ_SESSION_KEY);route('home');document.getElementById('accountBtn').textContent='دخول المنصة';return}render()}catch(err){auth.error=err.message;render()}});document.getElementById('limitForm')?.addEventListener('submit',async ev=>{ev.preventDefault();try{await api('management_limit',{limit:+document.getElementById('weeklyLimit').value});auth.message='تم تحديث حد الدخول الأسبوعي.';auth.error='';render()}catch(err){auth.error=err.message;render()}});document.getElementById('feedbackForm')?.addEventListener('submit',async ev=>{ev.preventDefault();try{await api('message',{kind:state.page==='suggestions'?'suggestion':'complaint',sender:document.getElementById('feedbackName').value,body:document.getElementById('feedbackBody').value});auth.message='وصلت رسالتك إلى صندوق المشرف الخاص.';auth.error='';ev.target.reset();render()}catch(err){auth.error=err.message;render()}})}
document.querySelectorAll('[data-login-gate]').forEach(button=>
 button.addEventListener('click',()=>selectEntryGate(button.dataset.loginGate)));
const loginRoles=document.getElementById('loginRole');
Array.from(loginRoles.options).forEach(o=>{o.hidden=false});
loginRoles.hidden=false;
document.getElementById('loginGroupCaption').hidden=false;
document.getElementById('loginGroupCaption').textContent='نوع الحساب';
document.querySelectorAll('[data-login-gate]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.loginGate==='all'?'true':'false'));
// The shared top-bar entry must not inherit a previous student-only gate.
document.getElementById('accountBtn')?.addEventListener('click',()=>selectEntryGate('all'));
document.getElementById('authDialog')?.addEventListener('close',()=>{document.getElementById('loginPass').value='';document.getElementById('loginStatus').textContent=''});
document.getElementById('loginUser').addEventListener('input',afaqStudentClassField);document.getElementById('loginUser').addEventListener('change',afaqStudentClassField);document.getElementById('loginRole').addEventListener('change',loginUi);document.getElementById('loginGrade').addEventListener('change',loginUi);document.getElementById('demoBtn').addEventListener('click',doLogin);document.getElementById('loginPass').addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();doLogin()}});loginUi();
(async()=>{if(auth.token)try{const me=await api('me');auth.user=me.user;if(AFAQ_TEACHER_MODE&&auth.user.role!=='teacher')throw Error('invalid_teacher_session');document.getElementById('accountBtn').textContent='حسابي • '+roleLabel[auth.user.role];await reloadDashboard();if(AFAQ_TEACHER_MODE&&typeof window.afaqEnterTeacherWorkspace==='function')window.afaqEnterTeacherWorkspace(new URLSearchParams(location.search).get('section')||'overview')}catch{auth.token='';window.AFAQ_STORAGE.session.removeItem(AFAQ_SESSION_KEY)}await publicContent()})();