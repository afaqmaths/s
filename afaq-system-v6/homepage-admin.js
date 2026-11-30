/* Published homepage editor, restricted by RLS to DEMO-A supervisor. */
(function(){
 const orig=render,scopeId='b5886c2f-d17f-49d2-a334-f16325ecf221';
 const labels={title:'العنوان المتحرك',doors:'أبواب المعرفة',news:'الأخبار',links:'المكتبة والروابط الخاصة',honor:'لوحة الشرف',initiatives:'المبادرات',schools:'المدارس',galaxy:'مجرة المواد'};
 const safe=V6_HOME_ESC, checked=v=>v?' checked':'', selected=(v,x)=>v===x?' selected':'';
 const field=(label,name,value,max=120)=>'<label>'+safe(label)+'<input name="'+name+'" maxlength="'+max+'" value="'+safe(value)+'" required></label>';
 function attach(){
 if(school!==scopeId||!supervisor())return;
 const panel=document.createElement('section');panel.id='v6-home-studio';
 panel.innerHTML='<h2>إدارة الصفحة الرئيسية المنشورة</h2><p class="muted">التغييرات مسودة محلية حتى تضغط نشر. هذه إعدادات عامة يراها الزوار، فلا تدخل أي بيانات خاصة أو روابط سرية. لوحة الشرف هنا لأسماء تجريبية فقط.</p><p role="status">جارٍ التحميل…</p><div class="v6-home-editor"></div>';
 $('#view').appendChild(panel);const out=panel.querySelector('[role=status]'),body=panel.querySelector('.v6-home-editor'),session=token;
 const active=()=>panel.isConnected&&token===session&&school===scopeId&&supervisor();
 let cfg,rev,editing='',saving=false;
 const redraw=()=>{
 if(!active())return;
 const row=cfg.links.find(l=>l.id===editing)||{title:'',url:'',side:'right',image:'',enabled:true};
 body.innerHTML='<details open><summary>العنوان العربي والإنجليزي</summary><form id="v6-home-title">'+field('العنوان بالعربية','ar',cfg.ar,90)+field('العنوان بالإنجليزية','en',cfg.en,90)+'<button>حفظ في المسودة</button></form></details>'+
 '<details open><summary>الروابط والصور في الجانبين</summary>'+['right','left'].map(side=>'<h3>'+(side==='right'?'الجانب الأيمن':'الجانب الأيسر')+'</h3><form data-home-heading="'+side+'">'+field('عنوان الجانب','title',cfg.headings[side].title)+field('وصف الجانب','subtitle',cfg.headings[side].subtitle)+'<button>حفظ في المسودة</button></form>'+cfg.links.filter(l=>l.side===side).map(l=>'<article><strong>'+safe(l.title)+'</strong> — '+(l.enabled?'ظاهر':'مخفي')+'<div class="row"><button type="button" data-he="edit" data-id="'+safe(l.id)+'">تعديل</button><button type="button" data-he="toggle" data-id="'+safe(l.id)+'">'+(l.enabled?'إخفاء':'إظهار')+'</button><button type="button" data-he="up" data-id="'+safe(l.id)+'">أعلى</button><button type="button" data-he="down" data-id="'+safe(l.id)+'">أسفل</button><button type="button" data-he="delete" data-id="'+safe(l.id)+'">حذف</button></div></article>').join('')).join('')+
 '<form id="v6-home-link"><h3>'+(editing?'تعديل الرابط':'إضافة رابط جديد')+'</h3>'+field('العنوان الظاهر','title',row.title)+'<label>عنوان ويب عام HTTPS<input name="url" type="url" maxlength="2048" required value="'+safe(row.url)+'"></label><label>الجانب<select name="side"><option value="right"'+selected(row.side,'right')+'>الأيمن</option><option value="left"'+selected(row.side,'left')+'>الأيسر</option></select></label><label>الصورة<select name="image"><option value="">رابط نصي لامع</option>'+V6_HOME_IMAGES.map((p,i)=>'<option value="'+safe(p)+'"'+selected(row.image,p)+'>'+['كرة القدم — beIN','مباريات اليوم','Rocket League','Fortnite'][i]+'</option>').join('')+'</select></label><label><input type="checkbox" name="enabled"'+checked(row.enabled)+'> ظاهر للزوار</label><button>حفظ في المسودة</button><button type="button" data-he="cancel">إلغاء التعديل</button></form></details>'+
 '<details><summary>لوحة الشرف — ست فئات</summary>'+cfg.categories.map(c=>'<form data-home-honor="'+safe(c.id)+'">'+field('اسم الفئة','title',c.title)+field('وصف الفئة','description',c.description,180)+'<label><input type="checkbox" name="enabled"'+checked(c.enabled)+'> إظهار الفئة</label><div>'+Array.from({length:5},(_,i)=>'<label><input type="checkbox" name="student" value="'+(i+1)+'"'+checked(c.entries.includes(i+1))+'> طالب تجريبي '+(i+1)+'</label>').join('')+'</div><button>حفظ الفئة في المسودة</button></form>').join('')+'</details>'+
 '<details><summary>إظهار الأقسام وترتيبها</summary>'+cfg.sections.map(k=>'<article><strong>'+labels[k]+'</strong> — '+(cfg.hidden.includes(k)?'مخفي':'ظاهر')+' <button type="button" data-hs="toggle" data-id="'+k+'">إظهار / إخفاء</button> <button type="button" data-hs="up" data-id="'+k+'">أعلى</button> <button type="button" data-hs="down" data-id="'+k+'">أسفل</button></article>').join('')+'</details>'+
 '<p><button type="button" id="v6-home-publish">اعتماد ونشر الإعدادات للزوار</button> <button type="button" data-he="reload">استرجاع النسخة المنشورة</button> <a href="./index.html" target="_blank" rel="noopener">معاينة الموقع المنشور</a></p>';
 };
 function dirty(){out.textContent='تم تعديل المسودة؛ لم تُنشر بعد.';redraw()}
 async function loadHome(){try{const x=await v6HomeFetch();if(!active())return;cfg=x.payload;rev=x.revision;editing='';redraw();out.textContent='تم تحميل الإصدار المنشور '+rev+'.'}catch(e){if(active())out.textContent='تعذر استرجاع الإعدادات المنشورة.'}}
 body.addEventListener('submit',e=>{if(!active()||!cfg||saving)return;const f=e.target;e.preventDefault();const d=new FormData(f);
 if(f.id==='v6-home-title'){cfg.ar=d.get('ar').trim();cfg.en=d.get('en').trim();if(!cfg.ar||!cfg.en){out.textContent='أدخل عنوانين صالحين.';return}}
 else if(f.id==='v6-home-link'){const url=v6HomeUrl(d.get('url')),title=d.get('title').trim();if(!url||!title){out.textContent='أدخل عنوانًا ورابط HTTPS عامًا صالحًا.';return}if(!editing&&cfg.links.length>=100){out.textContent='الحد الحالي 100 رابط.';return}const l={id:editing||crypto.randomUUID(),title,url,side:d.get('side'),image:d.get('image'),enabled:d.has('enabled')};const i=cfg.links.findIndex(x=>x.id===editing);if(i<0)cfg.links.push(l);else cfg.links[i]=l;editing=''}
 else if(f.dataset.homeHeading){cfg.headings[f.dataset.homeHeading]={title:d.get('title').trim(),subtitle:d.get('subtitle').trim()}}
 else if(f.dataset.homeHonor){const c=cfg.categories.find(x=>x.id===f.dataset.homeHonor);c.title=d.get('title').trim();c.description=d.get('description').trim();c.enabled=d.has('enabled');c.entries=d.getAll('student').map(Number)}
 else return;
 cfg=v6HomeNormalize(cfg);dirty();
 });
 body.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!active()||!cfg||saving)return;const id=b.dataset.id;
 if(b.id==='v6-home-publish'){
 saving=true;body.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);out.textContent='جارٍ اعتماد ونشر الإعدادات…';
 try{const rows=await http('/rest/v1/v6_homepage_public?id=eq.1&revision=eq.'+rev+'&select=payload,revision',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({payload:v6HomeNormalize(cfg),revision:rev+1})});if(!active())return;if(!Array.isArray(rows)||rows.length!==1)throw Error('تغير الإصدار أو لا توجد صلاحية؛ استرجع النسخة المنشورة قبل المحاولة.');cfg=v6HomeNormalize(rows[0].payload);rev=rows[0].revision;const check=await v6HomeFetch();if(check.revision!==rev)throw Error('تم الحفظ لكن لم يتأكد استرجاع الإصدار.');if(active())out.textContent='تم النشر والتحقق من الإصدار العام '+rev+'.'}catch(err){if(active())out.textContent='تعذر تأكيد النشر: '+err.message}finally{saving=false;if(active())redraw()}return;
 }
 if(b.dataset.he==='reload'){await loadHome();return}
 if(b.dataset.he==='cancel'){editing='';redraw();return}
 if(b.dataset.he){const i=cfg.links.findIndex(x=>x.id===id);if(i<0)return;if(b.dataset.he==='edit'){editing=id;redraw();body.querySelector('#v6-home-link')?.scrollIntoView({block:'start'});return}if(b.dataset.he==='delete'){if(!confirm('حذف الرابط من المسودة؟'))return;cfg.links.splice(i,1);if(editing===id)editing=''}else if(b.dataset.he==='toggle')cfg.links[i].enabled=!cfg.links[i].enabled;else{const indices=cfg.links.map((l,j)=>l.side===cfg.links[i].side?j:-1).filter(j=>j>=0),at=indices.indexOf(i),j=indices[at+(b.dataset.he==='up'?-1:1)];if(j!==undefined)[cfg.links[i],cfg.links[j]]=[cfg.links[j],cfg.links[i]]}dirty();return}
 if(b.dataset.hs){const i=cfg.sections.indexOf(id);if(i<0)return;if(b.dataset.hs==='toggle')cfg.hidden=cfg.hidden.includes(id)?cfg.hidden.filter(k=>k!==id):[...cfg.hidden,id];else{const j=i+(b.dataset.hs==='up'?-1:1);if(j>=0&&j<cfg.sections.length)[cfg.sections[i],cfg.sections[j]]=[cfg.sections[j],cfg.sections[i]]}dirty()}
 });
 loadHome();
 }
 render=function(){orig();if(page==='settings'&&supervisor())attach()};
})();