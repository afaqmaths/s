/* V167 — teacher-declared metrics, separate from canonical records and Noor archive. */
(function(){
'use strict';
const year='2026/2027';
const counts=Object.freeze({annual_plan:1,term_plan:1,initiative:10,resource:38,exam_resource:43,custom_lesson:35});
const noor=Object.freeze({exams:24,class_activities:128});
const ar=new Intl.NumberFormat('ar-OM');
const applies=(y,t)=>y===year&&String(t)!=='2';
const authorized=()=>typeof auth!=='undefined'&&!!auth.token&&(['teacher','supervisor'].includes(auth.user?.role)||(auth.user?.role==='director'&&auth.user?.username==='director'));
const active=(y,t)=>authorized()&&applies(y,t);
const format=(v,empty='قيد التوثيق')=>Number.isSafeInteger(v)&&v>0?ar.format(v):empty;
const declared=(key,y,t)=>active(y,t)&&Object.hasOwn(counts,key)?counts[key]:null;
const note='مؤشرات مقدّمة من المعلم بتاريخ ٢٨ ديسمبر ٢٠٢٦ ، تُراجع وفق الشواهد والسجلات الأصلية ؛ ليست بديلًا عن عدد السجلات المحفوظة .';
window.AfaqProfessionalIndicators167=Object.freeze({year,counts,noor,active,applies,format,declared,note});
})();