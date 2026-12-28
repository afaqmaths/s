/* V174: five fixed and five customizable supervisor shortcuts, private UI only. */
(function(){
'use strict';
const eligible=()=>!!auth.token&&auth.user?.role==='supervisor'&&!(typeof window.afaqTeacherNavigationView==='function'&&window.afaqTeacherNavigationView());
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fixed=[
 {id:'studentPasswords',kind:'tab',target:'student_security',name:'إدارة كلمات مرور الطلاب',desc:'فك الإيقاف وتعيين الرقم السري',icon:'key',color:'gold'},
 {id:'accounts',kind:'tab',target:'account_inventory',name:'إدارة الحسابات والأرقام السرية',desc:'كشف آني وإحصاءات الحسابات',icon:'users',color:'gold'},
 {id:'permissions',kind:'route',target:'initiative_permissions',name:'إدارة الأذونات',desc:'مراجعة طلبات الإذن واعتمادها',icon:'key',color:'gold'},
 {id:'grades',kind:'tab',target:'official_register',name:'إدارة الدرجات',desc:'سجل الرصد الفعلي للطلاب',icon:'chart',color:'blue'},
 {id:'lessons',kind:'tab',target:'lesson_preparation',name:'تحضير الدروس',desc:'سجل تحضير الدروس الموحد',icon:'book',color:'green'}
];
const optional=[
 {id:'results',kind:'tab',target:'class_results',name:'كشوف الشعب والنتائج',desc:'الترتيب والإحصائيات',icon:'chart',color:'blue'},
 {id:'feedback',kind:'tab',target:'study_reports',name:'التغذية الراجعة',desc:'العلاج والإثراء وقياس الأثر',icon:'chart',color:'green'},
 {id:'visibility',kind:'tab',target:'teacher_initiatives_admin',name:'إدارة المبادرات',desc:'المبادرات والفئات وسياسة الظهور',icon:'key',color:'gold'},
 {id:'content',kind:'tab',target:'content',name:'إدارة المحتوى',desc:'المواد التعليمية والموارد',icon:'book',color:'purple'},
 {id:'club',kind:'tab',target:'afaq_student_club',name:'جماعة آفاق',desc:'المعلم الصغير والمهام',icon:'users',color:'green'},
 {id:'home',kind:'tab',target:'home_promos',name:'إعلانات الرئيسية',desc:'الإعلانات والروابط',icon:'home',color:'purple'},
 
 {id:'print',kind:'tab',target:'hub_print',name:'الطباعة والتصدير',desc:'التقارير والمستندات',icon:'book',color:'blue'},
 {id:'parents',kind:'tab',target:'hub_parent_codes',name:'حسابات أولياء الأمور',desc:'رموز الدخول المخصصة',icon:'users',color:'purple'},
 {id:'dashboard',kind:'tab',target:'overview',name:'لوحة المشرف الرئيسية',desc:'مراكز الإدارة السبعة',icon:'home',color:'blue'}
];
const all=[...fixed,...optional];
const extraCount=5;
const defaults=['results','feedback','visibility','content','print'];
const shortNames={studentPasswords:'كلمات مرور الطلاب',accounts:'إدارة الحسابات',results:'كشوف النتائج',visibility:'إدارة المبادرات',dashboard:'لوحة المشرف'};
const paths={
 key:'<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3"/>',
 chart:'<path d="M3 3v18h18M8 17v-5m5 5V8m5 9V4"/>',
 book:'<path d="M12 7C9 4 5 4 3 5v15c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 2v14"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
 home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
const key=()=> 'afaq_v5_supervisor_quick_v77:'+encodeURIComponent(String(auth.user?.username||auth.user?.id||'main'));
const validIds=ids=>Array.isArray(ids)?[...new Set(ids.filter(id=>optional.some(x=>x.id===id)))]:[];
// Preserve valid saved choices; fill older, incomplete preferences with default shortcuts.
const clean=ids=>[...new Set([...validIds(ids),...defaults])].slice(0,extraCount);
let prefsKey='',volatile=[];
function chosen(){const k=key();if(k!==prefsKey){prefsKey=k;volatile=clean([]);try{volatile=clean(JSON.parse(localStorage.getItem(k)||'[]'))}catch{}}return [...volatile]}
function store(ids){volatile=clean(ids);try{localStorage.setItem(key(),JSON.stringify(volatile));return true}catch{return false}}
function markup(){
 if(!eligible())return '';
 const active=chosen(),items=[...fixed,...active.map(id=>optional.find(x=>x.id===id))];
 return '<section class="sq77 sq132" dir="rtl" aria-labelledby="sq77-title"><div class="sq77-grid sq132-row" style="--sq132-count:'+items.length+'">'+
 '<header class="sq132-heading"><h2 id="sq77-title">اختصاصات المشرف السريعة</h2><span class="sq132-arrow" aria-hidden="true">←</span></header>'+
 items.map((x,i)=>'<button type="button" class="sq77-item sq77-'+x.color+'" style="--sq132-i:'+i+'" data-sq77-go="'+esc(x.id)+'" title="'+esc(x.name+' — '+x.desc)+'" aria-label="'+esc(x.name+' — '+x.desc)+'"><span class="sq77-icon">'+icon(x.icon)+'</span><span class="sq77-copy"><strong>'+esc(shortNames[x.id]||x.name)+'</strong></span></button>').join('')+
 '<button type="button" class="sq77-customize sq132-customize" data-sq77-config aria-expanded="false" aria-controls="sq77-settings"><span class="sq132-control-icon" aria-hidden="true">⚙</span><strong>تخصيص الاختصارات</strong></button></div>'+
 '<div class="sq77-settings" id="sq77-settings" hidden><h3>تخصيص الاختصاصات السريعة</h3><p>الاختصاصات الخمسة الأساسية ثابتة. اختر خمسة اختصاصات إضافية ليظل المجموع عشرة.</p><p class="sq174-count" data-sq77-count role="status" aria-live="polite">المختار: '+active.length+' من '+extraCount+'</p><form data-sq77-form><div class="sq77-choices">'+optional.map(x=>'<label><input type="checkbox" name="shortcut" value="'+esc(x.id)+'"'+(active.includes(x.id)?' checked':'')+'><span>'+esc(x.name)+'</span></label>').join('')+'</div><div class="sq77-actions"><button type="submit" class="primary" data-sq77-save>حفظ الاختصارات</button><button type="button" class="outline" data-sq77-reset>استعادة الاختصارات الافتراضية</button><button type="button" class="outline" data-sq77-config>إغلاق</button></div><small>تُحفظ الاختصارات لهذا الحساب على هذا المتصفح. لا يغيّر التخصيص صلاحيات الوصول.</small></form></div></section>';
}
const oldHome=hubHome;
hubHome=function(...args){
 const h=oldHome.apply(this,args);if(!eligible()||typeof h!=='string')return h;
 const t=document.createElement('template');t.innerHTML=h;
 const home=t.content.querySelector('.hub-home');if(!home)return h;
 const hero=home.querySelector('.hub-banner.afaq-animated-hero');
 home.querySelectorAll('.sq77').forEach(x=>x.remove());
 if(hero)hero.insertAdjacentHTML('afterend',markup());else home.insertAdjacentHTML('afterbegin',markup());
 return t.innerHTML;
};
function open(id){
 if(!eligible()||state.page!=='home')return;
 const item=all.find(x=>x.id===id);if(!item)return;
 if(item.kind==='route'){route(item.target);return}
 auth.section=item.target;auth.message='';auth.error='';route('dashboard');
 if(typeof hubLoadForTab==='function')hubLoadForTab(item.target);
}
document.addEventListener('click',ev=>{
 if(!eligible()||state.page!=='home')return;
 const root=ev.target.closest('.sq77');if(!root)return;
 const go=ev.target.closest('[data-sq77-go]');if(go){open(go.dataset.sq77Go);return}
 if(ev.target.closest('[data-sq77-config]')){const p=root.querySelector('.sq77-settings');p.hidden=!p.hidden;root.querySelector('.sq132-customize[data-sq77-config]').setAttribute('aria-expanded',String(!p.hidden));return}
 if(ev.target.closest('[data-sq77-reset]')){store([]);render()}
});
function syncCount(form){const count=form.querySelectorAll('input[name="shortcut"]:checked').length;const status=form.closest('.sq77-settings')?.querySelector('[data-sq77-count]');if(status)status.textContent='المختار: '+count+' من '+extraCount+(count===extraCount?'':' — اختر خمسة بالضبط');const save=form.querySelector('[data-sq77-save]');if(save)save.disabled=count!==extraCount;return count===extraCount}
document.addEventListener('change',ev=>{if(!eligible()||state.page!=='home'||!ev.target.matches?.('input[name="shortcut"]'))return;const form=ev.target.closest('[data-sq77-form]');if(form)syncCount(form)});
document.addEventListener('submit',ev=>{
 if(!eligible()||state.page!=='home'||!ev.target.matches('[data-sq77-form]'))return;ev.preventDefault();
 if(!syncCount(ev.target))return;
 const ids=validIds(new FormData(ev.target).getAll('shortcut'));if(ids.length!==extraCount)return;
 const persisted=store(ids);render();if(!persisted)alert('حُفظت الاختصارات لهذه الجلسة فقط؛ المتصفح لا يسمح بالتخزين المحلي.');
});
window.afaqSupervisorQuickTest={fixed,optional,defaults,clean,eligible,markup};
})();