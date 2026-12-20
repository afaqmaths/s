/* Arabic and English academy brand; legacy labels in saved display content are normalized without touching data or routes. */
(function(){
'use strict';
const AR="أكاديمية آفاق التعليمية الشاملة",EN="Afaq Comprehensive Educational Academy";
const pairs=[["منصة آفاق الرياضيات","أكاديمية آفاق التعليمية الشاملة"],["أكاديمية آفاق التعليمية وآفاق ماثس الرياضية","أكاديمية آفاق التعليمية الشاملة"],["Afaq Educational Academy &amp; Afaq Maths","Afaq Comprehensive Educational Academy"],["Afaq Educational Academy & Afaq Maths","Afaq Comprehensive Educational Academy"],["منصة أكاديمية آفاق التعليمية الشاملة","أكاديمية آفاق التعليمية الشاملة"],["خدمات آفاق ماثس الرياضية المتخصصة","خدمات الرياضيات المتخصصة"],["آفاق ماثس الرياضية | Afaq Maths","Afaq Comprehensive Educational Academy"],["آفاق ماث AFAQMATHS (Afaq Maths)","أكاديمية آفاق التعليمية الشاملة"],["الأكاديمية وآفاق ماثس الرياضية","الأكاديمية"],["آفاق ماث AFAQMATHS (Afaq Math)","أكاديمية آفاق التعليمية الشاملة"],["شكرًا لزيارتكم آفاق ماث؛","شكرًا لزيارتكم أكاديمية آفاق التعليمية الشاملة؛"],["أكاديمية آفاق وآفاق ماثس","أكاديمية آفاق التعليمية الشاملة"],["بوابة آفاق ماثس الرياضية","بوابة الرياضيات"],["جماعة آفاق ماثس الرياضية","جماعة آفاق للرياضيات"],["دخول آفاق ماثس الرياضية","دخول بوابة الرياضيات"],["جماعة آفاق ماث الطلابية","جماعة آفاق للرياضيات"],["منصة آفاق ماثس الرياضية","أكاديمية آفاق التعليمية الشاملة"],["الأكاديمية وآفاق ماثس","الأكاديمية"],["آفاق ماث | AFAQMATHS","أكاديمية آفاق التعليمية الشاملة"],["مركز طباعة آفاق ماث","مركز طباعة الأكاديمية"],["آفاق ماث AFAQMATHS","أكاديمية آفاق التعليمية الشاملة"],["تحديثات آفاق ماث","تحديثات الأكاديمية"],["جماعة آفاق ماثس","جماعة آفاق للرياضيات"],["جماعة آفاق ماث","جماعة آفاق للرياضيات"],["مكتبة آفاق ماث","مكتبة الأكاديمية"],["أدوات آفاق ماث","أدوات الأكاديمية"],["أقسام آفاق ماث","أقسام الأكاديمية"],["منصة آفاق ماثس","أكاديمية آفاق التعليمية الشاملة"],["منصة آفاق ماث","أكاديمية آفاق التعليمية الشاملة"]];
function normalize(value){
 let s=String(value);
 for(const [old,next] of pairs) if(s.includes(old))s=s.split(old).join(next);
 s=s.replace(/أكاديمية [آأا]فاق(?: التعليمية)?(?![\p{L}]| الشاملة)/gu,(m,i,v)=>v.slice(i+m.length).startsWith(' التعليمية الشاملة')?m:AR);
 s=s.replace(/(?:[آأا]فاق ماثس(?: الرياضية)?|[آأا]فاق ماث|آفاق ماذس?)(?![\p{L}])/gu,AR)
    .replace(/\b(?:Afaq Educational Academy|Afaq Academy|Afaq Maths?|AFAQMATHS|AfaqMaths)\b/g,EN)
    .split('منصة '+AR).join(AR).split(AR+' الشاملة').join(AR).split(AR+' ماذس').join(AR);
 return s;
}
const skip='script,style,textarea,input,[contenteditable],code,pre,noscript';
const attrs=['title','alt','aria-label','placeholder'];
function textNode(n){if(n.parentElement&&!n.parentElement.closest(skip)){const v=normalize(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}}
function attributes(el){if(el.closest('script,style,[contenteditable],code,pre'))return;for(const a of attrs){if(!el.hasAttribute(a))continue;const old=el.getAttribute(a),v=normalize(old);if(v!==old)el.setAttribute(a,v);}}
function inspect(node){if(node.nodeType===3){textNode(node);return;}if(node.nodeType!==1||node.closest(skip))return;attributes(node);const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode()))textNode(n);node.querySelectorAll('[title],[alt],[aria-label],[placeholder]').forEach(attributes);}
const queue=new Set();let frame=0;
function flush(){frame=0;const nodes=[...queue];queue.clear();nodes.forEach(n=>{if(n.isConnected)inspect(n);});}
function schedule(){if(!frame)frame=requestAnimationFrame(flush);}
function start(){inspect(document.body);document.title=normalize(document.title);new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')queue.add(r.target);else if(r.type==='attributes'){attributes(r.target);}else r.addedNodes.forEach(n=>queue.add(n));}if(queue.size)schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
