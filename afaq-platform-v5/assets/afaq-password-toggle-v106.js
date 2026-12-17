/* V106: user-controlled visibility for sign-in passwords. No credential reads or storage. */
(function(){
'use strict';
const selector='#authDialog #loginPass,#loginForm input[name="pin"],#contestRoleLoginForm input[name="pin"],#contestRoleLoginForm input[name="teacher_pin"]';
const eye='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const closedEye='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18M10.5 5.2A11.7 11.7 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3 3.8M6.3 6.3C3.5 8.5 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4-.8M10 10a3 3 0 0 0 4 4"/></svg>';
let counter=0;
function setVisible(input,button,visible){
 input.type=visible?'text':'password';
 button.innerHTML=visible?closedEye:eye;
 button.setAttribute('aria-pressed',String(visible));
 button.setAttribute('aria-label',visible?'إخفاء الرقم السري':'إظهار الرقم السري');
 button.title=visible?'إخفاء الرقم السري':'إظهار الرقم السري';
}
function add(input){
 if(input.closest('.afaq106-password'))return;
 if(!input.id)input.id='afaq106-pin-'+(++counter);
 const wrap=document.createElement('span');wrap.className='afaq106-password';
 const label=input.parentElement?.matches('label')?input.parentElement:null;
 if(label){label.htmlFor=input.id;label.after(wrap);wrap.appendChild(input);}
 else{input.before(wrap);wrap.appendChild(input);}
 const button=document.createElement('button');button.type='button';button.className='afaq106-eye';button.setAttribute('aria-controls',input.id);
 wrap.appendChild(button);setVisible(input,button,false);
 button.addEventListener('click',()=>{setVisible(input,button,input.type==='password');input.focus({preventScroll:true});});
}
function scan(){document.querySelectorAll(selector).forEach(add);}
function mask(scope=document){scope.querySelectorAll(selector).forEach(input=>{const button=input.closest('.afaq106-password')?.querySelector('.afaq106-eye');if(button)setVisible(input,button,false);});}
document.addEventListener('change',e=>{if(e.target.id==='loginRole'||e.target.id==='loginGrade')mask();},true);
document.addEventListener('click',e=>{if(e.target.closest('#demoBtn,[data-login-gate],[data-contest-login-role]'))mask();},true);
document.addEventListener('submit',e=>{if(e.target.matches('#loginForm,#contestRoleLoginForm'))mask(e.target);},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('#loginPass'))mask();},true);
document.addEventListener('close',e=>{if(e.target.id==='authDialog')mask(e.target);},true);
document.addEventListener('reset',e=>{if(e.target.matches('#loginForm,#contestRoleLoginForm'))mask(e.target);},true);
scan();
new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length&&Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.(selector)||n.querySelector?.(selector)))))scan();}).observe(document.body,{childList:true,subtree:true});
})();