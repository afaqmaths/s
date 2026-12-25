/* Afaq Comprehensive Educational Academy V5: independent subject routes with existing server-authorized content and records. */
(function(){
'use strict';
const subjects=[
 ['math','الرياضيات','الرياضيات التفاعلية','π','math'],
 ['islamic','التربية الإسلامية','القرآن والسيرة والحديث والقيم','📖','islamic'],
 ['arabic','اللغة العربية','القراءة والأدب والنحو والشعر','✒','poetry'],
 ['english','اللغة الإنجليزية','القراءة والكتابة والمحادثة','Aa','english'],
 ['science','العلوم','الفيزياء والكيمياء والأحياء','⚛','science'],
 ['social','الدراسات الاجتماعية','التاريخ والجغرافيا والحضارات','🌍','geography'],
 ['technology','تقنية المعلومات','التقنية والبرمجة','⌘','technology'],
 ['arts','الفنون','الفنون والتصميم والإبداع','🎨','arts'],
 ['life','المهارات الحياتية','السلوك والأخلاقيات والمهارات','🤝','ethics'],
 ['music','المهارات الموسيقية','الإيقاع والأناشيد والثقافة الموسيقية','♫','music'],
 ['sport','الرياضة المدرسية','اللياقة البدنية والألعاب الرياضية','⚽','sport']
].map(([id,title,desc,icon,theme])=>({id,title,desc,icon,theme}));
const themes={
 national:['القيم الوطنية','#8b2532','#17694b',['🇴🇲','الانتماء','المواطنة','المسؤولية']],
 science:['العلوم','#104b64','#168c90',['⚛','🧪','🔬','🧬']],
 scientists:['العلماء','#634921','#aa8040',['🔭','الخوارزمي','ابن الهيثم','ابن سينا']],
 math:['الرياضيات','#102c63','#365eb1',['π','√','∞','△','∑']],
 geography:['الجغرافيا','#20594c','#549d7b',['🌍','🗺','⛰','🧭']],
 space:['الكون','#151b45','#6956a7',['🪐','🌙','☄','🌍']],
 islamic:['التربية الإسلامية','#154a38','#218568',['📖','القرآن الكريم','السيرة النبوية','الأخلاق']],
 ethics:['الأخلاقيات','#315d45','#70a274',['الصدق','التعاون','الاحترام','الأمانة']],
 poetry:['الشعر','#60415e','#b07991',['✒','الأدب','القصيد','البلاغة']],
 preIslam:['التاريخ الجاهلي','#69472a','#c39c60',['🐪','الأسواق','الشعر','الحياة العربية']],
 islamHistory:['التاريخ الإسلامي','#295b51','#aa904c',['🕌','الحضارة','العلم','المخطوطات']],
 modern:['التاريخ المعاصر','#294761','#6f91ac',['🌐','📰','التاريخ','التحولات']],
 english:['اللغة الإنجليزية','#284c8b','#4d90be',['Aa','ABC','Read','Write']],
 technology:['تقنية المعلومات','#43357b','#7362b5',['⌘','{ }','01','💻']],
 arts:['الفنون','#85375f','#c97797',['🎨','✎','♫','✦']],
 custom:['عام / مخصص','#34495e','#7b99af',['✦','معرفة','اكتشاف','إبداع']]
};
const sections=[['books','الكتب المدرسية'],['lessons','الدروس'],['worksheets','أوراق العمل'],['videos','الفيديوهات'],['questions','بنك الأسئلة'],['exams','الاختبارات'],['exam_models','نماذج الاختبارات'],['library','المكتبة المعرفية'],['activities','الألعاب والمسابقات'],['initiatives','المبادرات'],['young','المعلم الصغير'],['live','الحصص المباشرة'],['links','مصادر وروابط']];
const PAGE='academy_',GROUP='بوابات مناهج أكاديمية آفاق التعليمية الشاملة';
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const https=v=>{try{const u=new URL(String(v||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const unit=(id,type)=>'afaq:portal:'+id+':'+type;
const find=id=>subjects.find(s=>s.id===id);
const isSubjectPage=p=>typeof p==='string'&&p.startsWith(PAGE)&&!!find(p.slice(PAGE.length));
const JOURNEYS=['academy_teacher_math','academy_teacher_subjects','academy_student_math','academy_student_subjects'];
const isPage=p=>isSubjectPage(p)||JOURNEYS.includes(p);
const canManage=()=>isAdmin()&&!!auth.token;
let pub=[],admin=[],loaded=false,busy=false,adminBusy=false,notice='',error='',editId='',adminOwner='',selectedSection='all',publicError='';
function settings(id,rows=pub){
 const original=find(id);
 const defaults={theme:original?.theme||'national',main_url:'',small_url:'',small_lines:'',interval:6,description:original?.desc||'',title:original?.title||'أكاديمية آفاق التعليمية الشاملة'};
 const row=rows.find(r=>r.kind==='library'&&r.unit===unit(id,'settings'));
 if(!row)return defaults;
 try{const x=JSON.parse(row.body);return {...defaults,...x,theme:themes[x.theme]?x.theme:defaults.theme}}catch{return defaults}
}
function resourceRows(id,rows=pub){return rows.filter(r=>r.kind==='library'&&r.unit===unit(id,'resources'))}
function decodeResource(r){try{const b=JSON.parse(r.body);return {section:sections.some(([k])=>k===b.section)?b.section:'links',description:String(b.description||'')}}catch{return {section:'links',description:String(r.body||'')}}}
function themeBlock(id,override=null){
 const s=override||settings(id),t=themes[s.theme]||themes.national;
 const main=https(s.main_url),small=https(s.small_url);
 const lines=String(s.small_lines||'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean).slice(0,30);
 const seq=lines.length?lines:t[3];
 const interval=Math.max(3,Math.min(30,Number(s.interval)||6));
 return '<section class="academy-theme-pair" data-academy-seq="'+interval+'" style="--ac-a:'+t[1]+';--ac-b:'+t[2]+'" aria-label="'+esc(t[0])+'">'+
 '<div class="academy-theme-small">'+(small?'<img referrerpolicy="no-referrer" src="'+esc(small)+'" alt="'+esc(t[0])+'">':'<div class="academy-theme-mini-symbol" aria-hidden="true">'+esc(seq[0])+'</div>')+
 '<div class="academy-theme-label" data-academy-slide="0">'+seq.map((v,i)=>'<span'+(i?' hidden':'')+'>'+esc(v)+'</span>').join('')+'</div><small>'+esc(t[0])+'</small></div>'+
 '<div class="academy-theme-large">'+(main?'<img referrerpolicy="no-referrer" src="'+esc(main)+'" alt="'+esc(t[0])+'">':'<div class="academy-theme-symbols" aria-hidden="true">'+t[3].map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>')+'<h2>'+esc(t[0])+'</h2></div></section>';
}

/* Two synchronized images on the academy homepage; preserve the original Oman artwork. */
Object.assign(themes,{arabic:['اللغة العربية','#60415e','#b07991',['القراءة','النحو','الأدب','البلاغة']],social:['الدراسات الاجتماعية','#20594c','#549d7b',['التاريخ','الجغرافيا','المواطنة']],life:['المهارات الحياتية','#315d45','#70a274',['الصحة','البيئة','المهارات الشخصية']],music:['المهارات الموسيقية','#68457a','#ad85bd',['♫','الإيقاع','الأناشيد']],sport:['الرياضة المدرسية','#215b75','#55a1a9',['اللياقة','الألعاب الرياضية']]});
const HOME_ORDER=['islamic','arabic','english','math','science','social','technology','life','arts','music','sport'];
const HOME_BRANCHES={math:['الأعداد','الجبر','الهندسة','القياس','الإحصاء والاحتمالات'],islamic:['القرآن الكريم','الحديث الشريف','العقيدة','الفقه','السيرة النبوية'],arabic:['القراءة','النحو والصرف','الشعر','الأدب','البلاغة','الإملاء'],english:['القراءة','الكتابة','المحادثة','القواعد','المفردات'],science:['الفيزياء','الكيمياء','الأحياء','الكون','العلماء'],social:['التاريخ','الجغرافيا','القيم الوطنية','التاريخ الجاهلي','التاريخ الإسلامي','التاريخ المعاصر'],technology:['الحاسوب','البرمجة','الذكاء الاصطناعي','الأمن الرقمي'],life:['الصحة','البيئة','الأخلاقيات','المهارات الشخصية'],arts:['الرسم','التصميم','الزخرفة'],music:['الإيقاع','الأناشيد','الثقافة الموسيقية'],sport:['اللياقة البدنية','الألعاب الرياضية']};
let homeExpanded=false;
const HOME_SUBJECT={math:'math',islamic:'islamic',arabic:'arabic',english:'english',science:'science',social:'social',technology:'technology',arts:'arts',life:'life',music:'music',sport:'sport'};
let homeIndex=0,homeDue=0,homePaused=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true,homeCycleKey='';
function homeSlides(cfg=settings('home')){
 const keys=[...HOME_ORDER];

 return keys.map(key=>{
  const subject=HOME_SUBJECT[key],base=subject?settings(subject):{};
  const shared=base.theme===key||({arabic:'poetry',social:'geography',life:'ethics'}[key]===base.theme)?base:{};
  const own=cfg.theme===key?cfg:{};
  return {...shared,...own,theme:key,main_url:own.main_url||shared.main_url||'',small_url:own.small_url||shared.small_url||'',small_lines:own.small_lines||shared.small_lines||'',interval:own.interval||shared.interval||6};
 });
}
function homeDuration(cfg=settings('home')){return Math.max(3,Math.min(60,Number(cfg.home_cycle_seconds_v83)||3))*1000}
/* V125: independently editable public links and an exam photo. */
const NEWS_BASE='https://afaqmaths.github.io/s/afaq-platform-v5/';
const NEWS_DEFAULTS=[
 {title:'صورة الاختبارات',url:NEWS_BASE+'assets/exams-2026-2027/exam-classroom.webp'},
 {title:'الاختبارات النهائية',url:NEWS_BASE+'exams-2026-2027.html#exams'},
 {title:'الإجابات النموذجية',url:NEWS_BASE+'exams-2026-2027.html#answers'}
];
const newsImage=cfg=>Object.prototype.hasOwnProperty.call(cfg,'news_image_v125')?https(cfg.news_image_v125):NEWS_DEFAULTS[0].url;
function newsSlots(cfg){
 return NEWS_DEFAULTS.map((d,i)=>{const n=i+1;return {
 title:Object.prototype.hasOwnProperty.call(cfg,'news_label_'+n)?String(cfg['news_label_'+n]||''):d.title,
 url:Object.prototype.hasOwnProperty.call(cfg,'news_url_'+n)?https(cfg['news_url_'+n]):d.url,
 visible:cfg['news_enabled_'+n]!=='no'
 }});
}
function newsLinks(cfg){return '<div class="v125-news-links">'+newsSlots(cfg).map((s,i)=>s.visible&&s.url&&s.title?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+(i===1&&s.url===NEWS_DEFAULTS[1].url&&!(window.AFAQ_EXAM_RELEASE_2026?.papers||[]).length?'<span class="v125-news-soon">قريبًا</span>':'')+'</a>':'').join('')+'</div>'}
function newsAdmin(cfg){return '<label>صورة جديدنا (HTTPS)<input type="url" name="news_image_v125" value="'+esc(newsImage(cfg))+'"></label>'+newsSlots(cfg).map((s,i)=>{const n=i+1;return '<fieldset class="v125-news-slot"><legend>الرابط '+n+' (اختياري)</legend><label>عنوان الرابط<input name="news_label_'+n+'" maxlength="80" value="'+esc(s.title)+'"></label><label>الرابط HTTPS<input type="url" name="news_url_'+n+'" value="'+esc(s.url)+'"></label><label>الظهور<select name="news_enabled_'+n+'"><option value="yes"'+(s.visible?' selected':'')+'>إظهار</option><option value="no"'+(!s.visible?' selected':'')+'>إخفاء</option></select></label></fieldset>'}).join('')}
function makeHomeCarousel(home,row){
 const cfg=settings('home'),slides=homeSlides(cfg);
 if(!row){row=document.createElement('section');row.className='afaq-national-top-row';home.prepend(row)}
 row.classList.add('academy-reverse-national','academy-home-carousel');
 row.setAttribute('aria-label','معرض آفاق التعليمي المتجدد');
 row.dataset.academyHomeCarousel='1';
 const custom=document.createElement('div');custom.className='academy-home-slide';custom.hidden=true;row.appendChild(custom);
 const urgent=document.createElement('aside');urgent.className='academy-urgent-card v125-news-card';urgent.setAttribute('aria-label','المستجدات');
 const rawLabel=String(cfg.urgent_title||'').trim();const label=(!rawLabel||rawLabel==='المستجد')?'جديدنا':rawLabel;
 const image=newsImage(cfg);
 urgent.innerHTML=(image?'<img src="'+esc(image)+'" alt="صورة توضيحية" referrerpolicy="no-referrer">':'<span class="academy-urgent-symbol" aria-hidden="true">✦</span>')+'<div class="academy-urgent-copy"><strong>'+esc(label)+'</strong>'+newsLinks(cfg)+(canManage()?'<button type="button" data-academy-manage="home">تعديل جديدنا</button>':'')+'</div>';
 // V100: animate the news illustration independently of its text and links.
 const motion=document.createElement('div');motion.className='academy-news-motion';motion.setAttribute('aria-hidden','true');
 motion.innerHTML='<span class="academy-news-halo"></span><span class="academy-news-halo academy-news-halo--second"></span>'+Array.from({length:4},(_,i)=>'<span class="academy-news-ray academy-news-ray--'+i+'"><i>✦</i></span>').join('')+'<span class="academy-news-sweep"></span>';
 urgent.prepend(motion);urgent.classList.add('academy-news-animated');if(image)urgent.classList.add('academy-news-has-image');
 row.appendChild(urgent);
 const bader=document.createElement('a');
 bader.className='academy-bader-card';bader.href='bader.html';bader.setAttribute('aria-label','دليل المبادرات — صفحة مستقلة لانتخابات المجلس البلدي');
 bader.innerHTML='<img src="data:image/webp;base64,UklGRp40AABXRUJQVlA4IJI0AACQtACdASoEAcMAPiEOhUGhhe5vpgYAgSh8VTYAaT8ObE+t3Zd7H8rvyq+WO2P6r+/f3j/efubx0nAePB7J9qPzJ/rvyr/3n+1/LL5s/pH/Ue45+t/9m/ML+ze6T7ov7n/2PxA+F/7R/1r/c+8/+rvuV/0H7He5b/ev916YHs++g9+xXpt/67++/vp9PP9t/3f+a/1H7//F3g6HE/7b+R37pesP4180/WP7R+wv9//8H+a+RL83+xv1b9Tf3H81v4j8FfWN57+U/8w/bf43/o35nfzn9aPe/48/uP5pfzr5EfzT+W/zj8mf5d+z/1n/Ofzz7KPSmtB/VfUX98vpP88/Lv+Wftv9Ovw38t/M3+Uf//6H/iP8j/PPzO/ofwn/yj8vP5L///ek/o/lceof277gPsX/Iv80/Ln+Y//n5+vzL84f47///+b9Dfq/+pfnD/Nf///7P0i/Un+Zfrt/z/5T//v+x9w/8K/P/+Kfdb0nf24BXYNkxGATNuS78af+ujQ9wrMA/hGrYq/LFM677AQrmMRjiUb6w+7+HXgd20Wf+ap/QsV5p4d5VSVDx5KhqgFGVX2H2Vv2oqPDj9JTZBHn1ZTwoNkAasvtLGGKJX/gP1JWhFDIaB2/qX/BbQTS+AciWES/jbQLp+PNvb8LXd/hjEz/i36OpvM2h+clJh5CAjYsgOQ3BAYEHGhMmNFxFVjJGFARftzb31lPE2mY4BHl6hDSYVA6CVvX5VUMUCjtIpB46Y3PsumcTfW0Fn27cadhljr/Rvhel/hd+qKlsT/K7cIXAPZU+E2EF+LBfUZkJ6rHossDQerS5XBeWcAE3OGXff/DB9kOr+BZn1vdL6GiMVSKqM0MZkcGr6W6AjOhJv/i+UL/rjVlJQc3TLO68HVZ9yNVWxc5nyJY8+W84p3lOTUC8yhUtXNJBGgHyEnwOx3tVDJ+NQVsjuxl1GJ3wEaJ/7yo8TK6X3GoR+ydCaG1Y8bSEh5KC2HPwPsMvzYi/Fk1YKS1qq150uu8a8gkvTI7rcdCVtgI2EwkDzoEDkl4D8IXIscBVXfu2XACgF6tk0ZImDR0Ju68jxeKA35kd4b6tRxIwloHzfs7eC06OLN5hqEWcMSd6ZQhTCCvJ3fFmr7EREVaLF74gU1YzXvX5LaeTkvigFP4v1Gy7aZOJ776XyfkJ3ZAHd31J43GgG9breKB049Nnm1Gstg9vuIUV58MFkIuFoH14JaXRIDSrZWrcwb+vna4t3LaC7jUsEpJki9t+Y9hs79mcRZ4U+2WnXtet0Zjray1I6ha5yNJ0DcQS4VLAfiNijtR8ajo3bdNmzQGqCO5pfmsL/ujEISj9EiZQ80nRB3AprQFqqLeqlLuAE6YwbWIoMd0BBiAev9jCIuTLaZmzevjyRq9xGIhJlv6YwU+KYvkfNBNFF8H3WPjSdXIfMui6i1Qz5+VtMmQMquJrmnc+bdxjmZ+16YNxIs7YsXNDjzo+jI7GA8Fy69l8c12ELh5FL49RPQ8m1AV4ijn1zObNgRHlzJJvaRtF7xzzJ6oUpRYmllpnVMhQT2gtvmRPt5NTZL1WyFpH9EJwj3CaiQyvRzdx0MZJjS1j9ibB0KPL2aPhwPYTAdVKYmZ/Rn5FmpCGxmUzVxgu0n/x8uP9v/jPTF0T8IgbpUyPkNHcqWzvvqtUByEpqfh4nxpLOfM8HYEJ9APxJFYE7MBI855b7ObEOZkmpUoYuQPTtvrgNWgSIGc0D2JD9cOLnT2cnTJe+39LVPWusHK7CrvUtusK2t1s0marHtFrg6PBpetJtZ7+qg/dJ71oNNfGZ11wmYL0urzwN/OmYzTY8IXH6sFuBQgwu+Po5SeqASPkeBJ7xEMaanrY89KXcTxL5SJDS6/XQe1Y+gaxx5GUA73CreYr1NIRY0q10ndZVy9HI1gBUSIr3PDP45W3awAAP7/CQBmqLC3Ce9x2iHRngUcF4+MWKzYaZn6TT3uLh3uNuUIDY58XgTHwOzMKxSUxI8ZHh07dijyNxUNYaOtHD6Umtk45c5UltPrVfFnVvZ1vwH9nGSKiGn5x92NwihElZ9hDAScmDtE3+HlLG8BnafSvdv/IeL19E3UJm/+hs6kol2NzfgQDfoJo0qc662XwLwhsrwntxSz9BxZ9bYVmA83p+A7gOhuCA5A3aAwiBRJn+PAU0WfbphcFOynEupEKtnmuNeSTJgkNndpefMZpkNYJjxYKfnya+JmJdKy6Q87/oNl2OUyVv2+t9Mpd8vAXOzUs1ovkeg98EekRbEmND8lJ1HKITvGbeJ0wKt72fr0SzwBy90xYeCQ1bdEVRoeMTMFl5Bk4/bE+0GCiXLJFcjePUxkWyMdS1iegZK8jDMHWzreFFKoKYHaoK2JFm+Fw8CH6PrQYK19xTyIJtdtMVypGBFioWmHwizB4kfTOaosY2abWrt+R0hT0zUHALa7Vg2/U9i5Mu2dyC4ktjvR94wxDIWCPfpOjU3cJMtOvSvJSQct2ZGV39qFE2PYXC7dOP0j1hCGdDX+pH83oQGoYTFArXHAeaBjMCG2oXtF0MeH3y6Fru40rpnYBq2jHnRl3AxX5QKeNpDImpeMbQLSyofNAymaUXs1m07CsSvc0kK9nynhZd6NEzi8N6bPrK5PXJ51aUetF9E7pLeho0Z6pNrPr8SLh67pGWx8pOTlZ0IiIaGj/ZCqMD0Fhc00HD9fag8Jq9w4f5YX3HhhNwG4NzxdFj8S/JLQD7V+ISsVoV7i6iHiFhXAq6FAvJa9GTOqbBc2xXqtA+kIz3EZ4AT1Ep+YipRzd2lffq8RHoZit/ZtuxLvQGsu72MII3FJQyEuchK2ncALxTlg/769cO0WIgfuSOaYSII8XegaHCXPaUZDxe5eYOz9iG35Hm0IBcCJtrTiEb5TRdrl9+YEb6GEW+wyjb8OjWAmngYqxmzP8W/BR5GdDUqyFW42jPCOFZdtWsPcyrqK2ANxa8KW6XfIUqleGjwy9ZqbdMEK14ZnzR7HfFfMurQrOkLaavcYYUC0o087q+YQdfFCZdEWCgdAs/DKYNgMwfddGrNL49eaTuWjhv1lF6NWlxlb25KVEjv16A+/d32ab5BDeVvNDQBxKnMxXY4CifO/chOE1ImmRMSsBzwdvohpML1I37o3CeFalYOsVEompXaJL4NKYADrpVLLk25o9aK7hlj6RjoZPP+SPX3KL5ZTWqggEjuKhVnJ22JRdrMRpPd7U9ZfKHJ5VH5+2Okphw9TkL8jwt1qTEeoismWxC14gHVlkToQG/5eKTdATZtZfyCejK3RxDcNW2lSLuTXW4ygF86tnhG9pupyb3ke8cUci4S7n1LekcfSTz/4xHMCGQ1A/ClNsNW1w6bSxzEIC73Z3DxO821x3Cj47Qs5KrVrPzf3IdUIE5vkLuGMEUXiIt07jcm+A4UlQT5sikP97DaL82MruKufJ+h+6VsSaZDuhKfpmGaOfT5Jp3hhK/+d8IrB9P8xGvRP+DZOY/pdIQzbZkaZng9FXG7J7yz1+ctMZjnrI/BAA6WlbydHX+djcpubbqFvZkP7Al71m7muIzfXv7KG+hMp2A/eM5ff8W37Im6+AExXYpMHtjn9vobJ11tTojCaoFwUDqCa7ikhSmoLADjNvTw9wxW4aeYj+ErV3t2SBfRwgHD19O37Pdn6GLhl7o3xhjjLvODnf4rA1e3dxDeuHhIP0HLxOZK6cfpfnzW9wgiFOShE8udAZbFT6V1X/LryHdNkhfIKsFpKOttBQkLXw1KGiJT9X9ye0et7RnQRgpADgZGTUqJz6oVRRSEUYhQAG4Rx24ztNgRZbviTNnwczck4rFdoFXlMknXu6/b3vJZtq/kTgAwqbnjiOmUa59iUNNgxKcKR+MlOH2UtNueVmZ3BKbiQFLNDUPWL8Gy/XcXu4OWtstbaDzkj8Im10t/eU4k/pUKNN7zZvQQqJ+HfVpwfuXxkSMsurKeQTnNPxhoP7O3I4DYAmMnkIpbhZ3I1c4qqOfNhRHvX5qYB0xo1NwzO0ANXE/dFD4Y2F6/EI/oclFj0JAZLi5k7f5VnV7e6T7e8tMAUfV5NHRXUQRp7XxehvQLlXndpbLCqJohSQUBMlw0AaWbzeA3j3L3EzvyVr3bAr0rMoM03+ArbXtw8Z2kbqIDFW6XcAighfwDThYn6oAigYsJCotASGr4WbvEiFZkFe+AqOVWkjINzUEdtmiiONPRtQX5sTiY+m/igAyx/QMNcyBBnChXAK6D368OgxKfQj+8lDda7UsBs0amP3LDmyMJxXr2UWATOtfJV8Zi0au3JDp5jQ5WTXM6mBE8bEQB/dR0vIYRxwHHPs2wo8tCwj5ugZ48prqL4e4PC4n2n0AAl8cSjTpayTk9LViNY+1svqr3xS9SkkaNOR1J0aavI2IPAXAT8W84qX4y9S9Gym1IcrRpa8x/ZEZ07E8gTcpF1nUJv44uNnZCDkAmgDXCXHMhk6C1c9hbBQhYkbd+8cM5LPiMTJV3nOtEeE0q1saqTEvwAhadjOdoj36P6x+wtUNRmH7TFecZ2Vw0QvgWEEMAaXlHM5gRF5qfnAgK0rp1CboXcql4za+h8zdMdCdS3HhBMP7BynXfFJMP+iG/8PVdngGntv2Lvw9/tF7yWWdu5Pdy4HsaO3zfw6AAJImxIJndNHYEOwyQxIl7eZ0RmcUDx5C1a59GioJspNMnC37VJ7R7H4AQA0hc9pVzblVMlEaTrxgQVG7IDF0p0d68TlXsFOmJKOSqsMX+R+KbzsIaRpZgtPvuLnSEtfCAfjcllKQ7yLns2abuNKywyxoPOtss31TLqmF8eD+QrGceOnk4qipmRiKGdBF8133U74fvCsZm7o/KfDvOKRvV0Ej7xXDc/t9ripOTH1bodf549PW1rHimBCzNaTZGltFqmn3zaShy0LgPynP8s1EygCzRkJ8VEe/FtBGnwboFezTKhQzftPuibNpLK21M7hhyVlHw+g3k2aF2FKM//nIFnVRjS9d3Wyf8gaux3VmVbh7S+UMPd1uuH4SQdsNFOhwhn/pu7PCauiBjVUkvi6q8Qv/+Py6J4nSsIHSFvhaZXiPPbMm6wo5BNEWpQ07oVwGTlsDawpbxd1fyODNa7IKWDdEaQ0snfC0dyEfG0D2P+Z2KegiICPsAXPkiMRjbIqxxxp4ZyPBSz7qGfeSPfrvvuBbCzTyuMKzjZ7ydiNxAvY5YtwVDoGe8kOXcj79mApWnUkUPf5k7AkcHEnu6Hk8NFOyZvfZvWd2XIAU072J372/N1vZeo+sNR0pk8bhCo002bE5xKD12vLkpy4IzUbvFNBxOS/KLGzDebeUJBWIyToqEu7F53k26JYqEgI2fJ8UguI60pnpLd7Snz9zycsBmG51lYbYnxVIYNO11DVhjJe87hjRjFBUt9qC/nQuFXi52pWiVRjGEJtmXp2n2/WsjzqXJkqyV018/TzTuJ9+MiaAgQz8A0TS6Emi3XPCZ4YUHqPlMHSXZuvu4xjFM5zFDgdICJJWzoMM+kLC0pKNdLj1fByBVpNNt35WqelryRugwlxbLfYvAtyjj/+uGKWDzkxziIBWS0QBMISTLe+Z2VNueMaIQZfFZXKghVHhBXkftjR7v6qZEZAe0VQ23MlmMMNr0av17ntAVZls1eVYxuVjs3pcN69tuhf5HFNtdyjLQJ0CMu+4lUf/NHhagxXx9ZgQoX5p4RIyXs+brzZVqA/RuqJu7BZGxvRy+NuqXS8egYpMFlO8a0HHCQ3tiMvpKtXF2NT+KAgyvx3USDO8wBKbMkRakPl6KJxPM/4CEUsHCQYCU8xvkoGJp1NuXgds79SiLgNVApwpynQMROB/k8fdBGepa8CGxwRR0TDekdvq6EyroZwq3byEkuScDSW0PB7rJd25W+SvkRNWD0fHD/5L68KSem+e2KwYWykf0cy5lgzdjiQ8PQpMPZ4lV4mn5YPZdXIhdiFi/KtHYFbLWBzLEi8Bs7xY5rFiQww+6a5axPvB5y3FJBXl79CMubS6gWq1m86A7ST6yCnAfc/FS63YOZGATDMcfw3Vvnnx2ORBbIX4XcDZf988HOPnY8MlnsomPRrVZglt4iai8xcKsBIlZHaaT8c1/hTd/dc8JxCcfDgDU5uXKPT0K8iPE9NGU42Gd3UbySW5lH0yDsmru3BA/pH+Hqu9/iMV31+FJxAMl25lUmWQxar2NolMpHgc6ONoMq2xive6efXLvPXclLalzkW4+JDI7fL2K7ZAFg3QD7EIQIkk6e6GY+/WmDcBcVETkreavQIIWVGQCGq9P3phf6hoFSwgGXDiV8NkPWyvLuyZbB9bBvr2Pjkg2JWyMu/lP0II82QcnLzWJ980VkY/31JzpkxsRDx9wIhpY5C0/iz80CAfumOkICx9+atnL7r12bYimvmiIORz13gouSHtqRZsyFbHs4NSi8DQe2mZ44yveTdvrEF1WWOyPkA9yYeHZ55gBXu2s6bHgjAHxHecAfupwqGNEiXCYhzt2dOAhooJq+PeSmLkhq4Auyb6YmpuMI/JV0eGaHquNBqCG77CRgxl2wk4TMg2uch6Te6FqNkX2/Q15i1Prst1qPEpYSQrx+b4k+R01O6K8zl+GntAShQP9+qQfLfxuw8qKGrOosn8e6/jHJm7dcWS0oujM3Ml5W4HomJXgPz9yN5bhcgK4bhy5Qwtfzs9U2zNtAQKURXlMZe/Cd9yBomDXd5dL/FLcu9AFYPatLHGzhbVq4Igye1MLsRQs0v5mwL0r3OEpvBAJnSiHlKvl1yoP6kPeNk+Yr8zWF6mcIDYcsbtyz/o32+/hW0kC9Q5LrhHx0AGob+9ifOQnberdSKLK2dDBmSF/O6Ipy+IU8G66It1jvCF9G79NGqMLfX1pq4vC0eQ1DM8rk3azkRRfTX94IM5OCLcVjdfV3Onr8IoSc1mftGmkGxhhOgLPDbWTLtj+iQtbX9XDLs+pD3Cm0jP3dSL0U2W/rBPWAUG7nj+kAl1Xbo7aMOwmXyRB1YpPBDdZ5oGjBDuJcH+Phzd581UV20eu9TiAq/E9jCq6BKoJysF3ChUtPB4LIp2jUMLmtr3PdoICuhfcoXCRHeOOzFh86+BsqeSOBAKVjURD0cMVASlNuSssQx1t+RpZ5w3yIDcIYoShcaSG3XcUVpwSDDZ2OG19tKLoc1v2YGLpF1CKsLjTgyFc1pcscR6cpfaR/1nqhOx297eINXT6ELzlUsfIDMKkSFgtiRmUdr55Y/nZpXJ21FpCeCNWXlnVRz+DBt5ndJLUyW21VZ1WDicR7WPgVrHSdZxrT/1kQeDdqnVdcuJQfVZmx2ywTAp9II1oCcjdU1C4bGZ/XqaeesoMAXRgyC9USaq2mtP0vtFlMPwuS3x1SzEM/S3z2TBa26pbhbqkrlLsCqWzZWgerUXOipuVA0ywntWbr8nqQ7Ksig65+H0+Op8apmDyTSKRgSNtJ+hq9RP2eJTqWE99HrIyxwbl2MXg6Cmu4ce48TzOBJg83nE8gODYtenDcgoJSEjS7Kc40I/Z655mJDJNsze7ubmjj70gJb7vOwK3vowiw67zEIsYUdpy+lasIKpB2lM7k1AQ6lsZ0fY0QgZX7txLlyHKpIp6kiPComC8DY4X1ZX/tPOIX+0vjE0M1zyidSydCxxTgJGpAQ3XzlDQcaLprL8vHZB7hb4VNnBHouop9tiX6AUpw+0yrjl4xOI49tEPsg4+Hv9vk2cPn8lKDUCM+btYj0WjL1kMG9aZ3pYkxKimQXVbgIYjPPD7PH89xT3F0M8aJHy9ur8Ak7K29PZW2f+rIECiiW+fqjcey2qKh6ncZ7OLXuanFMsKFJ2OY9lDKuc4aM732OD2Wl3OsOO1zeR8s6TibsVpeW+1r2i8MwkHpoX6rC4M+oCMIo1StDD1bdwC3IrdGqqqKfgvC1nxNVAkBAXkoz59zrvZnRDp7z+JkhKJ7E93kHnXfDvtzYGIGSTlRM9W/hoPpgFgPIKn142TxXGzexwq8q8cVLIRql5EB83Mv2Svry79G+KrJrRk0Mc2jNO0JxFBepG6+sGux9Jl5+AKfewtPCAT4DqAzVzzfS4jXen45Z+DfaonoK28B9Atg77eaC+8d8RHl3QbnUGCo81FUK6o1vHbN9sMZPQuGwVsu2ViGVPXEd8NCA/xjA/Zrzgg69kb/AkQdKkfwIfT7ZZQsZF1YNq7+p4uI3/1wR8Sy6u8IyI0ca81dgh/T94o4ufT8/50vCOsG1n/hdTHBoqej/kwysBZyCNphz/QlLjcKm1SOHgsHUoTPLBSZmRufmeyF4WbJlL02jgMT77LlkEzYokUyRQNYCaaG7fWfrwQ7aKyTLK7D1IVUuHX4yiNmU6o8i/tbaG0jGreEfytspu1kgEP1aGQE/FM4iyITujPBsq39pfFo/3mV20Ioz0T3NklPelF3hxMNqR7xfL5yjbB117XlV9ABAzv2uBZFVwjSoC5TrpqHbrBmd8zePcXZP7DX80+M+rW522/7q1kLPt9u9hYyyuNnq1FLSL9rU43erMPlbWnQqqSQ/k/cUriJ/s50HCBc3xGzI+Ij7EVycG4Wwc+y+mMiTQGl97DnmvL8MFllpQ6tXM483JjtCyfN3oDpD5gATDGxhXsG4d3eaSTNZrqWGDldKSp7kOcezn/H+Shdo/GOg4MPK2wjiP1dTy/E+HRnCephJ71uvfezm4weKJilFx8S731WCk4tTdMvuINh78wC6xZVHTvxKqHWJbSDJCOf7CxIrSQdwr8otQNd+O6yjygPlwChEMBXv5LCxKZB1Z8sniT4RpvfOu0fxJNcidrBeelbsTiEvFoH/5AxxD18uvju4pArS/3EHs+zTN/+vZ6sGlbx5ampQ6uQenu6vpQ6elKOR4WYXNHExvDC+xzptmUKk9LxULL5S4IU9S0vsd8m0FslAsQfn/0ubYki8VMqWJiQrySK5iJYsswKjUuvhb5/zEr2wZpecrQG33pusHvea31Z6tg5GunkCeTsAeVmnBgT03BTV3xfbsfS2iVD0l6KF5XS/3qkrVd4OHnzWuGyUXN/a6RHTvj98pd98DM4leSgqPeka2pCoudhMbxyTW1nl8jFfzB/Dfzq48JSBK52rKykfvQFaJpIdSZLfpLasjYr3899F9QX3WDzaeCcO5z5Y3ma2kWSLT0tnX5vZ0fH4dsNozwSk+UtHz4tspJic4j+rcsij8Uz868Aom3yoWscKP+3Y9PZA+cIcu77XdZbFKd8wLPuT/6XYyWCDUJcmzm45MvjR8LpHLBcYr8UskKsGD3rOPT/bO2jm4F0/Hj4KcZxDYjzgfqq0p9rgDfNN/ts4kL2EnZ6+gXnrQVjBnfb9vGalFi+6fA/VG6busOn77w2qBWhN+CyJH/7PhRIrJ9z3HVm1OSchQH9I3MGyXnMbz1j2kkYpjIkiJBX1AjdBSkAEpx+LkQJQdPxC5gucc+Z6DJ2qUT+Mk61fAhpsASQAmnIcRDNlRWALJ+ARvRYbR7izW3V4fXKnk4r+1roWEwRnZ4xORsfxo19f0iSXIAprJGTx9l3hsHLHFZcp8yVA5wwr5trrjeIUyJ66DPU+3V8MQpT1pbfiXGHxmdttyUX17nNj1/jBwJn5v3n60LxiZm/BGKJENS3KPLr9eMEVGy0M6t5JCwS4iLWbRgOtkuby4kKz1gpqDkKj+Y9wzcbvQ/qAQmRrOFDCWdSuISGXor2GOYzXpczPytAcGcmO4N1rzUvFtxgvpJG4SSFUcnl3EOHtt0cQu/j0gmhCgE5m9Awx0VpML6naftm/M0C0KyTGUWFW1PWma4LcQRkFriBosmoS4iNNIOg+prteJLmdCueuAO5URHM0BCMnBpLYldQqPl0h2LN8IwRcD5seoj0eepej9YlD3sS0jP3KlbGXcWGPwy9EjnQTOPMOdV3+6+XWgSQNFhKGNj30HFDRxENDExOrQDkvvKtzrDnVqIe1HlOInBh8BjElbnsVCBTF6VCwUS5sc40OaKy4XJWyslQCyEOzphJnRsYUIySzVy8hqXQvqjDba5eMHqvs7Sq0yjtI9aP9ThgegoFXE0lx/hv7tQ9DBNImmYy40qzKQR7rkxIBzUKy/f+Ph0HqGs6drmG+KHEOFA2e6AD/CgGOSp/qmcLQ5opUNbhvMoFP75POWcEHcHN969ysSADpIHYEmnN2ySZ4QeE0KtVmecOOkM8cv8hRNYxRwz81BaT3gZbsYwh7YBW/NFWLr7JZ32pYB3lK8FP4cnNSnUQjlph2/g2pphHWg+jk2QhYHEJ+vVRkcy3HaLyVvOKDKJe1LMmcCASuNQHGQIuByJV2FG2z0fvhwMcqtFX49phkcRRwoX1cxECry2efTjuK4tcgMRgwGm+UtjFZU7CnQPGrGRilZdEaodtEmpll0waqhgxjOKmO2RKuiFqdcmRwQMfs+A6dM9A113ZIFgc2whPGjcgjTQhZEPQSHxW98KGPU1w8Z+yRoxfEjxllIaJutujzimvQh/ocbIgsPZeAbi3EG1ScjnSOAJ8dHIJthW3z4d8W/Xx2E7oMJEIl6MYTM2vYkA67uXWTBZZ0qjaBteos5NjRYxmqiyKhqAfRKjBoxbLPy3mVQssRmw8v+PZSwgrIdQqWKKo6lqbfKhNdX+MQ/O/hK6c++D8SgLX0Xh9TlOYG65TNIkFKlQ6XNl9ILlOC9jo3qIlw4ekmp1sak/JplMS/Gblp0nQ58irejzTtl1KeLHCbHE7T6kjzyAlMSXc3jjNH1PPiPQRPjemBjSDKrEoOhRoZ8UV69M8xirMZ2nSWeJXDdVcQ51vHYk4gnKQJCneuk/EkN2dv8xDUW1Kvya5wPOLrrAEYZCn6wC5otA/Jb5YLCeIBp+tmBhKoKI0cqDXUran3rzkWwagc0cdwUH5Nolljl7CYmnm1JlJ4Dgco0duP0atlJTSwp3tv2UPmsYMgi7EhYWJWHUY3An4MfwFDCfUtSf5XSRmUzN1jVXQwvVj+r8ET4jGNtKQN6s2BDabLhV8I/KRhe+Laf0L9c+h84pw0zWST4bKSHJd2c95Q8YbMa7Q2vdk184UgH63aYzwyWWw4t6mwDqbb1PBRBXrax5S70M5ySSqvn2MeMamaIbBiIV3EelCnhnjzgQPqN+ynFjjkuKeXGGI7M1oPgEpgTIHBK475gG1q4ndG+bC9VDDDHgVRwl9da+TSlDGWCVZUNh5g833o1qhHOavLPBzb04u6U2U0TFtSRUZgl0Gq04yO7VoBnaJC2RD22up9InFr0rIBs18v66mzQZS7FiARdrmjyG40TYMws1FDZaPpZg2BEs9FWmFvRc3njsTgRyvRQan1SAKryjYb59mAO8Umcs7ewihCuzCRKf80Ls81+RHtmuCXz/DIwqBtyjQ125vW/sVXvlOdQ3VrmF9yBSb5Up50eDSecta/L6lM1AiwtswbUdt6JmVIEWqW5I6z1/3cqb+jHlnj44wuHkr09ZT2y2BdISFYgJqbFnufhE3yAVpl4HFIXuRjRqbgL3SCusUvp88UMp3uAAPBsILbTah/0yaNTxP+pqHXV6JJBnlYJyQ2eobodxfczq8JJEWT4tDG4dljFTUxZbBNe47prD2HkUun4NMNiDYHGQAuQXAvnrgi+6DQWy3w1pjgLfFsevZeTgpvlZm4sA0uIBtPBzG92veExsGUHOVXQQqKbnAaMRfVuji7vpVusiqrSKOSK+Mthk1YT0q+MtjcM2KGzDSw1/vZ/ZyvNR3orqHCMHPkiU4pB/BgZyBlahGRPad8WLVazWJBJL1LNmxFhNMchue5qBN/EzfOMUDei8YwY0DrmaC5HOtZ33BbxPCOl0x+nmIYCeb2Zt9pMyqfd5E5w6xHZf1rM6j4QRtg2MLK4McCoqw6yfmH8ZIq+XnY74NuHjQvrD8XsCdzENPVTMqQGpDQJiYdrn9fxEF8Y/vly5QxVcyBAz9Elsf/qIxpPXMphYNLGGP5qoaccP7Pz6CsDotzT4nwIgX72qG5Gh63mnQ1TbSBXX+DCX2DPdC0wq532ruuydx89/iVlgAitYXE2CJFpDHaVN6pWurxtraryYV03dGnwowJUWEtjJDID76lMOovJ2ERLyP1j7u+e+MvUC8iOLjW7AR1WzYiZajKGA/Jt++GyN4VkOctlohMLxEGbrL+tF58mZ855A4OhoVQgbEpqp5OVbQCdSfm/KbR2lpUZMlqNNlwKlt8Gg3a2xOBHixcFT3JlDGp46WKFNw/U8PBNDZSCNTdSZC1g1b1dYge28YuoJQT8JDcbN87R45bsxjdqof4aKT9SECm8uV7zktaymxhrb4sFuNUJDyy1xUzvLBKOr5RO2lyMtEs67pSQEC97RsWjaqdcg7AVKtZAZ+8qL7Vkrr0juUeWoVnpzI21ChYSEexYh5Odwe5VSIQfjF79FUU/NibJJm5ml6z35WkZLKA0zq1IxZpSex8yBrf4DTKL/7DmTtKK9d5nlrrMwLtABF+R1gtuuqnimAQMyR2StEQvXhPDiPL6wMBJcdGR3a/+AG5ssx1wrLzc6SidFU4+hXzVcjpBBLddv2rsFZhOrht8hvtWQSi0KTt7MFAnG2m7AXf+ddSER8b84b2xKbaMv7OfniED6ONre7txv5j8Hq+srB9aTGHUSRo4Eji4NQNVgrxeiKUXFvkByRQYIHcriPM/QeTt5tBgDWg5FZQ9tbqg3D6pPkY3f5Ap6r47Y5HbDBSEK9dS+043RrHRWthgKjUe3hc8kgvJzfgcMUhpGLCrMVsYsaXO9YirDyh+dmHV/lO8+7QB5ab9NmDwmIvtK+rfMskNr5bQB0rFfRR/j1pwuGK+PUTy1NqC6vf8k8QweBSABHKaj1skSUfzXUgPXiPtirvMIWlDQ3MaeLLlvSS6FuucXfnVfgGjqNLooeQ3gjwfFE0QmLZPMogU2L4Ifi62cZES1R86HRYdiUUnuQ7RFZi2M5PkF6YNS9REmZmhwVU5cStm3T9cHdnvIb+CfprSxltgteuTaasCuIKJt2L+Vz2c94DBQEO3v9AVQl4yz+X0Wa9DgKTiPFPeoL2d9JGIEjHqzeJp7WYC6Myj8ELz3lve3Ba1pL9FD1JOiMS2Ev4va0/EkR11LvbFBkVD2UL3H7U9Z8BpKsaVhsa4tmn8Yfte1VNtWGIUvP9XA7zHNQAhwEdEq0jY+Jj0SvEhakRAfOAEI+z2hqABUZ4RnVdxx32sqXaa+otbjx/zFSYY29ZcB1hUgWTcdPXDz/VosJPjHw2VMtfZ8SW1CG9tuubJG+HRTqMZR9+7Scv4l++iJ33pfdGGnXf0r/TKIoX3MhmRv13Clt5SycrY3uxbmzrSDn6x65wUORtLdqWEYDGmCzlk75qKe0JsIRDiReuoDg03tlsDuj3jtBaBPsQv/UJiIeJRXUaB523T5sJRzGbcGQxanbozLZYvwYxxqH6IJmzLse7mrpv+PJWKFnX5FQjbUaP3hYok8RCU2a/ZvweEoHPkX6tfQfpLTk1XJKltDHt8blJYIqrECfvm/e9YgG147pLVHuoiyxdnQtIgluXsdRaftlcq9gLLmQX1bNAJg4uQM1UmtE7pSJ1vZoOaiSmeU3SPlg9sxw3RTxQo+WUP0WBRug2GhV0Ut29S8+P3S3CxtfD/pgWBFsKNpMDbB2XDu9EGvfOMRlj8Vqbycacl6OCXEE9JWLrBgzOhkUPscwqVAfuwAPqbRur02jq1c5KlNE9TCLMb11z89Sm5/E2ntAMZnU9Uit7xoGBtwMD1zB75D1QLPIXF6czaaMykIEn71FVYeajg16mg4hAyzPbm8oUqilQnDr0cDtxeV/aJGBnet8DUXowRcFZU1t2ox6fEtJGxM6SgmpVIiFDxfvk50DSSkYfiue16GVe0oQ+R50VPPEi6zQFLbdmdkJZOmNMZDztLH3rPqZHJR8a+tycjAVu0/g0BIEcoIWb8I71l3Wk/d1fe3Bk2qlbSbS5QTXbPeeNRDlSU125m4nkUXXT70aZrIXKJ1v7WBo/y7qjnUaMVcZdLrVOYqBq5qVzMIelp0KO8c5LeBlqRI8x9x0SoFjgnjpbsSFjNrSOP+V9HBvc4xwW7o6lbmqtkKcQkyQgah68X4hrn6aFVJi3PsrollMrB0asxJl6QMzOipkU4R+wcs1RKwmd46A+CvOB0JxhSSmCCZBjbrhUf/W4JQ3lCX3lSN9dicSA+ZJ4/wOS2JKHdieZzf052nor6zwCimlL01RWfwF4w7wf38rL1RVWrllLakON7mGfL1HKbtI6dFthlK1UtqEG/LIQuisZ3EPKCbXNQslnuePjWROlGShw+EENMCGn9C7PZX4OuPPJKlbw90XxTLaPfWi56imY9poPucu4ymErGsT+Obf+cXTfudS2lcZj+KQHRxDtlaGNxPb2I5uaYkV7mhDKB3XXvIhzlDQPyjsryJ+hjQcffLyqAOKLTZIKKCcH3aRkmLSTetwK2CqrIZlyyANugvYOr43vMBpOGqhhwIPr6OFkC9A9HIFR3u6roWkb4h062GuczhOT86bBcnPy4E/4QEmJSyXQK0gDWd2SbALtFwo/KjvxuCkBgLxr90hGUYYkrfWQJrFl6IVJzowOviW/mIiuj75y57WDL9UwH0h9cQ/HAwV2EJBQhx11ND2vnVjzr01KmIFa7yRMilSh4Kcr89XWyAyLesev38t4O2P8jFNxfMcrpb7GHHWr8J42qNpp70ME5Zjku2e/GUZSRuaOrUKFCq7CTkb0SW2pcj37SIlEPeXZxdymu6k3vsIznuGpm0AxKNOoYGgnfsm+dakX+JaluloVIjFiL7NxxLip8ljn3JI8KRGZRSNwQmMgr+jZ/cQWQCOAgLEnmKkIfH/tGJCKSu4n5wpu1pl7Bw09kBzEKuae/e6zWG65Ll5dNEUoLAP0zAGKoZgd8S0J+KAX47nmikLK+9k8027U5ouo3xSk96ZhZvBHLLt3vC7E+b7vvhMy7f3hgrGun8uixmXA607CXzF6yVUYfbrDdnMN7Fn5F6r5j52pKXO/pYhkfwNxLe+FECxMNleLcY1ELUWDZR7pKYM+Xu4nxkSJBE87Hg7WmW2RSFB2q1ShRRyY6Rnj5wJF5aX/MB/aq6aSimVj4H6MG8SVcplU/0KAOM8oDX4S9UXvOnVTBuoSOgBjDTioBCcr5SFSB9l61HZLRoomui9HmrCSxvt8L1bGYCx0SfFsCNvz5uNNml3He0/7fdP2IckjE196VAAOPonuHg8kOVF6vcAhLcM1NqPW4iW1ZazRyJMRsRrqUfcINS5IPwnN5baG17BL7jXxSLR1iFbF7w8CitE2BRyLGcEfrqbJ8QP1t+5pWZ3gAwilm3a0L/7TwJI1hu4eouxbWxtSAg7O/ue12D5OYbD4bg3EIXjqMwLjkqVAyE1ZqMx4+v/GvCzVan4hYpAcAGyLbsK9uf7qdnMV9By17JOKD6QGIzgI0XiIdjES2uoEmb93X1AVIhTG2hBhRgKF/FoqrGIBhqBx0XJ3iBXtM7FofU8esQkgDaN4D/0wGzBTbxzgNz0MXNxoFDdJGWtDRnxR94O8OdejkJi+RKFTQgr2twPjVZSwzvXGcYrLbwv/8bWxWVi2VqfeXZusSKsdXPG6BLKcJA5AP1IPOvgXGMxHu96b+5EoDCGRQ2cE14My3NMpGF5Jn93J8xovOuUa1Kriw9vbHCYI/OIZbO80X7592tnlm4yabBmMdjUGB1MjRIyjaIQakqlwpLaQy6ydLWKS2dI8mBzO0t5bIi2O9ab9ZxFABMrzyQWxOAkLSpaVMc6IwzZ4Ob1TQOzKjFGWquveg6x5F+FqnKI5C8IzrW7cg1nsSK7nweUxJxBwhqIhgpwC7sXJCxM4hxnFImPaMFSUCDpL4ILehhgkxoM5pE7Gli9njYixWfmDQH56TMf/e7bhlq2Y0NObILgzCeGZf9cDN5IkCxOSqG+P9frkBZHIZYDkzT5MCdc71/qCooMdncCDEUZIQb7voMLBNoz62kb1aSQnmF7wKrdAutrx+rWIk4hN+X7f83/spiP4f3/MfdK85szk5v6yxPXwQdd4r5LArpaWom2uZSm2SC3nOUuXYyQTgbRDIEa0rCHz1oUyB75MR3+xYasO4QsWgYPoLzN4uw0WZJRmVfv7xEjuD8r3XqEz96xR61pS0EEkjG23MHkJDc+sUumZLEtWdjbydibW2WWkqF5Q0EvX57bhX2lC5klM8+cR6FnQDgGoe8fEfmBsG3a9TpVIZ/yBusqUWnz4HJFkmDfzOzI/ILzA/Zgoayn9qUTlk8foOpQuFlV9rv277X8dqbo+RqHdUFdo19W9NGGWaNbH1YmQVByD0Zr/aOWu9e9oZlnBrMAsIp6TWUXUOngFZBz0VuR62ntdYInQ2wGsOFXakT7L7qnzk0nkWzB6xVkBU39dkxZM8du12avUK3M2pRhLkkEiHIRpuXGplUQzwU5BCDueRmZ1Ri247T2rPheKx3StyE1HImfNM6z73fVdkYepXTE5M/lZqeEDPDltgnf1d0AdEk6oaaI+nh89qxQdHt5a6ozZAOx6+efyM91JljqEx66MbEt8YRTYkdikCMV53JDk8m/tgMdBBesnOOWUQmqmYRSHWVMv8xLHIqtvLV/n/qlfjVi3UFjcUE4f/LO1Bk9LN4pxs4q6Au7jygZ6KmXxjv9Bvl9t5ZqR3Q365uyRxjVJKsVWRTITrNdT1M83fyBF/XKAjv4wmRNc3JsQzxA3x9qPeuGvHz3+NIKFCcU+P1p2ONM7Y1309OQNSH7+UXwWsETqY7S66/oKMC3vclhmChDTp5bIty66i+Scc+lrAq5MkpJEHY6oYDWFuxp4QOBS+E/bYIYPRB90BfhguPfT8qWnnepF4eK/7mIVWjOWo6jk1BWo1H8+6sXYn4v5EWar9fxmk1YZcO5qr9YP5mUvyp2QiR09TcMaY9/9B0RVWWbQitfvYaVvbmR9A8wA3Z58w5LGTBg9cU9R03xIEU2SLKfyMRH6GfzuObvuGuDxlYencP/rjtg99SyshihL9Z6vm0Gjfo+LoJh1VqnubLf+MuUBfp+eoZ8exx1XYE3SCQAEelVqFPKSBvZ5KPU7siLpGOOgMS6si+7md8u1oBBGgB1tqr0yeW+l70AjqqUOya1MauqnlKPoYL9VGTzaj/5a8l/4xs4b847GQWRG3d3pFR4S57cBNFo4UuQacDdq60EL5q0X99oLjc5+nBVmOPZ/GuvCQj59Johwl3AG2ySnYIaKyEvkgZTfJgJ2mNiOHPPnbM6t3sx6JwJaY+BgttNjSUvXJC0Y8e07m3sOkyHrT76wgYKxmtLxVgepesgPyEO+RUbRG65P30Yex3NsayzHtmG8MIeNGITyJqBpOi3JqE32wPShvFDZOqIIuGgx8j7Us+fR2NrXbwi4P0xdqfGC3KnZIOG0yfhxBBod5KoGkwrTUKsieiWzdEhoVJ7uDa/I2tl96WPivlStbtvB8WjVdEWVkEQBmVpmIn94IiJksvR1JeMC/xmoFCuqEP+EtRzst3N7Pf2ZIp3ItDWvqh8BofejczYbNE3qTnw/MkI4q59ZOHSZPaV91WjH7g/gIcTlDhlZV+mdZUunkimnyVPnbnvOjfEPx4FkzgMe+wi4uMXD7Aw1n/7j73fULRUVv8FNP7rV30oPUE66FMT6em67BLWcFINBlQdujitcOI9SXBoz7KpsfhVrs9dMcG6jyBt0CUAHRUy9OBaEHnmEKLROvBIWKzc1UaazRCdXFbQKA9AYL1GLVyLoGdhVDs7gDwCymZ/MLa9AEvq2x7URq2f6+swVVco7uE3PGDE4L8oaYVwcSTD/VAHm/hjqMgB0H3m1G3lrLwCtxvNC+w1q6IiakinxUR0ILtOYMrrtAWK4+ZC46wbRCFceDrDP7B6mhV/zyuK9RAAAAA=" alt="انتخابات المجلس البلدي ودليل المبادرات" width="260" height="195"><span>دليل المبادرات <span aria-hidden="true">↗</span></span>';
 row.appendChild(bader);
 row.classList.add('academy-four-cards');

 const controls=document.createElement('div');controls.className='academy-home-controls';
 controls.innerHTML='<div class="academy-home-controls-main"><button type="button" data-academy-cycle="prev" aria-label="الموضوع السابق">‹</button><strong data-academy-cycle-title></strong><button type="button" data-academy-cycle="next" aria-label="الموضوع التالي">›</button><button type="button" data-academy-cycle="pause"></button></div><div class="academy-home-tabs" role="group" aria-label="أقسام الصور التعليمية">'+slides.map((s,i)=>'<button type="button" data-academy-slide-index="'+i+'">'+esc(themes[s.theme][0])+'</button>').join('')+'</div>';
 row.appendChild(controls);
 const branches=document.createElement('div');branches.className='academy-home-branches';branches.style.cssText='grid-column:1/-1;width:100%;padding:12px;box-sizing:border-box';branches.hidden=true;row.appendChild(branches);
 return row;
}
function paintHomeSlide(row,reset=false){
 if(!row)return;
 const slides=homeSlides(),cfg=settings('home'),key=JSON.stringify([slides,homeDuration(cfg)]);
 if(homeCycleKey!==key){homeCycleKey=key;homeIndex=0;homeDue=0;reset=true;}
 homeIndex=((homeIndex%slides.length)+slides.length)%slides.length;
 const current=slides[homeIndex],national=current.theme==='national'&&!https(current.main_url)&&!https(current.small_url)&&!String(current.small_lines||'').trim()&&!!row.querySelector(':scope > .v9-oman-horizon');
 const alt=row.querySelector('.academy-home-slide');
 row.classList.toggle('academy-home-other',!national);
 if(alt){alt.hidden=national;if(!national){alt.innerHTML=themeBlock('home',current);const pair=alt.firstElementChild;if(pair){pair.dataset.academyHomePair='1';for(const el of pair.querySelectorAll('.academy-theme-small,.academy-theme-large')){el.dataset.academyExpand='1';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','عرض فروع '+themes[current.theme][0]);el.style.cursor='pointer';}}}}
 row.querySelector('[data-academy-cycle-title]').textContent=themes[current.theme][0]+' · '+(homeIndex+1)+' / '+slides.length;
 row.querySelectorAll('[data-academy-slide-index]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.academySlideIndex)===homeIndex)));
 const branches=row.querySelector('.academy-home-branches');if(branches){branches.hidden=!homeExpanded;branches.innerHTML='<strong>فروع '+esc(themes[current.theme][0])+'</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">'+(HOME_BRANCHES[current.theme]||[]).map(v=>'<span style="padding:8px 12px;border:1px solid #7893ab;border-radius:8px">'+esc(v)+'</span>').join('')+'</div>'+(HOME_SUBJECT[current.theme]?'<button type="button" class="outline" style="margin-top:10px" data-route="academy_'+HOME_SUBJECT[current.theme]+'">فتح بوابة المادة</button>':'');}
 row.classList.toggle('academy-motion-paused',homePaused);
 const pause=row.querySelector('[data-academy-cycle="pause"]');pause.textContent=homePaused?'تشغيل التتابع':'إيقاف مؤقت';pause.setAttribute('aria-pressed',String(homePaused));
 if(reset||!homeDue)homeDue=Date.now()+homeDuration(cfg);
}
function tickHome(){
 const row=document.querySelector('#app [data-academy-home-carousel]');if(!row||state.page!=='home'||document.hidden||homePaused)return;
 if(Date.now()>=homeDue){homeIndex++;paintHomeSlide(row,true);}
}

const button=(route,title,desc,icon='✦')=>'<button class="academy-link-card" type="button" data-route="'+esc(route)+'"><span class="academy-card-icon">'+esc(icon)+'</span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></button>';
function directory(){
 return '<section id="academy-subject-directory" class="academy-directory" aria-label="'+GROUP+'"><div class="academy-section-head"><h2>'+GROUP+'</h2><p>اختر المادة التعليمية، لكل بوابة محتواها وأقسامها المستقلة.</p></div><div class="academy-subject-grid academy-curriculum-strip">'+HOME_ORDER.map(find).filter(Boolean).map(s=>{const a=settings(s.id);return button(PAGE+s.id,a.title||s.title,a.description||s.desc,s.icon)}).join('')+'</div>'+
 (canManage()?'<button type="button" class="outline" data-academy-manage="home">إدارة ثيمات الرئيسية والبوابات التعليمية</button>':'')+'</section>';
}

/* Keep the existing educational cards, and add real entry points for academy-wide services. */
function homeServiceCard(title,desc,tag,art,color,action,label){
 return '<article class="afaq-about-rich-card afaq-about-rich-card--'+color+'"><div class="afaq-about-card-top"><span class="afaq-about-card-index">✦</span><span class="afaq-about-card-category">'+esc(tag)+'</span></div><span class="afaq-final-card-art academy-service-symbol" aria-hidden="true">'+esc(art)+'</span><div class="afaq-about-card-body"><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></div><button type="button" class="afaq-about-card-link" '+action+'>'+esc(label||'استكشف القسم')+' <span aria-hidden="true">↗</span></button></article>';
}
function enrichHomeServices(home){
 const grid=home.querySelector('.afaq-about-rich-cards');if(!grid)return;
 const original=[...grid.querySelectorAll('.afaq-about-rich-card')];
 const brief={
  learning:'دروس وأنشطة الرياضيات للصفوف الخامس إلى الثامن، وفق المحتوى المعتمد.',
  question_bank:'أسئلة وتدريبات واختبارات تتدرج من الفهم إلى التطبيق والاستدلال.',
  adaptive:'أنشطة علاجية وإثرائية وفق مستويات التعلم.',
  teaching_initiatives:'خلاط الرياضيات وغربال الأعداد ومفتاح القسمة وغيرها من مبادرات الأستاذ سعيد.',
  library:'كتب الرياضيات وتاريخ الأعداد والعلماء والمصادر المعرفية.',
  contests:'نجوم آفاق والألعاب والتحديات الرياضية.',
  audio:'القرآن الكريم والأحاديث والحكم والأناشيد والوسائط التعليمية.',
  work:'أوراق العمل والمشروعات والمهام التطبيقية القابلة للطباعة.'
 };
 original.forEach(card=>{
  const btn=card.querySelector('[data-route]'),route=btn?.dataset.route,desc=card.querySelector('.afaq-about-card-body p');
  if(desc&&brief[route])desc.textContent=brief[route];
  if(route==='teaching_initiatives'){btn.removeAttribute('data-route');btn.setAttribute('data-academy-initiatives','');btn.textContent='عرض المبادرات بالتفصيل ↗';}
 });
 grid.insertAdjacentHTML('afterbegin',
  homeServiceCard('بوابات المناهج التعليمية','إحدى عشرة بوابة مستقلة للرياضيات والعلوم واللغات والتربية الإسلامية وغيرها، تُضاف مواردها تدريجيًا.','مناهج ومعارف','▦','blue','data-academy-service="subjects"','استعرض بوابات المناهج')+
  homeServiceCard('بوابة الرياضيات','الرياضيات التفاعلية بجميع خدماتها الأصلية في بوابة مستقلة.','رياضيات','π','cyan','data-route="academy_math"','دخول بوابة الرياضيات')
 );
 const more=document.createElement('details');more.className='academy-services-more';more.innerHTML='<summary>استكشف المزيد من خدمات الأكاديمية</summary><div class="afaq-final-about-cards afaq-about-rich-cards">'+
 homeServiceCard('منظومة آفاق للدروس','تحضير الدروس وLovable وأوراق العمل والطباعة، للحسابات المخوّلة.','أعمال المعلم','▤','blue','data-academy-staff="lesson_preparation"','فتح التحضير')+
 homeServiceCard('درجات الطلاب والتقويم','متابعة الدرجات المعتمدة وسجل الرصد بحسب صلاحيات الحساب.','متابعة وتقويم','✓','green','data-academy-staff="official_register"','فتح الدرجات')+
 homeServiceCard('بوابة ولي الأمر','متابعة بيانات الأبناء ونتائجهم المصرح بها والتواصل مع المشرف.','أسرة ومدرسة','♡','rose','data-route="parent"','دخول ولي الأمر')+
 homeServiceCard('الدعم والتواصل','الاستفسارات والاقتراحات والتواصل مع إدارة المنصة.','تواصل','✉','teal','data-route="support"','فتح الدعم والتواصل')+
 homeServiceCard('لوحة الشرف','تكريم الطلبة وعرض الإنجازات المنشورة المعتمدة.','تميز وإنجاز','★','amber','data-academy-service="honor"','عرض لوحة الشرف')+
 homeServiceCard('الأخبار والمستجدات','تنبيهات المنصة والأخبار العامة والعلمية والرياضية.','مستجدات','▣','purple','data-academy-service="news"','عرض الأخبار')+
 homeServiceCard('المرح والتسلية','ألغاز وتحديات وألعاب رياضية تفاعلية.','مرح وتعلّم','☺','rose','data-route="fun"','فتح المرح والتسلية')+
 '</div></details>';
 grid.insertAdjacentElement('afterend',more);
 const extraGrid=more.querySelector('.afaq-about-rich-cards');
 [...extraGrid.children].slice(0,2).forEach(card=>grid.appendChild(card));
 grid.classList.add('academy-home-services-twelve');
 [...grid.children].forEach((card,i)=>{const number=card.querySelector('.afaq-about-card-index');if(number)number.textContent=String(i+1).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)]);});
 // V101: audience and curriculum have separate destinations; the old duplicate call-to-action is retired.
}


/* V133 — concise academy introduction and single-row service shortcuts. */
let about133Expanded=false;
function compactAbout133(home){
 const section=home.querySelector('.afaq-final-introduction.afaq-about-2026');
 const grid=section?.querySelector('.academy-home-services-twelve');
 const more=section?.querySelector('.academy-services-more');
 const pair=section?.querySelector('.academy101-fold-pair');
 const lead=section?.querySelector('.afaq-about-lead');
 if(!section||!grid||!more||!pair||!lead)return;
 section.classList.add('about133');
 lead.textContent='أكاديمية آفاق التعليمية الشاملة بوابة تعليمية عُمانية تجمع المناهج والمعارف والمهارات في بيئة تفاعلية ، وتربط الطالب والمعلم وولي الأمر والمدرسة . تقدم الدروس والأنشطة والاختبارات والمبادرات ، وتدعم التعلم الذاتي ومتابعة التقدم .';
 section.querySelector('.afaq-final-eyebrow')?.remove();
 section.querySelector('.afaq-final-intro-highlights')?.remove();
 section.querySelector('.afaq-about-primary-actions')?.remove();
 const cards=[...grid.children,...more.querySelector('.afaq-about-rich-cards').children];
 const specs=[
  ['[data-academy-service="subjects"]','▦','بوابات المناهج'],
  ['[data-route="academy_math"]','π','بوابة الرياضيات'],
  ['[data-route="learning"]','📘','الدروس التفاعلية'],
  ['[data-route="question_bank"]','✎','التدريب والاختبارات'],
  ['[data-academy-initiatives]','💡','المبادرات التعليمية'],
  ['[data-route="contests"]','🏆','الألعاب والمسابقات'],
  ['[data-academy-staff="official_register"]','✓','الدرجات والتقويم']
 ];
 const extraSymbols=[
  ['[data-route="adaptive"]','↗'],['[data-route="library"]','📚'],
  ['[data-route="audio"]','♫'],['[data-route="work"]','◈'],
  ['[data-academy-staff="lesson_preparation"]','▤'],['[data-route="parent"]','♡'],
  ['[data-route="support"]','✉'],['[data-academy-service="honor"]','★'],
  ['[data-academy-service="news"]','▣'],['[data-route="fun"]','☺']
 ];
 function compactCard(card,index,symbol,short,primary){
  const title=card.querySelector('.afaq-about-card-body h3'),desc=card.querySelector('.afaq-about-card-body p'),btn=card.querySelector('.afaq-about-card-link');
  if(!title||!btn)return;
  // Retain the original description, title node and route for portal management.
  const fullTitle=title.textContent.trim();
  if(short)title.textContent=short;
  title.id='about133-service-'+index;
  btn.setAttribute('aria-labelledby',title.id);
  btn.title=fullTitle+(desc?.textContent.trim()?' — '+desc.textContent.trim():'');
  card.classList.add('about133-card',primary?'about133-primary-card':'about133-extra-card');
  card.querySelector('.afaq-about-card-top')?.remove();
  const art=card.querySelector('.afaq-final-card-art');
  const icon=document.createElement('span');icon.className='about133-icon';icon.setAttribute('aria-hidden','true');icon.textContent=symbol||'★';
  if(art)art.replaceWith(icon);else card.prepend(icon);
 }
 const heading=section.querySelector('.afaq-about-block-heading');
 if(!heading)return;
 heading.classList.add('about133-row-heading');
 heading.innerHTML='<h3>أبرز الخدمات</h3><span class="about133-arrow" aria-hidden="true">←</span>';
 grid.classList.remove('academy-home-services-twelve');
 grid.classList.add('about133-strip');
 grid.prepend(heading);
 const chosen=new Set();
 specs.forEach(([sel,icon,label],idx)=>{
  const card=cards.find(c=>c.querySelector(sel));if(!card)return;
  chosen.add(card);compactCard(card,idx,icon,label,true);grid.append(card);
 });
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='about133-toggle';toggle.setAttribute('aria-controls','about133-extras');
 toggle.setAttribute('aria-expanded',String(about133Expanded));
 toggle.innerHTML='<span class="about133-extra-icon" aria-hidden="true">＋</span><strong>إضافات أخرى</strong><small>'+ (about133Expanded?'إخفاء الخدمات':'عرض المزيد') +'</small>';
 grid.append(toggle);
 const panel=document.createElement('div');panel.id='about133-extras';panel.className='about133-extra-panel';panel.hidden=!about133Expanded;
 const extraGrid=more.querySelector('.afaq-about-rich-cards');extraGrid.classList.add('about133-extra-grid');
 cards.filter(c=>!chosen.has(c)).forEach((card,i)=>{
  const symbol=extraSymbols.find(([sel])=>card.querySelector(sel))?.[1];
  compactCard(card,i+specs.length,symbol,null,false);extraGrid.append(card);
 });
 panel.append(pair,extraGrid);more.replaceWith(panel);
}
function setAbout133Expanded(section,open){
 const panel=section?.querySelector('#about133-extras'),btn=section?.querySelector('.about133-toggle');
 if(!panel||!btn)return;
 about133Expanded=open;panel.hidden=!open;
 btn.setAttribute('aria-expanded',String(open));
 btn.querySelector('.about133-extra-icon').textContent=open?'−':'＋';
 btn.querySelector('small').textContent=open?'إخفاء الخدمات':'عرض المزيد';
}
document.addEventListener('click',event=>{
 const toggle=event.target.closest('.about133-toggle');
 if(toggle){setAbout133Expanded(toggle.closest('.about133'),toggle.getAttribute('aria-expanded')!=='true');return;}
 // Open the containing panel before the original subject/family navigation scrolls.
 const service=event.target.closest('[data-academy-service="subjects"],[data-academy-service="family"]');
 if(service&&state.page==='home')setAbout133Expanded(document.querySelector('#app .about133'),true);
},true);

const academy101Open=new Set();
document.addEventListener('toggle',ev=>{
 const el=ev.target;if(!el.isConnected||!el.matches?.('.academy101-fold'))return;
 const key=el.id==='academy-family-fold'?'family':'subjects';
 if(el.open)academy101Open.add(key);else academy101Open.delete(key);
},true);
const originalHome=hubHome;
hubHome=function(...args){
 const html=originalHome.apply(this,args);if(typeof html!=='string')return html;
 const mount=document.createElement('div');mount.innerHTML=html;const home=mount.querySelector('.hub-home');if(!home)return html;
 const row=home.querySelector('.afaq-national-top-row');
 makeHomeCarousel(home,row);
 const hero=home.querySelector('.hub-banner.afaq-animated-hero');
 if(hero){
  hero.querySelector('.afaq-math-symbols')?.remove();
  const eyebrow=hero.querySelector('.afaq-hero-eyebrow');if(eyebrow)eyebrow.textContent='أكاديمية آفاق التعليمية الشاملة • سلطنة عُمان';
  const heading=hero.querySelector('.afaq-hero-content h1');if(heading)heading.innerHTML='<span>أكاديمية آفاق التعليمية الشاملة</span>';
  const p=hero.querySelector('.afaq-hero-content p');if(p)p.textContent='نتعلّم • نكتشف • نبدع — مناهج وعلوم ومعارف في بوابات مستقلة.';
  const cta=hero.querySelector('.afaq-hero-content [data-route="afaq_directory"]');if(cta){cta.dataset.route=PAGE+'math';cta.textContent='دخول بوابة الرياضيات';}
  hero.insertAdjacentHTML('afterend',directory());
 }else home.prepend(document.createRange().createContextualFragment(directory()));
 /* V91: consolidate the old knowledge shortcuts into the single services section. */
 const tiles=home.querySelector('.afaq-home-sections');if(tiles&&home.querySelector('.afaq-about-2026 .afaq-about-rich-cards')){
  const parent=tiles.parentElement,mid=tiles.closest('.afaq-mid-layout');
  tiles.remove();
  if(parent?.classList.contains('afaq-mid-side')&&!parent.children.length)parent.remove();
  if(mid&&mid.children.length===1)mid.classList.add('academy-mid-single');
 }
 const discovery=home.querySelector('.afaq-promo-area');
 const scientific=home.querySelector('#afaq-scientific');
 // V97: retain original full scientific content; the V96 disclosure rail controls its visibility.
 if(scientific)scientific.classList.add('init97-full-details');
 const teacher=home.querySelector('.afaq-teacher-initiatives');if(teacher&&!teacher.querySelector('[data-academy-initiatives-entry]')){const h=teacher.querySelector('.afaq-initiatives-main-heading');if(h)h.insertAdjacentHTML('beforeend','<button type="button" class="primary" data-academy-initiatives data-academy-initiatives-entry>المبادرات التعليمية في بوابة الرياضيات</button>');}
 if(teacher){const heading=teacher.querySelector('.afaq-initiatives-main-heading');if(heading&&!heading.querySelector('.init99-directory-link'))heading.insertAdjacentHTML('beforeend','<div class="init99-directory-link"><a class="outline" href="bader.html#bader-initiatives">دليل المبادرات في بادر ↗</a></div>');}
 const gallery=home.querySelector('.afaq-about-math-gallery');if(gallery){gallery.innerHTML=button(PAGE+'math','بوابة الرياضيات','الرياضيات التفاعلية والمجسمات وخلاط الرياضيات','π')}
 const learningPath=home.querySelector('.afaq-about-learning-path');if(learningPath){learningPath.setAttribute('aria-label','مسارات المعلمين والطلاب');learningPath.innerHTML=journeyCards();}
 enrichHomeServices(home);
 const intro=home.querySelector('.afaq-final-intro-copy');if(intro){const main=intro.closest('.afaq-final-intro-main');if(main){main.querySelector('.afaq-final-intro-illustration')?.remove();main.classList.add('afaq-intro-text-only');}const h=intro.querySelector('h2');if(h)h.textContent='ما هي أكاديمية آفاق التعليمية الشاملة؟';const paragraphs=intro.querySelectorAll(':scope > p');if(paragraphs[0]){paragraphs[0].textContent='أكاديمية آفاق التعليمية الشاملة بوابة معرفية عُمانية تجمع المواد التعليمية في صفحات مستقلة، وتحافظ على خدمات الرياضيات المتخصصة. تتدرج البوابات في بناء المهارات من المفاهيم الأساسية إلى الأنشطة العملية والاختبارات والمشروعات المرتبطة بالحياة اليومية، مع تطوير المواد واعتمادها تباعًا. تضم الأكاديمية مكتبة علمية وتاريخية، ومكتبة للاستماع والوسائط، وألعابًا ومسابقات تحفيزية، ومساحات للتواصل والشراكة بين الطالب وولي الأمر والمدرسة.';paragraphs[0].classList.add('afaq-intro-full-paragraph');}paragraphs[1]?.remove();paragraphs[2]?.remove();const academyEntry=intro.querySelector('.afaq-about-primary-actions [data-route="afaq_directory"]');if(academyEntry){academyEntry.removeAttribute('data-route');academyEntry.setAttribute('data-academy-service','subjects');academyEntry.textContent='دخول أكاديمية آفاق التعليمية الشاملة';}const mathsEntry=intro.querySelector('.afaq-about-primary-actions [data-route="learning"]');if(mathsEntry){mathsEntry.dataset.route=PAGE+'math';mathsEntry.textContent='دخول بوابة الرياضيات';}}
 const aboutHeading=home.querySelector('.afaq-about-block-heading h3');if(aboutHeading)aboutHeading.textContent='محتوى الأكاديمية التعليمية';
 const aboutSub=home.querySelector('.afaq-about-block-heading>p');if(aboutSub)aboutSub.textContent='اختر الخدمة التعليمية أو المعرفية المناسبة من البطاقات التالية، أو افتح المزيد من خدمات الأكاديمية.';
 const about=home.querySelector('.afaq-final-introduction.afaq-about-2026');
 const directorySection=home.querySelector('#academy-subject-directory');
 if(about&&directorySection){
  directorySection.before(about);
  const pair=document.createElement('div');pair.className='academy101-fold-pair';
  const family=document.createElement('details');family.className='academy101-fold';family.id='academy-family-fold';family.open=academy101Open.has('family');
  family.innerHTML='<summary><span class="academy101-fold-icon" aria-hidden="true">🤝</span><span><strong>تعلّم يربط الطالب بأسرته ومدرسته</strong><small>مسارات الطالب والمعلم وولي الأمر والإدارة والإشراف</small></span><span class="academy101-chevron" aria-hidden="true">⌄</span></summary><div class="academy101-fold-body"><p>اختر المسار الذي يناسب دورك؛ لمتابعة التعلم والتحضير والنتائج والتواصل المدرسي وفق صلاحيات الحساب.</p></div>';
  const body=family.querySelector('.academy101-fold-body');
  const journey=about.querySelector('.afaq-about-learning-path');
  if(journey){body.appendChild(journey);const h=journey.querySelector('h2');if(h)h.textContent='مسارات الطالب والمعلم';journey.querySelector('.academy-journeys > p')?.remove();}
  body.insertAdjacentHTML('beforeend','<div class="academy101-family-links">'+button('parent','ولي الأمر','متابعة نتائج الأبناء والتواصل','♡')+'<button type="button" class="academy-link-card" data-hub-login="director"><span class="academy-card-icon" aria-hidden="true">▤</span><strong>مدير المدرسة</strong><small>المتابعة والإدارة المدرسية</small></button><button type="button" class="academy-link-card" data-hub-login="deputy"><span class="academy-card-icon" aria-hidden="true">▣</span><strong>مساعد المدير</strong><small>الخدمات الإدارية وفق الصلاحيات</small></button><button type="button" class="academy-link-card" data-hub-login="supervisor"><span class="academy-card-icon" aria-hidden="true">⚙</span><strong>الإشراف</strong><small>الإشراف وإدارة المنصة</small></button>'+button('support','الدعم والتواصل','الاستفسارات والاقتراحات','✉')+'</div>');
  const subjectsFold=document.createElement('details');subjectsFold.className='academy-home-directory-fold academy101-fold';subjectsFold.id='academy-curriculum-fold';subjectsFold.open=academy101Open.has('subjects');
  subjectsFold.innerHTML='<summary><span class="academy101-fold-icon" aria-hidden="true">▦</span><span><strong>استعرض بوابات المناهج التعليمية</strong><small>إحدى عشرة بوابة للمواد الدراسية</small></span><span class="academy101-chevron" aria-hidden="true">⌄</span></summary>';
  subjectsFold.appendChild(directorySection);
  about.querySelector('.afaq-about-audiences')?.remove();
  pair.append(family,subjectsFold);
  const serviceHeading=about.querySelector('.afaq-about-block-heading');
  if(serviceHeading)serviceHeading.before(pair);else about.appendChild(pair);
  const actions=about.querySelector('.afaq-about-primary-actions');
  if(actions){const entry=actions.querySelector('[data-academy-service="subjects"]');if(entry)entry.textContent='بوابات المناهج التعليمية';actions.insertAdjacentHTML('beforeend','<button type="button" data-academy-service="family">مسارات الطالب والأسرة والمدرسة</button>');}
 }
 const news=home.querySelector('.afaq-final-news-block');
 if(about&&news)about.after(news);
 const football=home.querySelector('.foot-v10-promo');
 if(football){football.classList.add('academy-football-wide');const image=football.querySelector(':scope > img');if(image){const frame=document.createElement('div');frame.className='academy-football-frame';image.replaceWith(frame);frame.appendChild(image);for(const side of ['top','bottom']){const balls=document.createElement('div');balls.className='academy-football-balls academy-football-balls--'+side;balls.setAttribute('aria-hidden','true');balls.textContent='⚽　⚽　⚽　⚽　⚽　⚽　⚽';frame.appendChild(balls);}}if(discovery)football.after(discovery);}
 if(discovery){const closed=academyDiscoveryClosed();discovery.dataset.academyDiscoveryClosed=String(closed);if(closed){discovery.querySelector('.afaq-promo-two-sides')?.remove();const p=discovery.querySelector('.afaq-promo-title p');if(p)p.textContent='توقف مؤقت خلال فترة الاختبارات، من 20 إلى 27 ديسمبر 2026، ويعاد فتح القسم في 28 ديسمبر.';const message=document.createElement('div');message.className='academy-discovery-closed';message.setAttribute('role','status');message.textContent='🔒 مغلق مؤقتًا — تمنياتنا لجميع الطلبة بالتوفيق والنجاح في الاختبارات.';discovery.appendChild(message);}}
 compactAbout133(home);
 return mount.innerHTML;
};
function academyDiscoveryClosed(now=Date.now()){return now>=Date.parse('2026-12-20T00:00:00+04:00')&&now<Date.parse('2026-12-28T00:00:00+04:00');}
let discoveryWasClosed=academyDiscoveryClosed();
setInterval(()=>{const closed=academyDiscoveryClosed();if(closed!==discoveryWasClosed){discoveryWasClosed=closed;if(state.page==='home')render();}},15000);
const mathLinks=[
 ['learning','التعليم والتعلّم','الدروس والصفوف والمشاغل','📚'],['work','أوراق عمل الرياضيات','الأوراق ونماذج الإجابة','▤'],['library','مكتبة الرياضيات','الكتب والعلماء والتاريخ الرياضي','📖'],['teaching_initiatives','المبادرات الرياضية','خلاط الرياضيات والأنشطة المبتكرة','💡'],['contests','الألعاب والمسابقات','نجوم آفاق والتحديات','🏆'],['fun','المرح والتسلية','ألغاز وألعاب الرياضيات','✦'],['audio','مكتبة الاستماع','المواد الصوتية','♫'],['afaq_directory','خريطة الرياضيات','جميع المسارات الأصلية','🧭']
];
function mathInitiatives(){
 return typeof window.afaqTeacherInitiativesEducational==='function'?'<section id="academy-math-initiatives" class="academy-math-initiatives" aria-label="المبادرات التعليمية">'+window.afaqTeacherInitiativesEducational()+'</section>':'';
}
/* V98: organized mathematics portal, with full original educational descriptions. */
const mathBranches=[
 ['١٢٣','الحساب والأعداد','الأعداد والعمليات والكسور والنسب والمهارات الحسابية.'],
 ['x+y','الجبر','المتغيرات والمعادلات والعلاقات والأنماط.'],
 ['△','الهندسة والقياس','الأشكال والمجسمات والزوايا والأطوال والمساحات والحجوم.'],
 ['∑','الإحصاء والاحتمالات','جمع البيانات وتمثيلها وتحليلها ودراسة فرص وقوع الأحداث.'],
 ['∫','التحليل الرياضي','الدوال والنهايات والتفاضل والتكامل والتغير المستمر.'],
 ['π','نظرية الأعداد','خصائص الأعداد الصحيحة والأعداد الأولية والقابلية للقسمة.'],
 ['⊢','المنطق والرياضيات المتقطعة','البرهان والمجموعات والتوافقيات والشبكات.'],
 ['f(x)','الرياضيات التطبيقية','النمذجة الرياضية والحوسبة وحل المشكلات في العلوم والحياة.']
];
const mathScholars=[
 ['الخوارزمي','الجبر والخوارزميات','أسهم في تنظيم علم الجبر وتطوير طرق حل المعادلات.'],
 ['إقليدس','الهندسة والبرهان','جمع مبادئ الهندسة في كتاب العناصر.'],
 ['أرخميدس','الهندسة والقياس','درس المساحات والحجوم وقدم طرائق رياضية مبتكرة.'],
 ['ابن الهيثم','الهندسة والبصريات','ربط التفكير الرياضي بالبرهان ودراسة الضوء.'],
 ['عمر الخيام','الجبر والهندسة','درس المعادلات التكعيبية وحلولها الهندسية.'],
 ['إسحاق نيوتن','التفاضل والتكامل','أسهم في تطوير حساب التفاضل والتكامل وتطبيق الرياضيات في الفيزياء.'],
 ['ليونارد أويلر','التحليل ونظرية الأعداد','قدم إسهامات واسعة في الدوال والرموز الرياضية ونظرية الرسوم.'],
 ['مريم ميرزاخاني','الهندسة الحديثة','قدمت إسهامات في هندسة السطوح ونالت ميدالية فيلدز عام 2014.']
];
function mathKnowledge(){
 return '<div class="math98-knowledge"><details><summary><span aria-hidden="true">∑</span> فروع الرياضيات الرئيسية <small>٨ مجالات</small></summary><div class="math98-knowledge-grid">'+mathBranches.map(([icon,title,desc])=>'<article><span class="math98-symbol" aria-hidden="true">'+esc(icon)+'</span><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p></article>').join('')+'</div><p class="math98-note">هذه خريطة تعريفية؛ تتداخل فروع الرياضيات وتختلف تصنيفاتها بحسب المستوى والتخصص.</p></details>'+
 '<details><summary><span aria-hidden="true">★</span> علماء بارزون في تاريخ الرياضيات <small>٨ علماء</small></summary><div class="math98-knowledge-grid">'+mathScholars.map(([name,field,desc])=>'<article><strong>'+esc(name)+'</strong><small>'+esc(field)+'</small><p>'+esc(desc)+'</p></article>').join('')+'</div><button type="button" class="outline" data-route="library">استكشف المزيد في المكتبة الرياضية</button></details></div>';
}
function mathOriginal(){
 if(typeof afaqFinalAboutMarkup!=='function')return '';
 const h=document.createElement('div');h.innerHTML=afaqFinalAboutMarkup();
 const root=h.querySelector('.afaq-about-2026');if(!root)return '';
 root.classList.add('academy-math-original','math98-about');
 root.querySelector('.afaq-about-audiences')?.remove();
 root.querySelector('.afaq-final-intro-illustration')?.remove();
 const intro=root.querySelector('.afaq-final-intro-main');if(intro)intro.classList.add('math98-block','math98-intro');
 const copy=root.querySelector('.afaq-final-intro-copy');if(copy){copy.querySelector('.afaq-final-eyebrow')?.remove();copy.querySelector('.afaq-final-intro-highlights')?.remove();copy.insertAdjacentHTML('beforeend',mathKnowledge());}
 const path=root.querySelector('.afaq-about-learning-path');if(path&&copy){copy.appendChild(path);}
 const heading=root.querySelector('.afaq-about-block-heading');const cards=root.querySelector('.afaq-about-rich-cards');
 if(heading&&cards){const section=document.createElement('section');section.className='math98-block math98-services';heading.before(section);section.append(heading,cards);const title=heading.querySelector('h3');if(title)title.textContent='ماذا تجد في أكاديمية آفاق التعليمية الشاملة؟';heading.querySelector('span')?.remove();
 const symbols=['▤','✓','↗','✦','▥','★','♫','△'];
 [...cards.children].forEach((card,i)=>{const art=card.querySelector('.afaq-final-card-art');if(art){art.textContent=symbols[i]||'✦';art.setAttribute('aria-hidden','true');}card.querySelector('.afaq-about-card-top')?.remove();});
 }
 return root.outerHTML;
}
function journeyCards(){
 return '<section class="academy-journeys"><h2>رحلتك التعليمية في أكاديمية آفاق التعليمية الشاملة</h2><p>اختر المسار المناسب لدورك والمادة التعليمية.</p><div class="academy-journey-grid">'+
 button('academy_student_math','رحلة طالب الرياضيات','دروسي واختباراتي ونتائجي ومسابقاتي','∑')+
 button('academy_teacher_math','رحلة معلم الرياضيات','التحضير والتدريس والرصد والطباعة','▤')+
 button('academy_student_subjects','رحلة الطالب في المواد الأخرى','المناهج والكتب والدروس ونماذج الاختبارات','📚')+
 button('academy_teacher_subjects','رحلة معلم المواد الأخرى','بوابات المواد وإعداد المحتوى والموارد','✎')+'</div></section>';
}
const studentSession=()=>auth.user?.role==='student'&&!!auth.token;
function studentLinks(){
 return '<div class="academy-subject-grid">'+
 '<button type="button" class="academy-link-card" data-academy-student="lessons"><strong>دروسي المنشورة</strong><small>الدروس المعتمدة من معلمي</small></button>'+
 '<button type="button" class="academy-link-card" data-academy-student="grades"><strong>درجاتي ونتائجي</strong><small>النتائج وأوراق التقييم المسموح بها</small></button>'+
 (studentSession()?'<button type="button" class="academy-link-card" data-academy-student="grade"><strong>دروس صفي والأنشطة الرياضية</strong><small>المسار المخصص لصفي الدراسي</small></button>':button('learning','الدروس والأنشطة الرياضية','مسارات الصفوف التعليمية','📖'))+
 button('question_bank','بنك الأسئلة والتدريب','الفهم والتطبيق والاستدلال','✓')+
 '<a class="academy-link-card" href="exams.html"><strong>نماذج الاختبارات</strong><small>المراجعة والتدريب والطباعة</small></a>'+
 button('work','أوراق العمل','التطبيق والمراجعة','▤')+
 button('adaptive','العلاج والإثراء','أنشطة بحسب المستوى','✦')+
 '<a class="academy-link-card" href="competition.html"><strong>نجوم آفاق الرياضيات</strong><small>المسابقة ونتائجها وفق حسابك</small></a>'+
 button('academy_math','استكشف بوابة الرياضيات','المكتبة والمبادرات والتجارب','π')+'</div>';
}
function teacherLinks(){
 return '<div class="academy-subject-grid"><button type="button" class="academy-link-card" data-academy-teacher="workspace"><strong>صفحة المعلم</strong><small>أعمال التدريس والتحضير والرصد</small></button>'+
 '<button type="button" class="academy-link-card" data-academy-staff="lesson_preparation"><strong>منظومة آفاق للدروس</strong><small>ورشة التحضير وLovable والطباعة</small></button>'+
 '<button type="button" class="academy-link-card" data-academy-staff="official_register"><strong>سجل درجات الطلاب</strong><small>الرصد الفعلي وكشوف الشعب</small></button>'+
 button('academy_math','بوابة الرياضيات','المبادرات والدروس والموارد','π')+'</div>';
}
function subjectJourney(teacher){
 return '<div class="academy-subject-grid">'+subjects.filter(s=>s.id!=='math').map(s=>{
  const a=settings(s.id);
  return teacher?'<article class="academy-tool-card"><h3>'+esc(a.title||s.title)+'</h3><p>'+esc(a.description||s.desc)+'</p>'+button(PAGE+s.id,'عرض البوابة','المحتوى المنشور',s.icon)+(canManage()?'<button type="button" class="outline" data-academy-manage="'+s.id+'">إعداد الموارد والمحتوى</button>':'')+'</article>':button(PAGE+s.id,a.title||s.title,'الدروس والكتب والاختبارات والموارد',s.icon)
 }).join('')+'</div>';
}
function journeyPage(p){
 const teacher=p.includes('_teacher_'),math=p.endsWith('_math'),title=teacher?(math?'معلم الرياضيات':'معلم المواد الأخرى'):(math?'طالب الرياضيات':'طالب المواد الأخرى');
 return '<div class="container academy-portal academy-journey-page" dir="rtl"><nav class="academy-breadcrumb"><button class="outline" data-route="home">الصفحة الرئيسية</button><span>'+esc(title)+'</span></nav>'+
 '<header class="academy-portal-head"><h1>'+esc(title)+'</h1><p>'+(teacher?'مسار أعمال التدريس حسب الصلاحيات المعتمدة.':'عالم الطالب: المحتوى التعليمي والأنشطة والمتابعة الشخصية.')+'</p></header>'+
 (teacher?(!auth.user?'<p class="notice">سجّل الدخول بحساب مخوّل للوصول إلى أدوات المعلم. <button class="primary" data-academy-teacher="workspace">دخول المعلم</button></p>':!canEdit()?'<p class="notice">حسابك الحالي غير مخوّل بأعمال التدريس.</p>':''):(studentSession()?'<p class="notice">حساب الطالب متصل. <button class="outline" data-academy-student="account">العودة إلى حسابي</button></p>':'<p class="notice">يمكن تصفح الموارد العامة، أما الدروس الخاصة والنتائج فتتطلب حساب الطالب. <button class="primary" data-academy-student="account">دخول الطالب</button></p>'))+
 (math?(teacher?((canEdit()&&auth.token)?teacherLinks():'<p class="notice">تظهر أدوات التحضير والرصد بعد الدخول بحساب مخوّل.</p>'):studentLinks()):subjectJourney(teacher))+
 (teacher&&!math?'<p class="notice">إدارة محتوى البوابات متاحة حاليًا للمشرف الرئيسي. صلاحيات معلمي المواد المستقلة والتحضير والرصد لكل مادة لم تُفعّل بعد.</p>':'')+
 (!teacher&&!math?'<section class="academy-tool-card"><h2>نتائجي وأعمالي</h2><p>تظهر النتائج الشخصية المعتمدة في حسابك. سجل الدرجات الحالي خاص بالرياضيات؛ ولا توجد درجات للمواد الأخرى قبل اعتماد سجلاتها.</p><button class="outline" data-academy-student="grades">النتائج المعتمدة في حسابي</button></section>':'')+
 '<div class="academy-journey-return"><h2>تنقّل بين مساراتك</h2><div class="academy-subject-grid">'+(teacher?button('academy_teacher_math','معلم الرياضيات','أعمال التدريس','▤')+button('academy_teacher_subjects','معلم المواد الأخرى','بوابات المواد','✎'):button('academy_student_math','طالب الرياضيات','دروسي ونتائجي','∑')+button('academy_student_subjects','طالب المواد الأخرى','بوابات المناهج','📚'))+'</div></div></div>';
}
function mathTools(){
 const staff=typeof ofRead==='function'&&ofRead()&&!!auth.token;
 return (canEdit()&&auth.token||staff?'<section class="academy-math-tools"><h2>أعمال المعلم والتقويم</h2><div class="academy-resource-grid">'+
 '<article class="academy-tool-card"><h3>منظومة آفاق للدروس — الرياضيات</h3><p>تحضير مستقل لكل درس، Lovable، أوراق العمل، التقويم والطباعة.</p><button type="button" data-academy-staff="lesson_preparation" class="primary">فتح لوحة تحضير الدروس</button><small>للمشرف والمعلم المخوّل.</small></article>'+
 '<article class="academy-tool-card"><h3>درجات الطلاب — الرياضيات</h3><p>الرصد الفعلي وكشوف الشعب والنقاط A± من السجل الحالي.</p><button type="button" data-academy-staff="official_register" class="primary">'+(staff?'فتح صفحة سجل الدرجات':'درجات الطلاب / درجاتي')+'</button><small>تطبق صلاحيات الحساب الحالية.</small></article></div></section>':'')+
 '<section class="math98-section-links"><div class="academy-subject-grid">'+mathLinks.map(v=>button(...v)).join('')+
 '<a class="academy-link-card" href="competition.html"><span class="academy-card-icon" aria-hidden="true">★</span><strong>نجوم آفاق الرياضيات</strong><small>البوابة المستقلة للمسابقة</small></a><a class="academy-link-card" href="exams.html"><span class="academy-card-icon" aria-hidden="true">✓</span><strong>نماذج الاختبارات</strong><small>الاختبارات والتدريب والطباعة</small></a></div></section>';
}
function cardResource(r){
 const d=decodeResource(r),u=https(r.resource_url);
 return '<article class="academy-tool-card"><small>'+esc(sections.find(([k])=>k===d.section)?.[1]||'مصادر')+(r.grade?' • الصف '+esc(r.grade):'')+'</small><h3>'+esc(r.title)+'</h3><p style="white-space:pre-wrap">'+esc(d.description)+'</p>'+(u?'<a class="outline" rel="noopener noreferrer" target="_blank" href="'+esc(u)+'">فتح المورد</a>':'')+'</article>';
}
function portal(id){
 const s=find(id),a=settings(id);const grade=studentSession()?Number(auth.user.grade||auth.profile?.student?.grade):0;const items=resourceRows(id).filter(r=>!grade||!r.grade||Number(r.grade)===grade);
 const resources=
 '<section class="academy-subject-resources"><h2>المحتوى التعليمي</h2><div class="academy-filter"><button type="button" data-academy-section="all" class="'+(selectedSection==='all'?'primary':'outline')+'">جميع الأقسام</button>'+
 sections.map(([k,v])=>'<button type="button" data-academy-section="'+k+'" class="'+(selectedSection===k?'primary':'outline')+'">'+v+'</button>').join('')+'</div>'+
 (publicError?'<p class="notice">'+esc(publicError)+'</p>':!loaded?'<p>جارٍ قراءة المحتوى المنشور…</p>':'')+
 '<div class="academy-resource-grid">'+items.filter(r=>selectedSection==='all'||decodeResource(r).section===selectedSection).map(cardResource).join('')+'</div>'+
 (loaded&&!items.some(r=>selectedSection==='all'||decodeResource(r).section===selectedSection)?'<p class="notice">لم تُضف مواد منشورة لهذا القسم بعد.</p>':'')+'</section>';

 if(id==='math'){
  const studentTools=studentSession()?'<div class="math98-account"><button type="button" class="outline" data-academy-student="account">حسابي الدراسي</button><button type="button" class="outline" data-academy-student="grades">درجاتي ونتائجي</button></div>':'';
  return '<div class="container academy-portal math98-portal ia-home-initiatives-restricted" dir="rtl"><nav class="academy-breadcrumb"><button class="outline" data-route="home">الصفحة الرئيسية</button><span>بوابة الرياضيات</span></nav>'+
  '<header class="math98-title"><div><h1>بوابة الرياضيات</h1><p>نفهم • نطبّق • نستدل</p></div>'+(canManage()?'<button class="outline" data-academy-manage="math">إدارة البوابة والمحتوى</button>':'')+'</header>'+
  mathOriginal()+'<section class="math98-block math98-sections"><h2>أقسام بوابة الرياضيات</h2><div class="academy-subject-grid math98-journeys">'+button('academy_student_math','رحلة طالب الرياضيات','الدروس والاختبارات والنتائج','∑')+(!studentSession()?button('academy_teacher_math','معلم الرياضيات','التحضير والتدريس والتقويم','▤'):'')+'</div>'+studentTools+mathTools()+'</section>'+resources+mathInitiatives()+'</div>';
 }
 return '<div class="container academy-portal" dir="rtl"><nav class="academy-breadcrumb"><button class="outline" data-route="home">الصفحة الرئيسية</button><span>'+GROUP+'</span></nav>'+themeBlock(id)+
 '<header class="academy-portal-head"><h1>بوابة '+esc(a.title||s.title)+'</h1><p>'+esc(a.description||s.desc)+'</p>'+
 (canManage()?'<button class="outline" data-academy-manage="'+id+'">إدارة البوابة والصور والمحتوى</button>':'')+'</header>'+
 '<div class="academy-subject-grid">'+button('academy_student_subjects','طالب المواد الأخرى','العودة إلى مسار الطالب','📚')+(!studentSession()?button('academy_teacher_subjects','معلم المواد الأخرى','العودة إلى مسار المعلم','✎'):'')+'</div>'+
 (studentSession()?'<section class="academy-tool-card"><h2>حسابي الدراسي</h2><button type="button" class="outline" data-academy-student="account">العودة إلى حسابي</button><small>ستظهر نتائج هذه المادة بعد اعتماد سجلها الخاص.</small></section>':'')+resources+'</div>';
}
let manageId='home';
function opts(list,selected){return list.map(([k,v])=>'<option value="'+esc(k)+'"'+(k===selected?' selected':'')+'>'+esc(v)+'</option>').join('')}
function adminPage(){
 if(!canManage())return '<div class="container"><p class="notice">إدارة البوابات متاحة للمشرف الرئيسي فقط.</p></div>';
 const a=settings(manageId,admin),row=resourceRows(manageId,admin).find(r=>String(r.id)===editId),d=row?decodeResource(row):{section:'books',description:''};
 return '<div class="container academy-portal"><button data-route="home" class="outline">العودة للرئيسية</button> <button class="outline" data-route="'+(manageId==='home'?'home':PAGE+manageId)+'">معاينة الصفحة</button><h1>إدارة '+GROUP+'</h1>'+
 '<label>اختر الصفحة<select id="academy-manage-id">'+opts([['home','الصفحة الرئيسية'],...subjects.map(s=>[s.id,s.title])],manageId)+'</select></label>'+
 (notice?'<p role="status">'+esc(notice)+'</p>':'')+(error?'<p role="alert" class="notice">'+esc(error)+'</p>':'')+
 (adminBusy?'<p>جارٍ تحميل الإعدادات المحفوظة…</p>':'<form id="academy-theme-form" class="panel"><h2>الصور والثيمة</h2>'+
 (manageId==='home'?'':'<label>اسم البوابة<input name="title" required maxlength="100" value="'+esc(a.title)+'"></label><label>الوصف<textarea name="description" maxlength="500">'+esc(a.description)+'</textarea></label>')+
 (manageId==='home'?'<p>تبدأ الرئيسية بألوان عُمان، ثم تنتقل تلقائيًا بين جميع الثيمات التعليمية. اختر هنا ثيمة لتخصيص صورها، أو خصص ثيمة المادة من بوابتها.</p><label>مدة عرض كل موضوع (بالثواني)<input type="number" name="home_cycle_seconds_v83" min="3" max="60" value="'+esc(a.home_cycle_seconds_v83||3)+'"></label><fieldset><legend>بطاقة جديدنا</legend><label>العنوان<input name="urgent_title" maxlength="80" value="'+esc(!a.urgent_title||a.urgent_title==='المستجد'?'جديدنا':a.urgent_title)+'"></label>'+newsAdmin(a)+'</fieldset>':'')+
 '<label>الثيمة<select name="theme">'+opts(Object.entries(themes).map(([k,v])=>[k,v[0]]),a.theme)+'</select></label>'+
 '<label>رابط الصورة الكبيرة (HTTPS)<input name="main_url" type="url" value="'+esc(a.main_url)+'"></label><label>رابط الصورة الصغيرة (HTTPS)<input name="small_url" type="url" value="'+esc(a.small_url)+'"></label>'+
 '<a href="https://images.google.com/" target="_blank" rel="noopener noreferrer">البحث عن صور مناسبة (تحقق من حق استخدامها)</a>'+
 '<label>عبارات أو رموز متدرجة — كل عنصر في سطر<textarea name="small_lines" rows="4" maxlength="2500">'+esc(a.small_lines)+'</textarea></label><label>المدة بالثواني<input type="number" name="interval" min="3" max="30" value="'+esc(a.interval)+'"></label><button class="primary" type="submit">حفظ الثيمة ونشرها</button></form>'+
 (manageId==='home'?'':'<form id="academy-resource-form" class="panel"><h2>'+(row?'تعديل المورد':'إضافة كتاب أو درس أو مورد')+'</h2><label>القسم<select name="section">'+opts(sections,d.section)+'</select></label><label>العنوان<input name="title" required minlength="2" maxlength="180" value="'+esc(row?.title)+'"></label><label>الصف<select name="grade">'+opts([['','جميع الصفوف'],...Array.from({length:12},(_,i)=>[String(i+1),'الصف '+(i+1)])],String(row?.grade||''))+'</select></label><label>المحتوى أو الوصف<textarea name="description" rows="5" maxlength="6500">'+esc(d.description)+'</textarea></label><label>رابط المورد أو الملف (HTTPS)<input type="url" name="resource_url" value="'+esc(row?.resource_url)+'"></label><label><input type="checkbox" name="published" '+(row?.published?'checked':'')+'> نشر المورد للطلاب والزوار</label><button type="submit" class="primary">حفظ المورد</button> <button type="button" data-academy-edit="" class="outline">مورد جديد</button></form><h2>الموارد المحفوظة</h2>'+resourceRows(manageId,admin).map(r=>'<article class="panel"><strong>'+esc(r.title)+'</strong> • '+(r.published?'منشور':'مسودة')+' <button type="button" class="outline" data-academy-edit="'+esc(r.id)+'">تحرير / إخفاء</button></article>').join('')))+ '</div>';
}
async function loadPublic(){if(busy)return;busy=true;try{const x=await api('public_content');pub=(x.items||[]).filter(r=>String(r.unit||'').startsWith('afaq:portal:'));loaded=true;publicError=''}catch(err){publicError='تعذر تحميل محتوى البوابات: '+err.message}finally{busy=false;if(state.page==='home'||isPage(state.page))render();}}
async function loadAdmin(){if(!canManage()||adminBusy)return;const token=auth.token;adminBusy=true;adminOwner=token;try{const r=await api('content_list');if(token===auth.token)admin=(r.items||[]).filter(x=>String(x.unit||'').startsWith('afaq:portal:'))}catch(err){error=err.message}finally{adminBusy=false;if(token===auth.token&&state.page==='dashboard'&&auth.section==='academy_portals')render()}}
function manage(id){if(!canManage())return;manageId=id==='home'||find(id)?id:'home';editId='';notice='';error='';admin=[];auth.section='academy_portals';route('dashboard');void loadAdmin()}
const priorPanel=staffPanel;staffPanel=function(...args){return auth.section==='academy_portals'?adminPage():priorPanel.apply(this,args)};
const priorDash=hubStaffDashboard;hubStaffDashboard=function(...args){const h=priorDash.apply(this,args);return h+(canManage()&&!window.afaqTeacherNavigationView?.()&&!h.includes('العودة إلى حساب المشرف')?'<section class="container panel"><h2>'+GROUP+'</h2><button class="primary" data-academy-manage="home">إدارة البوابات التعليمية</button></section>':'')};
/* Save only the selected public resource category in browser history. */
let restoreSection=null;
window.afaqAcademyNavigationView=()=>isSubjectPage(state.page)?selectedSection:null;
window.afaqRestoreAcademyNavigation=value=>{restoreSection=sections.some(([key])=>key===value)?value:'all'};
const prevRender=render;let ticker=null,lastPage='';
render=function(...args){
 if(lastPage!==state.page){lastPage=state.page;selectedSection='all';if(state.page==='home'){homeIndex=0;homeDue=0;}}
 if(restoreSection!==null){selectedSection=restoreSection;restoreSection=null;}
 if(adminOwner&&adminOwner!==auth.token){admin=[];adminOwner='';editId='';notice='';error=''}
 if(isPage(state.page)){document.getElementById('app').innerHTML=JOURNEYS.includes(state.page)?journeyPage(state.page):portal(state.page.slice(PAGE.length));attach();if(typeof attachPortal==='function')attachPortal();}
 else{prevRender.apply(this,args);if(state.page==='dashboard'&&studentSession()){const app=document.getElementById('app');if(app&&!app.querySelector('.academy-student-shortcuts'))app.insertAdjacentHTML('afterbegin','<section class="container academy-student-shortcuts"><h2>عالمي التعليمي</h2><div class="academy-subject-grid">'+'<button type="button" class="academy-link-card" data-academy-journey="academy_student_math"><strong>عالمي في الرياضيات</strong><small>دروسي واختباراتي ونتائجي</small></button><button type="button" class="academy-link-card" data-academy-journey="academy_student_subjects"><strong>بوابات المواد الأخرى</strong><small>الدروس والكتب والاختبارات</small></button>'+'</div></section>');}if(state.page==='dashboard'&&['lesson_preparation','official_register'].includes(auth.section)){const app=document.getElementById('app');if(app&&!app.querySelector('.academy-return'))app.insertAdjacentHTML('afterbegin','<div class="container academy-return"><button type="button" class="outline" data-academy-back-math>العودة إلى بوابة الرياضيات</button></div>')}}
 const rotor=document.querySelector('#app [data-academy-home-carousel]');if(rotor)paintHomeSlide(rotor);
 if(ticker)clearInterval(ticker);if(rotor||document.querySelector('.academy-theme-pair'))ticker=setInterval(()=>{tickHome();for(const b of document.querySelectorAll('.academy-theme-pair')){if(!b.isConnected||document.hidden||(b.dataset.academyHomePair&&homePaused))continue;const label=b.querySelector('[data-academy-slide]'),spans=[...label.children];if(spans.length<2)continue;const now=Date.now(),ms=Number(b.dataset.academySeq)*1000;if(!b._academyNext)b._academyNext=now+ms;if(now<b._academyNext)continue;b._academyNext=now+ms;const idx=(Number(label.dataset.academySlide)+1)%spans.length;label.dataset.academySlide=idx;spans.forEach((x,i)=>x.hidden=i!==idx);const sym=b.querySelector('.academy-theme-mini-symbol');if(sym)sym.textContent=spans[idx].textContent;}},250);
};
function openStaff(tab){
 if(tab==='lesson_preparation'&&canEdit()&&auth.token||tab==='official_register'&&typeof ofRead==='function'&&ofRead()&&auth.token){auth.section=tab;route('dashboard');if(typeof hubLoadForTab==='function')hubLoadForTab(tab);return}
 if(tab==='official_register'&&studentSession()){route('dashboard',false);document.querySelector('#pr75OwnResults, .ar-student-card')?.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(!auth.user){document.getElementById('accountBtn')?.click();return}
 alert('هذه الصفحة متاحة للحسابات المخوّلة فقط.');
}
document.addEventListener('click',ev=>{
 const shortcut=ev.target.closest('[data-academy-journey]');if(shortcut&&JOURNEYS.includes(shortcut.dataset.academyJourney)){route(shortcut.dataset.academyJourney);return}
 const student=ev.target.closest('[data-academy-student]');if(student){
  if(!studentSession()){if(!auth.user)selectEntryGate('student');else alert('سجّل الدخول بحساب الطالب أولًا.');return}
  if(student.dataset.academyStudent==='grade'){const g=Number(auth.user.grade||auth.profile?.student?.grade);if(Number.isInteger(g)&&g>=1&&g<=12){state.grade=g;state.lessonUnit=0;route('grade');}else route('learning');return}
  route('dashboard',false);
  const target=student.dataset.academyStudent==='grades'?'#pr75OwnResults, .ar-student-card':student.dataset.academyStudent==='lessons'?'#afaqStudentPublishedLessons':null;
  if(target)document.querySelector(target)?.scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo({top:0,behavior:'smooth'});return
 }
 const teacher=ev.target.closest('[data-academy-teacher]');if(teacher){if(!auth.user){selectEntryGate('supervision');return}if(!canEdit()||!auth.token){alert('أعمال المعلم متاحة للحسابات المخوّلة فقط.');return}if(typeof window.afaqEnterTeacherWorkspace==='function')window.afaqEnterTeacherWorkspace();return}
 const expand=ev.target.closest('[data-academy-expand]');if(expand&&state.page==='home'){homeExpanded=!homeExpanded;homePaused=true;paintHomeSlide(expand.closest('[data-academy-home-carousel]'),true);return}
 const changeSlide=ev.target.closest('[data-academy-slide-index],[data-academy-cycle]');if(changeSlide&&state.page==='home'){
  const row=changeSlide.closest('[data-academy-home-carousel]');if(!row)return;
  if(changeSlide.hasAttribute('data-academy-slide-index')){homeIndex=Number(changeSlide.dataset.academySlideIndex);homeExpanded=true;homePaused=true;}
  else if(changeSlide.dataset.academyCycle==='prev')homeIndex--;
  else if(changeSlide.dataset.academyCycle==='next')homeIndex++;
  else if(changeSlide.dataset.academyCycle==='pause')homePaused=!homePaused;
  paintHomeSlide(row,true);return;
 }
 const service=ev.target.closest('[data-academy-service]');if(service&&state.page==='home'){const target={subjects:'#academy-subject-directory',family:'#academy-family-fold',honor:'.afaq-honor-board',news:'.afaq-final-news-block'}[service.dataset.academyService];if(target){const node=document.querySelector('#app '+target);const fold=node?.closest('details');if(fold)fold.open=true;node?.scrollIntoView({behavior:'smooth',block:'start'});}return}
 const initiativeEntry=ev.target.closest('[data-academy-initiatives]');if(initiativeEntry){route(PAGE+'math',false);document.getElementById('academy-math-initiatives')?.scrollIntoView({behavior:'smooth',block:'start'});return}
 const a=ev.target.closest('[data-academy-manage]');if(a){manage(a.dataset.academyManage);return}
 const b=ev.target.closest('[data-academy-staff]');if(b){openStaff(b.dataset.academyStaff);return}
 if(ev.target.closest('[data-academy-back-math]')){route(PAGE+'math');return}
 const s=ev.target.closest('[data-academy-section]');if(s&&isPage(state.page)){selectedSection=s.dataset.academySection;render();return}
 const e=ev.target.closest('[data-academy-edit]');if(e&&canManage()){editId=e.dataset.academyEdit;render();}
});
document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-academy-expand]')){ev.preventDefault();ev.target.click()}});
document.addEventListener('change',ev=>{if(ev.target.id==='academy-manage-id'&&canManage()){manageId=ev.target.value;editId='';notice='';error='';render()}});
document.addEventListener('submit',async ev=>{
 if(!['academy-theme-form','academy-resource-form'].includes(ev.target.id)||!canManage()||adminBusy)return;
 ev.preventDefault();const f=ev.target,d=Object.fromEntries(new FormData(f)),token=auth.token,id=manageId,isTheme=f.id==='academy-theme-form';
 let payload;
 try{
  if(isTheme){for(const k of ['main_url','small_url','news_image_v125','news_url_1','news_url_2','news_url_3'])if(d[k]&&!https(d[k]))throw Error('روابط الصور يجب أن تكون HTTPS.');const old=admin.find(r=>r.unit===unit(id,'settings')&&r.kind==='library');payload={id:old?.id,kind:'library',unit:unit(id,'settings'),title:'إعدادات بوابة '+(find(id)?.title||'الرئيسية'),body:JSON.stringify({...d,interval:Number(d.interval)||6}),published:true};}
  else{if(d.resource_url&&!https(d.resource_url))throw Error('رابط المورد يجب أن يكون HTTPS.');const old=resourceRows(id,admin).find(r=>String(r.id)===editId);payload={id:old?.id,kind:'library',unit:unit(id,'resources'),title:d.title,grade:d.grade||null,body:JSON.stringify({section:d.section,description:d.description}),resource_url:d.resource_url,published:!!d.published};}
  const submit=f.querySelector('[type="submit"]');if(submit)submit.disabled=true;
  await api('save_content',payload);if(auth.token!==token)return;notice='حُفظ المحتوى في قاعدة البيانات.';error='';editId='';await loadAdmin();await loadPublic();
 }catch(err){if(auth.token===token){error=err.message;notice='';render()}}
});
const initial=(window.AFAQ_REQUESTED_HASH||location.hash.slice(1));if(isPage(initial)){state.page=initial;try{history.replaceState(null,'','#'+initial)}catch{}}
void loadPublic();if(isPage(state.page))render();
})();