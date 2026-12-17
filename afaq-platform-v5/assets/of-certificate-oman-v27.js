/* Oman-flag A4 math certificate; faithful to the approved ornamental sample.
   This is the existing authenticated gradebook data, without sample names/grades. */
'use strict';
(function(){
 if(typeof ofCertificateDocument!=='function')return;
 const safe=v=>ofSafe(v??''),num=v=>ofNumber(v);
 const mark=v=>v===null||v===undefined||v===''?'—':num(v);
 const shorten=(v,max=190)=>{
  const s=String(v??'').replace(/\s+/g,' ').trim();
  if(s.length<=max)return s;
  const text=s.slice(0,max-1),breakAt=text.lastIndexOf(' ');
  return text.slice(0,breakAt>max-26?breakAt:max-1).trimEnd()+'…';
 };
 /* Authentic image assets rather than approximated official insignia.
    School's approved logo can be supplied later; do not invent one. */
 const minIcon='<img class="oc-real-emblem" alt="الشعار الوطني لسلطنة عُمان" src="https://upload.wikimedia.org/wikipedia/commons/7/7b/National_emblem_of_Oman.svg">';
 const visionIcon='<img class="oc-real-vision" alt="الشعار الأصلي لرؤية عُمان 2040" src="https://portal.ecensus.gov.om/web/2040_logo.png">';
 const photoURL='https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Nizwa_fort%2C_Oman.jpg/960px-Nizwa_fort%2C_Oman.jpg';
 function assessment(student,notes,show){
  const m=student.marks||{},complete=ofCourse(m).total!==null;
  const sourceRemark=String(m.remarks||'').trim();
  // An interim certificate must not infer a final achievement level from one partial mark.
  if(!complete){
   return sourceRemark?
    'تقييم مرحلي: يوضح وصف المعلم أعلاه مستوى الطالب العلمي وسلوكه ومشاركته، وفق المتابعة المسجلة حتى الآن. لا تزال بعض عناصر الدرجات قيد الرصد، لذا لا يُعد هذا تقديرًا نهائيًا.':
    'تقييم مرحلي: لم تُستكمل عناصر الرصد بعد؛ يرجى متابعة تقدم الطالب والمشاركة والواجبات بالتعاون مع المعلم.';
  }
  let earned=0,possible=0;
  OF_FIELDS.forEach(([key,,max])=>{
   const value=m[key];if(value===null||value===undefined||value==='')return;
   const n=Number(value);
   if(Number.isFinite(n)&&n>=0&&n<=max){earned+=n;possible+=max;}
  });
  const percent=possible?earned*100/possible:null;
  let summary=percent===null?'نرجو للطالب مواصلة التعلم والمشاركة في الأنشطة التعليمية.':
   percent>=90?'أظهر الطالب تفوقًا في الرياضيات؛ نشجعه على مواصلة الاجتهاد والإبداع والمحافظة على مستواه المتميز.':
   percent>=80?'أظهر الطالب أداءً جيدًا جدًا في الرياضيات، ونشجعه على الاستمرار في التدريب وصولًا إلى مزيد من التفوق.':
   percent>=65?'يحقق الطالب مستوى جيدًا في الرياضيات، ونوصي بمواصلة التدريب والتركيز للارتقاء بمستواه.':
   percent>=50?'يحتاج الطالب إلى تطوير بعض المهارات الرياضية ومتابعة التدريبات بانتظام لتعزيز تحصيله.':
   'يحتاج الطالب إلى دعم تعليمي ومتابعة منتظمة ومراجعة المهارات الأساسية لتحسين تحصيله في الرياضيات.';
  if(show&&notes.some(n=>/التحدث|تشويش|عدم\s*(?:الانضباط|الالتزام|متابعة)|إهمال|تأخر|إحالة|استدعاء|مخالفة|مقاطعة/.test(String(n.description||'')+' '+String(n.action_taken||''))))
   summary+=' مع التأكيد على الالتزام بالتعليمات الصفية والتعاون مع الأسرة والمدرسة.';
  return shorten(summary,285);
 }
 function notesBox(student,notes,show){
  if(!show)return '';
  const remark=String(student.marks?.remarks||'').trim();
  if(!remark&&!notes.length)return '';
  const chunks=[];
  if(remark)chunks.push('<p class="oc-note-primary"><strong>الوصف التعليمي والسلوكي الوارد في تقويم المعلم:</strong> '+safe(remark)+'</p>');
  notes.slice(0,2).forEach(n=>chunks.push('<p class="oc-note-secondary"><strong>'+
   (n.category==='daily'?'ملاحظة يومية':'ملاحظة سلوكية')+':</strong> '+
   safe(shorten(n.description,125))+'</p>'));
  const length=remark.length+notes.slice(0,2).reduce((acc,n)=>acc+Math.min(125,String(n.description||'').length),0);
  const font=length>370?9.5:length>280?10:length>190?10.5:11.2;
  return '<section class="oc-notes"><div class="oc-ribbon oc-red">الملاحظات العلمية والسلوكية والمتابعة التربوية</div>'+
   '<div class="oc-notes-field" style="font-size:'+font+'px">'+chunks.join('')+'</div></section>';
 }
 function signature(title,fullname){return '<div class="oc-sign"><b>'+title+'</b><strong>'+fullname+'</strong><span>التوقيع : ...........................</span></div>'}
 ofCertificateDocument=function(student){
  if(!student)return '';
  const m=student.marks||{},calc=ofCourse(m),serial=Number(student.serial_no);
  const shown=!ofState.behavior.hidden?.[ofState.className+'|'+serial];
  const notes=shown&&ofEdit()?ofBehaviorNotes(student):[];
  const issued=new Intl.DateTimeFormat('ar-OM',{dateStyle:'short',timeZone:'Asia/Muscat'}).format(new Date());
  const rows=OF_FIELDS.map(([id,label,max])=>'<tr><td>'+safe(label)+'</td><td>'+mark(m[id])+'</td><td>'+num(max)+'</td></tr>').join('');
  const table='<table class="oc-grades"><thead><tr><th>البند</th><th>الدرجة</th><th>من</th></tr></thead><tbody>'+
    '<tr class="oc-diagnostic"><td>الاختبار التشخيصي</td><td>'+mark(m.diagnostic_score)+'</td><td>١٠</td></tr>'+
    rows+'<tr class="oc-total"><td>المجموع النهائي</td><td>'+(calc.total===null?'—':num(calc.total))+'</td><td>١٠٠</td></tr>'+
    '<tr class="oc-level"><td>المستوى</td><td colspan="2">'+(calc.level?safe(calc.level):'—')+'</td></tr></tbody></table>';
  const evaluation=assessment(student,notes,shown),noteSection=notesBox(student,notes,shown);
  const school=safe(student.class_name||ofState.className);
  const heading='<div class="oc-heading"><div class="oc-logos">'+
     '<div class="oc-logo oc-school"><strong>مدرسة الحسين بن علي<br>للتعليم الأساسي</strong></div>'+
     '<div class="oc-logo oc-ministry">'+minIcon+'<strong>وزارة التعليم</strong></div>'+
     '<div class="oc-logo oc-vision">'+visionIcon+'<strong>رؤية عُمان 2040</strong></div>'+
    '</div><div class="oc-ministry-lines"><b>سلطنة عُمان</b><b>وزارة التعليم</b>'+
    '<b>المديرية العامة للتعليم بمحافظة شمال الباطنة</b>'+
    '<b>مدرسة الحسين بن علي للتعليم الأساسي</b></div>'+
    '<div class="oc-divider">❖</div></div>';
  const info='<div class="oc-info">'+
    '<div><b>اسم الطالب :</b><span>'+safe(student.full_name||'—')+'</span></div>'+
    '<div><b>رقم الطالب :</b><span>'+num(serial)+'</span></div>'+
    '<div><b>الصف والشعبة :</b><span>'+school+'</span></div>'+
    '<div><b>الفصل الدراسي :</b><span>'+ofTerm(ofState.term)+'</span></div>'+
    '<div class="oc-date"><b>تاريخ الإصدار :</b><span>'+safe(issued)+'</span></div></div>';
  const foot='<div class="oc-foot">'+signature('معلم المادة :','سعيد جمعة عبدالله البريكي')+
    signature('مدير المدرسة :','عبدالله علي العيسائي')+
    '<div class="oc-stamp"><b>الختم الرسمي</b><i></i></div></div>';
const style="<style>\n@page{size:A4 portrait;margin:0}\n*{box-sizing:border-box}html,body{margin:0;padding:0;width:210mm;background:#fff}\nbody{direction:rtl;font:13px/1.4 Tahoma,Arial,sans-serif;color:#1b2923;-webkit-print-color-adjust:exact;print-color-adjust:exact}\n.oc-page{width:210mm;height:297mm;position:relative;margin:0 auto;overflow:hidden;background:#fffaf1;isolation:isolate}\n.oc-page:before{content:\"\";position:absolute;inset:2.9mm;border:1.3mm solid #b92229;outline:.65mm solid #106537;outline-offset:-3.1mm;pointer-events:none;z-index:1}\n.oc-page:after{content:\"\";position:absolute;inset:6.5mm;border:.35mm solid #bb945e;border-radius:3mm;pointer-events:none;z-index:1}\n.oc-pattern{position:absolute;inset:8mm;opacity:.22;z-index:0;pointer-events:none;background:repeating-linear-gradient(45deg,transparent 0 14px,#c7ad7c45 15px,transparent 16px 29px),repeating-linear-gradient(-45deg,transparent 0 14px,#c7ad7c45 15px,transparent 16px 29px)}\n.oc-flag{position:absolute;width:70mm;height:16mm;pointer-events:none;z-index:2;background:linear-gradient(to bottom,#fff 0 33%,#bd2330 33% 67%,#087242 67% 100%)}\n.oc-flag-top{right:-21mm;top:1mm;transform:rotate(35deg)}\n.oc-flag-bottom{left:-23mm;bottom:3mm;transform:rotate(35deg)}\n.oc-knot{position:absolute;width:15mm;height:15mm;border:1mm double #b71e29;z-index:2;pointer-events:none}\n.oc-knot:before{content:\"\";position:absolute;inset:3mm;border:.85mm solid #0a713b;transform:rotate(45deg)}\n.oc-knot.tr{right:3mm;top:3mm}.oc-knot.tl{left:3mm;top:3mm}.oc-knot.br{right:3mm;bottom:3mm}.oc-knot.bl{left:3mm;bottom:3mm}\n.oc-content{position:relative;z-index:3;display:flex;flex-direction:column;height:100%;padding:8.5mm 13mm 10mm}\n.oc-heading{text-align:center;flex:none;margin-bottom:1mm}\n.oc-logos{display:grid;grid-template-columns:1fr 1.15fr 1fr;align-items:start;gap:3mm;height:26mm}\n.oc-logo{min-width:0;display:flex;flex-direction:column;align-items:center;gap:0}\n.oc-logo svg{width:19mm;height:18mm;display:block}\n.oc-logo strong{font-size:10px;line-height:1.3}\n.oc-ministry svg{width:18mm;height:18mm}\n.oc-vision svg{width:20mm}.oc-vision strong{font-size:12px}\n.oc-ministry-lines{font-size:11.2px;line-height:1.4;display:flex;align-items:center;flex-direction:column;white-space:nowrap}\n.oc-ministry-lines b:first-child{font-size:13px}\n.oc-divider{color:#b3292c;font-size:14px;display:flex;justify-content:center;align-items:center;height:4mm}\n.oc-divider:before,.oc-divider:after{content:\"\";border-top:1px solid #ac3333;width:25mm;margin:0 4mm}\n.oc-title{margin:1.5mm 4mm 1.2mm;padding:1.8mm 2mm 1mm;background:#fff7e6;border:2px double #aa2930;border-radius:45% 45% 18px 18px/30% 30% 12px 12px;color:#a51e22;font-weight:950;font-size:18px;text-align:center;position:relative}\n.oc-title:before,.oc-title:after{content:\"❖\";position:absolute;top:20%;font-size:22px;color:#b62727}\n.oc-title:before{right:-6mm}.oc-title:after{left:-6mm}\n.oc-year{margin:0 auto 2mm;background:#f4f9ef;border:1px solid #36824b;border-radius:20px;padding:1mm 9mm;font-size:12px;font-weight:900}\n.oc-info{display:grid;grid-template-columns:1fr 1fr;gap:1mm;border:1px solid #c49b6e;border-radius:3mm;background:#fffbf3;padding:1mm 1.5mm;margin-bottom:2.2mm}\n.oc-info>div{border:1px solid #87a17e;border-radius:20px;padding:.8mm 2mm;display:flex;align-items:center;gap:5px;min-width:0;min-height:8mm;white-space:nowrap;font-size:10.8px}\n.oc-info b{color:#a7242a;flex:none}.oc-info span{font-weight:900;overflow:hidden;text-overflow:ellipsis}\n.oc-info .oc-date{grid-column:1/-1;justify-content:center}\n.oc-grades{width:94%;margin:0 auto;border-collapse:collapse;table-layout:fixed;flex:none;font-size:11px;line-height:1.12}\n.oc-grades th,.oc-grades td{border:1px solid #657369;padding:1.15mm 2mm;white-space:nowrap}\n.oc-grades th{text-align:center;background:#0c5a38!important;color:white!important;font-size:12.7px;height:7mm}\n.oc-grades th:first-child{width:59%}.oc-grades th:nth-child(2){width:20%}.oc-grades th:nth-child(3){width:21%}\n.oc-grades tbody tr{height:6.2mm;background:#fffdf8}\n.oc-grades tbody tr:nth-child(even){background:#f8f4e8}\n.oc-grades td:first-child{font-weight:850}\n.oc-grades td:nth-child(2),.oc-grades td:nth-child(3){text-align:center;font-weight:900}\n.oc-grades .oc-total{background:#dcefdc!important;font-weight:950;height:7mm;font-size:12.2px}\n.oc-grades .oc-level{background:#fff0ed!important;font-weight:900;height:6.4mm}\n.oc-note-guide{text-align:center;margin:1mm 2mm 0;font-size:8px;line-height:1.3;color:#7b6c58}\n.oc-bottom{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;gap:2mm}\n.oc-ribbon{position:relative;width:max-content;max-width:90%;margin:0 auto -1.5mm;padding:.8mm 8mm;color:white;font-size:12.5px;font-weight:950;border-radius:20px;z-index:1}\n.oc-ribbon:before,.oc-ribbon:after{content:\"✥\";position:absolute;top:50%;transform:translateY(-50%);color:#b82c31;font-size:16px}\n.oc-ribbon:before{right:-6mm}.oc-ribbon:after{left:-6mm}\n.oc-red{background:#b3292a!important}.oc-green{background:#12683d!important}\n.oc-notes-field{border:1.3px solid #ac2a29;border-radius:4mm;min-height:21mm;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:1.1mm;padding:3mm 4mm 2mm;background:#fff9ee}\n.oc-notes-field p{margin:0;width:100%;font-weight:800;line-height:1.45;text-align:right;display:block;white-space:normal;overflow:visible;overflow-wrap:anywhere}.oc-note-primary strong{color:#9b202a}.oc-note-secondary{border-top:1px dashed #d5b89a;padding-top:.7mm}\n.oc-evaluation-field{border:1.2px solid #1f7142;border-radius:4mm;height:19.5mm;display:flex;align-items:center;justify-content:center;padding:3mm 5mm 1.5mm;background:#f3f7ea}\n.oc-evaluation-field p{font-weight:800;font-size:11.1px;line-height:1.48;margin:0;text-align:center;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}\n.oc-foot{display:grid;grid-template-columns:1fr 1fr .72fr;border:1px solid #538153;border-radius:3mm;background:#fffaf0;padding:1.7mm 1mm;min-height:21mm}\n.oc-sign{display:flex;align-items:center;flex-direction:column;justify-content:space-between;padding:0 1mm;text-align:center;min-width:0}\n.oc-sign:not(:nth-child(2)){border-left:1px solid #539053}\n.oc-sign b,.oc-stamp b{font-size:10.5px;color:#a9252b}\n.oc-sign strong{font-size:10px;line-height:1.1;white-space:normal}.oc-sign span{font-size:8.5px;white-space:nowrap}\n.oc-stamp{display:flex;align-items:center;flex-direction:column;gap:1.5mm}\n.oc-stamp i{display:block;width:14mm;height:11mm;border:1px solid #478453;border-radius:50%}\n.oc-tools{display:flex;justify-content:center;margin:10px;gap:9px}\n.oc-tools button{border:0;border-radius:8px;background:#137247;color:#fff;padding:11px 23px;cursor:pointer}\n@media screen{body{background:#e0eaed}.oc-page{box-shadow:0 8px 27px #143a4f35}}\n@media print{body{background:#fff}.oc-page{margin:0;box-shadow:none}.oc-tools{display:none!important}}\n.oc-logo img{display:block;width:100%;height:100%;object-fit:contain}\n.oc-logo.oc-ministry .oc-real-emblem{width:19mm;height:17mm;filter:invert(18%) sepia(70%) saturate(2300%) hue-rotate(334deg) brightness(92%)}\n.oc-logo.oc-vision .oc-real-vision{width:35mm;height:18mm;object-fit:contain}\n.oc-logo.oc-school{display:flex;align-items:center;justify-content:center;min-height:21mm;border:1px solid #a2b58a;background:linear-gradient(135deg,#fffdf3,#f1f8ed);border-radius:12px}\n.oc-logo.oc-school strong{font-size:11px;color:#19583b;line-height:1.6}\n.oc-photograph{position:absolute;left:5mm;top:67mm;width:200mm;height:200mm;object-fit:cover;object-position:center 51%;opacity:.14;z-index:0;pointer-events:none;filter:saturate(.76) sepia(.18);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 23%,#000 77%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 23%,#000 77%,transparent 100%)}\n.oc-photo-credit{position:absolute;left:15mm;bottom:6.7mm;font-size:6.5px;color:#867d6b;z-index:5;max-width:150mm;white-space:nowrap}\n\n</style>";

  const documentHTML='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>شهادة رصد درجات الرياضيات — '+safe(student.full_name||'الطالب')+'</title>'+
    style+'</head><body><main class="oc-page" role="document">'+
    '<div class="oc-pattern"></div>'+ '<img class="oc-photograph" src="'+photoURL+'" alt="" aria-hidden="true">'+ "<svg viewBox=\"0 0 840 240\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" style=\"position:absolute;bottom:16mm;left:6mm;width:196mm;height:62mm;opacity:.22;z-index:0;pointer-events:none\"><path d=\"M0 210 L58 160 L121 198 L173 152 L250 201 L340 175 M510 205 L570 148 L640 198 L711 158 L840 212\" fill=\"none\" stroke=\"#b08b5a\" stroke-width=\"7\"/><path d=\"M10 208 L20 113 L99 113 L109 208 Z M35 112 L35 86 L55 86 L55 94 L70 94 L70 86 L90 86 L90 112\" fill=\"#d2b083\" stroke=\"#9c784f\" stroke-width=\"3\"/><path d=\"M48 210 V176 Q60 164 74 176 V210 M20 139 H100 M20 162 H100\" fill=\"none\" stroke=\"#a18055\" stroke-width=\"3\"/><path d=\"M776 216 V106\" stroke=\"#718e5b\" stroke-width=\"6\"/><path d=\"M777 119 Q730 56 697 86 Q739 86 777 119 M777 119 Q824 54 840 89 Q801 83 777 119 M777 119 Q716 110 720 148 Q738 118 777 119 M777 119 Q832 114 835 145 Q808 118 777 119\" fill=\"none\" stroke=\"#6e925b\" stroke-width=\"5\"/></svg>" +'<div class="oc-flag oc-flag-top"></div><div class="oc-flag oc-flag-bottom"></div>'+
    '<div class="oc-knot tr"></div><div class="oc-knot tl"></div><div class="oc-knot br"></div><div class="oc-knot bl"></div>'+
    '<div class="oc-content">'+heading+
    '<div class="oc-title">شهادة رصد درجات الطالب في مادة الرياضيات</div>'+
    '<div class="oc-year">العام الدراسي ٢٠٢٦ / ٢٠٢٧ م</div>'+info+table+
    '<p class="oc-note-guide">الاختبار التشخيصي خارج المجموع. تظهر البنود غير المرصودة بعلامة (—) ولا يُحسب الإجمالي النهائي إلا عند اكتمال جميع عناصره.</p>'+
    '<div class="oc-bottom">'+noteSection+
    '<section class="oc-evaluation"><div class="oc-ribbon oc-green">التقييم العام</div>'+
    '<div class="oc-evaluation-field"><p>'+safe(evaluation)+'</p></div></section>'+foot+
    '</div></div><div class="oc-photo-credit">خلفية فوتوغرافية: Travelforever13 / Wikimedia Commons (CC BY 4.0)</div></main>'+
    '<div class="oc-tools"><button type="button" onclick="window.print()">🖨️ طباعة / حفظ PDF</button></div>'+
    '</body></html>';
  return window.AfaqCertificate.doc({...window.AfaqCertificate.defaults(),orientation:'portrait',title:'شهادة رصد درجات الرياضيات',name:student.full_name||'—',section:(student.class_name||ofState.className)+' — الفصل '+ofTerm(ofState.term),activity:'الدرجات والتقويم',reason:evaluation,detailHtml:info+table+'<p class="ac103-small">الاختبار التشخيصي خارج المجموع. البنود غير المرصودة (—)، ولا يُحسب الإجمالي النهائي إلا عند اكتمال جميع عناصره.</p>'+noteSection});
 };
})();
