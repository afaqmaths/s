/* V134 — five aligned news rows, alternating motion and source-dated headlines. */
'use strict';
const v13Types={
 general:{label:'الأخبار العامة والوطنية',emoji:'🌍',group:['national','world'],url:'https://www.omandaily.om/',source:'جريدة عُمان',theme:'general'},
 sport:{label:'الأخبار الرياضية',emoji:'⚽',group:['sport'],url:'https://www.omandaily.om/',source:'جريدة عُمان',theme:'sport'},
 business:{label:'المال والأعمال',emoji:'💼',group:['business'],url:'https://www.omandaily.om/',source:'جريدة عُمان',theme:'business'},
 science:{label:'العلم والثقافة والتكنولوجيا',emoji:'🔬',group:['science','technology','culture'],url:'https://www.omandaily.om/',source:'جريدة عُمان',theme:'science'}
};
const v13Escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const v13SafeUrl=url=>{try{const u=new window.URL(String(url||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const v134Date=new Intl.DateTimeFormat('ar-OM',{timeZone:'Asia/Muscat',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function v134Format(value){const t=Date.parse(value);return Number.isFinite(t)?v134Date.format(new Date(t)):''}
function v134Diverse(items,groups,limit){
 // Start with a mixture of the requested subcategories, then fill from the newest items.
 const results=[],used=new Set();
 const add=x=>{const k=x.url;if(!used.has(k)&&!used.has(x.title.trim().toLowerCase())){used.add(k);used.add(x.title.trim().toLowerCase());results.push(x)}};
 const grouped=groups.map(g=>items.filter(x=>x.category===g));
 const quota=Math.floor(limit/groups.length);
 for(let i=0;i<quota;i++)grouped.forEach(list=>{if(list[i]&&results.length<limit)add(list[i])});
 for(const x of items){if(results.length>=limit)break;add(x)}
 return results;
}
function v13Headlines(type){
 const conf=v13Types[type];if(!conf)return '';
 if(typeof aeEnsureNews==='function')aeEnsureNews();
 const data=aeState.news,items=Array.isArray(data?.items)?data.items.filter(x=>conf.group.includes(x.category)):[];
 const unique=new Set();
 const fresh=items.filter(x=>{
  const t=Date.parse(x?.published_at);if(!x?.title||!v13SafeUrl(x.url)||!Number.isFinite(t)||t<Date.now()-7*86400000||t>Date.now()+3600000)return false;
  const key=x.category+'|'+String(x.title).trim().toLowerCase();if(unique.has(key))return false;unique.add(key);return true;
 }).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
 // Arabic from local and regional sources takes precedence; other credible languages fill gaps.
 const arabic=fresh.filter(x=>/[\u0600-\u06ff]/.test(x.title)),others=fresh.filter(x=>!/[\u0600-\u06ff]/.test(x.title));
 const picked=v134Diverse([...arabic,...others],conf.group,type==='science'?9:type==='general'?8:7);
 const labels={national:'عُمان',world:'العالم',science:'علم',technology:'تقنية',culture:'ثقافة'};
 const links=picked.map(item=>{
  const label=['science','general'].includes(type)?labels[item.category]:'';
  const date=v134Format(item.published_at);
  const source=item.source||conf.source;
  return '<span class="v13-headline"><a href="'+v13Escape(v13SafeUrl(item.url))+'" target="_blank" rel="noopener noreferrer" title="'+v13Escape(source+' — نشر '+date)+'">'+
   (label?'<b>'+v13Escape(label)+'</b> ':'')+v13Escape(item.title)+'</a>'+
   '<small>'+v13Escape(source)+' <span aria-hidden="true">•</span> <time datetime="'+v13Escape(new Date(item.published_at).toISOString())+'">'+v13Escape(date)+'</time></small></span>';
 });
 if(type==='general')links.push('<span class="v13-headline v13-omani-source"><a href="https://omannews.gov.om/" target="_blank" rel="noopener noreferrer">🇴🇲 وكالة الأنباء العُمانية</a><small>المصدر الرسمي</small></span>');
 if(!picked.length)links.push('<span class="v13-headline v13-headline-fallback"><a href="'+v13Escape(conf.url)+'" target="_blank" rel="noopener noreferrer">الاطلاع على الأخبار من المصدر</a><small>'+(aeState.newsBusy?'جارٍ جلب الأخبار':'تعذّر جلب عناوين حديثة الآن ؛ ستُعاد المحاولة تلقائيًا')+'</small></span>');
 const checked=conf.group.map(g=>data?.categories_checked_at?.[g]).filter(Boolean).sort().at(-1);
 const stamp=v134Format(checked);
 const markup=links.join('<span class="v13-headline-separator" aria-hidden="true">●</span>');
 const duplicate=markup.replaceAll('<a ','<a tabindex="-1" ');
 const length=picked.reduce((n,x)=>n+x.title.length+String(x.source||'').length+18,0);
 const duration=Math.max(36,Math.min(155,Math.round(length*.13)));
 return '<aside class="v13-news-rail v13-news-rail--'+conf.theme+'" dir="rtl" aria-label="'+conf.label+'" data-v134-news="'+type+'">'+
  '<span class="v13-news-title">'+conf.emoji+' '+conf.label+'</span>'+
  '<div class="v13-headlines-viewport"><div class="v13-headlines-track" style="--news-duration:'+duration+'s">'+
  '<div class="v13-headlines-set">'+markup+'</div>'+
  '<div class="v13-headlines-set" aria-hidden="true">'+duplicate+'</div></div></div>'+
  '<span class="v13-news-timestamp" title="'+(stamp?'آخر جلب ناجح للعناوين بتوقيت عُمان':'لم تُجلب عناوين مباشرة بعد')+'">'+(stamp?'آخر جلب '+v13Escape(stamp):'بانتظار العناوين')+'</span></aside>';
}
const v13BaseHome=hubHome;
hubHome=function(){
 let html=v13BaseHome();
 const anchor='<section class="afaq-home-showcase"';
 if(!html.includes(anchor))return html;
 return html.replace(anchor,['general','sport','business','science'].map(v13Headlines).join('')+anchor);
};
/* Update only ticker rows; keep open panels, current scroll, and login forms intact. */
function v13RefreshHomeNews(){
 if(state.page!=='home')return false;
 const section=document.querySelector('#app .afaq-final-news-block');
 if(!section||!section.querySelector('.v13-news-rail'))return false;
 for(const type of ['general','sport','business','science']){
  const row=section.querySelector('.v13-news-rail--'+type);
  if(row){const t=document.createElement('template');t.innerHTML=v13Headlines(type);row.replaceWith(t.content);}
 }
 return true;
}
