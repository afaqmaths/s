/* V178 — continuous, user-unlocked audio session with robust end-of-track advancement. */
(function(){
'use strict';
const endpoint='https://xcwuwflggiwkehzquugz.supabase.co/functions/v1/afaq-header-audio-v175';
/* A single, user-unlocked audio session. The HTML media element remains a fallback. */
class AfaqSequenceAudio {
 constructor(native){
  this.native=native;this.events=new EventTarget();this.ctx=null;this.gain=null;
  this.cache=new Map();this.url='';this.mode='idle';this.seq=0;
  this.source=null;this.buffer=null;this.offset=0;this.startedAt=0;
  this.isPaused=true;this.isEnded=false;this.level=.65;this.lastError=null;this.clock=null;
  for(const name of ['play','playing','pause','ended','loadedmetadata','timeupdate','volumechange','error']){
   native.addEventListener(name,()=>{
    if(this.mode!=='native'||!this.url)return;
    if(name==='error')this.lastError=native.error;
    this.emit(name);
   });
  }
 }
 addEventListener(...a){this.events.addEventListener(...a)}
 emit(name){this.events.dispatchEvent(new Event(name))}
 get src(){return this.url}
 set src(value){
  this.pause();this.native.removeAttribute('src');this.native.load();
  this.mode='idle';this.url=String(value||'');this.buffer=null;this.offset=0;
  this.isPaused=true;this.isEnded=false;this.lastError=null;this.emit('timeupdate');
 }
 getAttribute(name){return name==='src'?(this.url||null):this.native.getAttribute(name)}
 removeAttribute(name){if(name==='src')this.src='';else this.native.removeAttribute(name)}
 load(){if(this.mode==='native')this.native.load()}
 get duration(){return this.mode==='native'?this.native.duration:(this.buffer?.duration??NaN)}
 get paused(){return this.mode==='native'?this.native.paused:this.isPaused}
 get ended(){return this.mode==='native'?this.native.ended:this.isEnded}
 get error(){return this.lastError}
 get currentTime(){
  if(this.mode==='native')return this.native.currentTime;
  return this.buffer?Math.min(this.buffer.duration,Math.max(0,this.offset+(this.source&&!this.isPaused?this.ctx.currentTime-this.startedAt:0))):0;
 }
 set currentTime(value){
  if(!Number.isFinite(this.duration))return;
  const next=Math.max(0,Math.min(this.duration,Number(value)||0));
  if(this.mode==='native'){this.native.currentTime=next;return}
  const wasPlaying=!this.isPaused;this.detach();this.offset=next;this.isEnded=false;
  if(wasPlaying&&next>=this.duration){this.finish();return}
  if(wasPlaying)this.startSource();
  this.emit('timeupdate');
 }
 get volume(){return this.level}
 set volume(value){
  this.level=Math.max(0,Math.min(1,Number(value)||0));
  this.native.volume=this.level;if(this.gain)this.gain.gain.value=this.level;
  this.emit('volumechange');
 }
 detach(){
  if(this.clock!==null){clearInterval(this.clock);this.clock=null}
  if(this.source){const s=this.source;this.source=null;s.onended=null;try{s.stop()}catch{}try{s.disconnect()}catch{}}
 }
 pause(){
  ++this.seq;
  if(this.mode==='native'){this.native.pause();this.isPaused=true;return}
  const wasPlaying=!this.isPaused;
  this.offset=this.currentTime;this.detach();this.isPaused=true;
  if(wasPlaying)this.emit('pause');
 }
 finish(){
  if(!this.url||this.isPaused)return;
  this.detach();this.offset=this.buffer?.duration||0;this.isPaused=true;this.isEnded=true;
  this.emit('timeupdate');this.emit('ended');
 }
 context(){
  if(this.ctx&&this.ctx.state!=='closed')return this.ctx;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return null;
  try{
   this.ctx=new AudioContextClass();this.gain=this.ctx.createGain();
   this.gain.gain.value=this.level;this.gain.connect(this.ctx.destination);return this.ctx;
  }catch{return null}
 }
 decode(url){
  if(this.cache.has(url)){const p=this.cache.get(url);this.cache.delete(url);this.cache.set(url,p);return p}
  const ctx=this.ctx;
  const p=(async()=>{
   const r=await fetch(url,{cache:'default',credentials:'omit'});
   if(!r.ok)throw Error('audio_download_failed');
   const bytes=await r.arrayBuffer();
   return await new Promise((resolve,reject)=>{
    try{const result=ctx.decodeAudioData(bytes,resolve,reject);if(result?.catch)result.catch(reject)}catch(e){reject(e)}
   });
  })();
  this.cache.set(url,p);p.catch(()=>{if(this.cache.get(url)===p)this.cache.delete(url)});
  while(this.cache.size>4)this.cache.delete(this.cache.keys().next().value);
  return p;
 }
 prefetch(url){
  if(this.ctx&&url&&this.mode!=='native')this.decode(url).catch(()=>{});
 }
 startSource(){
  if(!this.buffer||this.isPaused)return;
  if(this.offset>=this.buffer.duration){this.finish();return}
  const s=this.ctx.createBufferSource();s.buffer=this.buffer;s.connect(this.gain);
  this.source=s;this.startedAt=this.ctx.currentTime;
  s.onended=()=>{if(this.source===s&&!this.isPaused)this.finish()};
  try{s.start(0,this.offset)}catch(e){this.detach();this.isPaused=true;this.lastError=e;throw e}
  this.clock=setInterval(()=>{if(this.source===s){if(this.currentTime>=this.buffer.duration&&this.ctx.state==='running')this.finish();else this.emit('timeupdate')}},200);
  this.emit('playing');
 }
 playNative(ticket,url,offset=0){
  if(ticket!==this.seq||url!==this.url)return Promise.resolve();
  this.detach();this.mode='native';this.isPaused=false;
  if(this.native.getAttribute('src')!==url){this.native.src=url;this.native.preload='auto';
   if(offset>0){const seek=()=>{if(this.mode==='native'&&this.url===url)this.native.currentTime=Math.min(offset,this.native.duration||offset)};this.native.addEventListener('loadedmetadata',seek,{once:true})}
  }
  this.native.volume=this.level;
  return Promise.resolve(this.native.play()).catch(e=>{if(ticket===this.seq){this.isPaused=true;this.lastError=e;throw e}});
 }
 play(){
  if(!this.url)return Promise.reject(Error('no_audio'));
  if(this.mode==='native')return this.playNative(++this.seq,this.url,this.native.currentTime||0);
  if(!this.isPaused)return Promise.resolve();
  const url=this.url,ticket=++this.seq,offset=this.isEnded?0:this.offset;
  const ctx=this.context();
  // Called synchronously inside the first click; subsequent tracks reuse this context.
  if(!ctx)return this.playNative(ticket,url,offset);
  this.mode='web';this.isPaused=false;this.isEnded=false;this.offset=offset;this.lastError=null;this.emit('play');
  let activated;try{activated=ctx.state==='running'?Promise.resolve():ctx.resume()}catch(e){activated=Promise.reject(e)}
  const decoded=this.buffer?Promise.resolve(this.buffer):this.decode(url);
  return Promise.all([activated,decoded]).then(([,buffer])=>{
   if(ticket!==this.seq||url!==this.url||this.isPaused)return;
   this.buffer=buffer;this.offset=Math.min(offset,buffer.duration);this.emit('loadedmetadata');this.startSource();
  }).catch(e=>{
   if(ticket!==this.seq||url!==this.url)return;
   this.lastError=e;this.isPaused=false;return this.playNative(ticket,url,offset);
  });
 }
 resumeContext(){
  if(this.mode==='web'&&!this.isPaused&&['suspended','interrupted'].includes(this.ctx?.state))this.ctx.resume().catch(()=>{});
 }
}

const cats={classical:'كلاسيكية عالمية',calm:'موسيقى هادئة',patriotic:'وطنية',military:'عسكرية ومراسم',educational:'تحفيز وتعليم',religious:'أناشيد وصوتيات دينية',other:'متنوعة'};
const durations=[[1,'ساعة واحدة'],[24,'يوم واحد'],[48,'يومان'],[168,'أسبوع']];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canManage=()=>typeof auth!=='undefined'&&!!auth.token&&auth.user?.role==='supervisor';
function savedContinuous(){try{return localStorage.getItem('afaq-header-audio-continuous-v178')!=='off'}catch{return true}}
const t={continuous:savedContinuous(),failed:new Set(),failedGeneration:-1,completedGeneration:-1,list:[],config:{rotation_hours:1,anchor_at:Date.UTC(2026,0,1)},offset:0,loaded:false,loading:false,cursor:null,generation:0,notice:'',admin:null,busy:false};
let header,logo,settingsButton,panel,player,settingsDialog,playlistKey='';
const $=id=>document.getElementById(id);
function currentDefault(list=t.list,cfg=t.config,now=Date.now()+t.offset){
 if(!list.length)return -1;
 const pinned=list.findIndex(x=>x.id===cfg.pinned_id),until=Number(cfg.pin_until);
 if(pinned!==-1&&until>now)return pinned;
 const anchor=until>0&&until<=now?until:Number(cfg.anchor_at)||Date.UTC(2026,0,1);
 const ms=Math.max(1,Number(cfg.rotation_hours)||1)*3600000;
 return Math.floor(Math.max(0,now-anchor)/ms)%list.length;
}
async function api(action,payload,admin=false){
 const headers={};if(admin){if(!canManage())throw Error('هذه الوظيفة للمشرف الرئيسي فقط.');headers.Authorization='Bearer '+auth.token}
 const form=payload instanceof FormData;
 if(admin&&!form)headers['Content-Type']='application/json';
 const res=await fetch(endpoint+'?action='+encodeURIComponent(action),{method:admin?'POST':'GET',headers,cache:'no-store',...(admin?{body:form?payload:JSON.stringify(payload||{})}:{})});
 let result={};try{result=await res.json()}catch{}
 if(!res.ok||!result.ok){const messages={supervisor_only:'هذه الوظيفة للمشرف الرئيسي فقط.',invalid_file_size:'اختر ملفًا صوتيًا بين ٥٠٠ بايت و٨ ميجابايت.',file_too_large:'الملف يتجاوز ٨ ميجابايت.',permission_required:'أكّد حق النشر واكتب تفاصيل التصريح.',invalid_audio_format:'صيغة الصوت غير صالحة أو غير مدعومة.',select_at_least_one:'اختر مقطعًا واحدًا على الأقل.',pin_not_in_playlist:'المقطع المثبّت يجب أن يكون ضمن قائمة التشغيل.',invalid_selection:'تغيّرت قائمة المنشورات؛ أعد فتح الإعدادات.',invalid_details:'تحقق من العنوان والتصنيف والترتيب.'};throw Error(messages[result.error]||'تعذر الاتصال بمكتبة الشعار الصوتية.')}
 return result;
}
function safeVolume(){try{const raw=localStorage.getItem('afaq-header-audio-volume');if(raw!==null){const x=Number(raw);if(Number.isFinite(x))return Math.max(0,Math.min(1,x))}}catch{}return .65}
let volume=safeVolume();
function syncAccess(){if(!settingsButton)return;const yes=canManage();settingsButton.hidden=!yes;if(!yes&&settingsDialog?.open)settingsDialog.close();const manage=$('aa175-settings-open');if(manage)manage.hidden=!yes}
function durationText(n){if(!Number.isFinite(n)||n<0)return '—';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function activeTrack(){return t.list.find(x=>x.id===t.cursor)}
function syncUI(){
 if(!logo)return;
 const track=activeTrack(),scheduled=t.list[currentDefault()];
 const playing=!!player.getAttribute('src')&&!player.paused&&!player.ended;
 const quick=$('aa177-sequence'),mode=$('aa177-continuous'),choice=$('aa177-choose');
 if(quick){quick.textContent=playing&&t.continuous?'⏸ إيقاف مؤقت':'▶ تشغيل متتابع';quick.setAttribute('aria-pressed',String(playing&&t.continuous));quick.disabled=t.loading&&!t.list.length;}
 if(mode)mode.checked=t.continuous;
 if(choice){const key=JSON.stringify(t.list.map(x=>[x.id,x.title]));if(key!==playlistKey){playlistKey=key;choice.innerHTML=t.list.map((x,i)=>'<option value="'+esc(x.id)+'">'+(i+1)+' — '+esc(x.title)+'</option>').join('');}choice.disabled=!t.list.length;choice.value=track?.id||scheduled?.id||'';}
 const hint=$('aa177-hint');if(hint)hint.textContent=t.continuous?'ينتقل تلقائيًا للمقطع التالي بعد انتهاء الحالي.':'اضغط الشعار أو اختر المقطع التالي.';
 logo.classList.toggle('aa175-playing',playing);logo.setAttribute('aria-label',t.cursor?'شعار آفاق — تشغيل المقطع التالي':'شعار آفاق — تشغيل المقطع الصوتي');
 logo.title=t.cursor?'اضغط لتشغيل المقطع التالي':'اضغط للاستماع إلى المقطع المختار';
 $('aa175-title').textContent=track?.title||scheduled?.title||'مكتبة الشعار الصوتية';
 $('aa175-category').textContent=(track||scheduled)?(cats[(track||scheduled).category]||'متنوعة'):'';
 $('aa175-status').textContent=t.notice||(t.loading&&!t.loaded?'جاري تحميل قائمة المقاطع…':!t.list.length?(t.loaded?'لا توجد مقاطع منشورة حاليًا.':'تعذر تحميل القائمة. اضغط لإعادة المحاولة.'):(playing?(t.continuous?'يعمل الآن — تشغيل متتابع':'يعمل الآن'):t.cursor?'متوقف مؤقتًا أو انتهى المقطع':'اضغط الشعار للاستماع'));
 $('aa175-toggle').textContent=playing?'⏸ إيقاف مؤقت':'▶ تشغيل';$('aa175-toggle').setAttribute('aria-label',playing?'إيقاف مؤقت':'تشغيل');
 $('aa175-stop').disabled=!t.cursor;$('aa175-prev').disabled=!t.list.length;$('aa175-next').disabled=!t.list.length;$('aa175-toggle').disabled=!t.list.length;
 $('aa175-count').textContent=t.list.length?((track?t.list.findIndex(x=>x.id===track.id):currentDefault())+1)+' / '+t.list.length:'';
 $('aa175-volume').value=String(Math.round(volume*100));$('aa175-volume-number').textContent=Math.round(volume*100)+'٪';
 const progress=$('aa175-progress');if(progress&&!progress.matches(':active')){progress.max=Number.isFinite(player.duration)?String(player.duration):'1';progress.value=Number.isFinite(player.duration)?String(player.currentTime||0):'0';progress.disabled=!Number.isFinite(player.duration)||!t.cursor}
 $('aa175-time').textContent=t.cursor?durationText(player.currentTime)+' / '+durationText(player.duration):'';
 syncAccess();
}
async function refresh(force=false){
 if(t.loading||(!force&&document.hidden))return;
 t.loading=true;if(!t.loaded)syncUI();
 try{
  const r=await api('list');
  t.offset=Number(r.server_now)-Date.now()||0;t.config=r.settings||t.config;
  // Only the independent API supplies these sources. No other library is accessed.
  t.list=(r.playlist||[]).filter(x=>{try{return typeof x.id==='string'&&new URL(x.src).protocol==='https:'}catch{return false}});
  t.loaded=true;
  if(t.cursor&&!activeTrack()){stop();t.notice='تم تحديث قائمة المقاطع.'}
  else if(!t.cursor)t.notice='';
 }catch(e){if(!t.loaded)t.notice=e.message}
 finally{t.loading=false;syncUI()}
}
function openPanel(){panel.hidden=false;logo.setAttribute('aria-expanded','true');syncUI()}
function closePanel(){panel.hidden=true;logo.setAttribute('aria-expanded','false')}
function stop(){
 t.generation++;t.failed.clear();player.pause();t.cursor=null;player.removeAttribute('src');player.load();t.notice='تم إيقاف الصوت.';syncUI();
}
function setContinuous(yes){
 t.continuous=!!yes;try{localStorage.setItem('afaq-header-audio-continuous-v178',yes?'on':'off')}catch{}
 syncUI();
}
function nextIndex(index,count){return count?((index+1)%count+count)%count:-1}
function advance(){
 const i=t.list.findIndex(x=>x.id===t.cursor);if(i<0||!t.continuous)return;
 playIndex(nextIndex(i,t.list.length),{reveal:false,automatic:true});
}
function onEnd(){
 // The ended event is authoritative. The same generation may also be observed by the watchdog.
 if(!t.cursor||t.completedGeneration===t.generation)return;
 t.completedGeneration=t.generation;
 if(t.continuous){advance();return}
 t.notice='انتهى المقطع. يمكنك تشغيل المقطع التالي.';syncUI();
}
function handleFailure(generation,error){
 if(generation!==t.generation||!t.cursor||t.failedGeneration===generation)return;
 t.failedGeneration=generation;
 if(error?.name==='NotAllowedError'){t.notice='اضغط تشغيل للسماح باستئناف الصوت في المتصفح.';openPanel();return}
 t.failed.add(t.cursor);
 if(t.continuous&&t.failed.size<t.list.length){
  t.notice='تعذر تشغيل هذا المقطع ؛ الانتقال إلى المقطع التالي…';syncUI();
  setTimeout(()=>{if(generation===t.generation&&t.cursor&&t.continuous)advance()},300);
 }else{t.notice='تعذر تشغيل المقطع أو القائمة. حاول التشغيل مجددًا أو اختر مقطعًا آخر.';syncUI()}
}
function playIndex(index,{reveal=true,automatic=false}={}){
 if(index<0||!t.list.length)return;
 if(!automatic)t.failed.clear();
 const track=t.list[(index+t.list.length)%t.list.length],generation=++t.generation;
 t.failedGeneration=-1;t.completedGeneration=-1;
 player.pause();t.cursor=track.id;t.notice='جاري تشغيل المقطع…';player.src=track.src;player.volume=volume;
 if(reveal)openPanel();else syncUI();
 const result=player.play();if(t.continuous&&t.list.length>1)player.prefetch?.(t.list[nextIndex(index,t.list.length)].src);if(result?.catch)result.then(()=>{if(generation===t.generation){t.notice='';t.failed.clear();syncUI()}}).catch(e=>handleFailure(generation,e));
}
function step(direction=1){
 openPanel();
 if(!t.list.length){t.notice='يُحمّل المشغل قائمة المقاطع؛ اضغط تشغيل بعد ظهورها.';syncUI();void refresh(true);return}
 const prev=t.list.findIndex(x=>x.id===t.cursor);
 playIndex(prev<0?currentDefault():((prev+direction+t.list.length)%t.list.length));
}
function toggle(){
 if(!t.cursor){step(1);return}
 if(!player.paused&&!player.ended){player.pause();t.notice='متوقف مؤقتًا.';syncUI();return}
 if(player.ended||!player.getAttribute('src')){playIndex(t.list.findIndex(x=>x.id===t.cursor));return}
 t.failed.clear();t.failedGeneration=-1;t.notice='';player.play().catch(e=>handleFailure(t.generation,e))
}
function sequenceQuick(){
 if(!t.list.length){openPanel();void refresh(true);return}
 const playing=!!player.getAttribute('src')&&!player.paused&&!player.ended;
 if(playing&&t.continuous){toggle();return}
 setContinuous(true);
 if(playing){openPanel();return}
 if(t.cursor&&player.ended){advance();return}
 toggle();
}
function setVolume(value){
 volume=Math.max(0,Math.min(1,Number(value)||0));player.volume=volume;
 try{localStorage.setItem('afaq-header-audio-volume',String(volume))}catch{}
 syncUI()
}
function optionHtml(values,selected){return values.map(([v,l])=>'<option value="'+esc(v)+'"'+(String(v)===String(selected)?' selected':'')+'>'+esc(l)+'</option>').join('')}
function settingsContent(){
 const data=t.admin;if(!data)return '<p class="aa175-admin-note">جاري تحميل المكتبة المستقلة…</p>';
 const cfg=data.settings||{},items=data.items||[],available=items.filter(x=>x.published),now=Date.now()+t.offset,activePin=cfg.pin_until>now?cfg.pinned_id:null;
 const holds=activePin&&available.some(x=>x.id===activePin)?'المقطع المثبّت حتى '+new Intl.DateTimeFormat('ar-OM',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Muscat'}).format(new Date(cfg.pin_until)):'التدوير التلقائي مفعّل.';
 const checkbox=(item)=>'<label class="aa175-choice"><input type="checkbox" name="selected_ids" value="'+esc(item.id)+'" '+(cfg.use_all!==false||cfg.selected_ids?.includes(item.id)?'checked':'')+'><span>'+esc(item.title)+'</span><small>'+esc(cats[item.category]||'متنوعة')+'</small></label>';
 const rows=items.map(item=>'<form class="aa175-track" data-aa175-edit="'+esc(item.id)+'"><label>اسم المقطع<input name="title" required maxlength="160" value="'+esc(item.title)+'"></label><label>التصنيف<select name="category">'+optionHtml(Object.entries(cats),item.category)+'</select></label><label>الترتيب<input name="sort_order" type="number" min="0" max="100000" required value="'+esc(item.sort_order)+'"></label><label class="aa175-published"><input type="checkbox" name="published" '+(item.published?'checked':'')+'> منشور</label><button type="submit">حفظ</button><button type="button" class="aa175-danger" data-aa175-delete="'+esc(item.id)+'">حذف</button><small class="aa175-rights">'+esc(item.rights_note)+'</small></form>').join('');
 return '<section class="aa175-admin-section"><h3>جدولة المقطع للجميع</h3><p>'+esc(holds)+'</p><form id="aa175-schedule"><div class="aa175-fields"><label>تغيير المقطع تلقائيًا كل<select name="rotation_hours">'+optionHtml(durations,cfg.rotation_hours||1)+'</select></label><label>تثبيت مقطع محدد (اختياري)<select name="pinned_id">'+optionHtml([['','تدوير تلقائي'],...available.map(x=>[x.id,x.title])],activePin||'')+'</select></label><label>مدة التثبيت<select name="pin_hours">'+optionHtml(durations,1)+'</select></label></div><label class="aa175-check"><input type="checkbox" name="use_all" '+(cfg.use_all!==false?'checked':'')+'> تضمين كل المقاطع المنشورة تلقائيًا في قائمة التشغيل</label><fieldset id="aa175-choices" '+(cfg.use_all!==false?'disabled':'')+'><legend>أو اختر المقاطع التي تظهر عند الضغط على الشعار</legend><div class="aa175-choices">'+(available.map(checkbox).join('')||'<p>ارفع مقطعًا وانشره أولًا.</p>')+'</div></fieldset><button type="submit" class="aa175-primary">حفظ الجدولة للجميع</button></form></section>'+
 '<section class="aa175-admin-section"><h3>إضافة ملف صوتي إلى مكتبة الشعار</h3><p>هذه مكتبة مستقلة تمامًا عن مكتبة الوسائط. ارفع ملفًا واحدًا أو عدة ملفات MP3 أو M4A أو WAV أو OGG معًا ، حتى ٨ ميجابايت لكل ملف. عند اختيار عدة ملفات تُستخدم أسماؤها تلقائيًا.</p><form id="aa175-upload"><div class="aa175-fields"><label>عنوان المقطع (اختياري)<input name="title" maxlength="160" placeholder="اسم الملف عند تركه فارغًا"></label><label>التصنيف<select name="category">'+optionHtml(Object.entries(cats),'calm')+'</select></label><label>الملف الصوتي<input name="file" type="file" accept=".mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/wav,audio/ogg" required multiple></label></div><label>حقوق الاستخدام / التصريح<input name="rights_note" required minlength="20" maxlength="350" placeholder="مصدر الملف وحق نشره"></label><label class="aa175-check"><input name="rights_confirmed" type="checkbox" required> أملك الملف أو لدي تصريح بنشره للزوار.</label><label class="aa175-check"><input name="published" type="checkbox" checked> نشر المقطع فورًا</label><button type="submit" class="aa175-primary">رفع الملفات الصوتية</button></form></section>'+
 '<section class="aa175-admin-section"><h3>المقاطع المحفوظة ('+items.length+')</h3><div class="aa175-library-list">'+(rows||'<p>لا توجد ملفات بعد.</p>')+'</div></section>';
}
function renderSettings(message=''){
 const content=$('aa175-admin-body');if(!content)return;content.innerHTML=settingsContent();$('aa175-admin-message').textContent=message;settingsDialog.classList.toggle('aa175-busy',t.busy);
}
async function openSettings(){
 if(!canManage())return;
 if(!settingsDialog.open)settingsDialog.showModal();
 t.admin=null;renderSettings();
 try{t.admin=await api('admin',{},true);if(settingsDialog.open&&canManage())renderSettings()}
 catch(e){if(settingsDialog.open){$('aa175-admin-message').textContent=e.message;$('aa175-admin-body').innerHTML='<p>لم تُحمّل المكتبة. أغلق الإعدادات ثم حاول مجددًا.</p>'}}
}
async function adminAction(action,payload,message){
 if(t.busy||!canManage())return;
 t.busy=true;settingsDialog.classList.add('aa175-busy');$('aa175-admin-message').textContent='جاري التنفيذ…';
 try{t.admin=await api(action,payload,true);renderSettings(message+(t.admin.warning?' — تعذر تنظيف الملف القديم؛ أزيل من القائمة.':''));void refresh(true)}
 catch(e){$('aa175-admin-message').textContent=e.message}
 finally{t.busy=false;settingsDialog.classList.remove('aa175-busy')}
}
async function uploadBatch(form){
 if(t.busy||!canManage())return;const f=new FormData(form),files=f.getAll('file').filter(x=>x instanceof File&&x.size);
 if(!files.length)return;
 t.busy=true;settingsDialog.classList.add('aa175-busy');
 let ok=0,errors=[];
 try{
  for(let i=0;i<files.length;i++){
   const file=files[i],data=new FormData();
   let title=files.length===1?String(f.get('title')||'').trim():'';
   title=(title||file.name.replace(/\.[^.]+$/,'')).trim().slice(0,160);
   if(title.length<2)title='مقطع '+(i+1);
   for(const k of ['category','rights_note','rights_confirmed','published'])if(f.has(k))data.set(k,f.get(k));
   data.set('title',title);data.set('file',file);
   $('aa175-admin-message').textContent='رفع الملف '+(i+1)+' من '+files.length+'…';
   try{t.admin=await api('upload',data,true);ok++}catch(e){errors.push(title+': '+e.message)}
   if(!canManage())break;
  }
  renderSettings('تم رفع '+ok+' من '+files.length+' ملفًا.'+(errors.length?' لم تُرفع: '+errors.join(' ؛ '):''));void refresh(true);
 }finally{t.busy=false;settingsDialog.classList.remove('aa175-busy')}
}
function init(){
 header=document.querySelector('body > header.topbar');if(!header||$('aa175-center'))return;
 header.classList.add('aa175-header');
 const el=document.createElement('div');el.id='aa175-center';el.className='aa175-center';
 el.innerHTML='<button id="aa175-logo" type="button" class="aa175-logo" aria-label="شعار آفاق — تشغيل المقطع الصوتي" aria-expanded="false" aria-controls="aa175-player"><span class="aa175-orbit" aria-hidden="true"></span><span class="aa175-glow" aria-hidden="true"></span><img src="assets/afaq-math-mark.svg?v=153" width="70" height="70" alt=""><span class="aa175-music" aria-hidden="true">♫</span></button><button id="aa177-sequence" class="aa177-sequence" type="button" aria-pressed="false" title="استمع إلى جميع المقاطع بالتتابع">▶ تشغيل متتابع</button><button id="aa175-manage-top" class="aa175-manage-top" type="button" aria-label="إدارة مكتبة الشعار الصوتية" title="إدارة مكتبة الشعار الصوتية" hidden>⚙</button>'+
 '<section id="aa175-player" class="aa175-player" dir="rtl" hidden aria-label="مشغل مكتبة الشعار الصوتية"><header><div><div id="aa175-category" class="aa175-category"></div><strong id="aa175-title">مكتبة الشعار الصوتية</strong></div><button id="aa175-close" type="button" title="إخفاء المشغل دون إيقاف الصوت" aria-label="إخفاء المشغل">×</button></header><div id="aa175-status" role="status" class="aa175-status"></div><div class="aa175-play-controls"><button id="aa175-prev" type="button" aria-label="المقطع السابق">⏮</button><button id="aa175-toggle" type="button">▶ تشغيل</button><button id="aa175-stop" type="button" aria-label="إيقاف الصوت">■ إيقاف</button><button id="aa175-next" type="button" aria-label="المقطع التالي">⏭</button></div><div class="aa177-options"><label class="aa177-mode"><input id="aa177-continuous" type="checkbox" checked> تشغيل متتابع تلقائيًا</label><label class="aa177-choose-label" for="aa177-choose">اختر مقطعًا</label><select id="aa177-choose" aria-label="قائمة المقاطع الصوتية"></select></div><div class="aa175-progress-line"><input id="aa175-progress" type="range" min="0" max="1" step="0.1" value="0" aria-label="التقدم داخل المقطع" disabled><span id="aa175-time"></span></div><div class="aa175-volume-line"><label for="aa175-volume">مستوى الصوت</label><button id="aa175-volume-down" type="button" aria-label="خفض الصوت">−</button><input id="aa175-volume" type="range" min="0" max="100" value="65" aria-label="مستوى الصوت"><button id="aa175-volume-up" type="button" aria-label="رفع الصوت">+</button><span id="aa175-volume-number">65٪</span></div><div class="aa175-footer"><span id="aa175-count"></span><small id="aa177-hint">ينتقل تلقائيًا للمقطع التالي بعد انتهاء الحالي.</small><button id="aa175-settings-open" type="button" hidden>⚙ إدارة الصوتيات</button></div></section>';
 const actions=header.querySelector('.header-actions');if(actions)header.insertBefore(el,actions);else header.append(el);
 logo=$('aa175-logo');panel=$('aa175-player');settingsButton=$('aa175-manage-top');
 const native=document.createElement('audio');native.id='aa175-audio';native.preload='auto';native.volume=volume;native.hidden=true;document.body.append(native);player=new AfaqSequenceAudio(native);player.volume=volume;
 settingsDialog=document.createElement('dialog');settingsDialog.id='aa175-admin';settingsDialog.dir='rtl';settingsDialog.setAttribute('aria-labelledby','aa175-admin-title');
 settingsDialog.innerHTML='<header class="aa175-admin-header"><div><h2 id="aa175-admin-title">إدارة مكتبة الشعار الصوتية المستقلة</h2><p>إعداد المقاطع وترتيبها وتوقيت ظهورها في أعلى الأكاديمية</p></div><button type="button" id="aa175-admin-close" aria-label="إغلاق">×</button></header><p id="aa175-admin-message" role="status"></p><div id="aa175-admin-body"></div>';document.body.append(settingsDialog);
 $('aa177-sequence').addEventListener('click',sequenceQuick);
 $('aa177-continuous').addEventListener('change',e=>setContinuous(e.target.checked));
 $('aa177-choose').addEventListener('change',e=>{const i=t.list.findIndex(x=>x.id===e.target.value);if(i>=0)playIndex(i)});
 logo.addEventListener('click',()=>step(1));$('aa175-prev').addEventListener('click',()=>step(-1));$('aa175-next').addEventListener('click',()=>step(1));$('aa175-toggle').addEventListener('click',toggle);$('aa175-stop').addEventListener('click',stop);$('aa175-close').addEventListener('click',closePanel);
 $('aa175-volume').addEventListener('input',e=>setVolume(Number(e.target.value)/100));$('aa175-volume-down').addEventListener('click',()=>setVolume(volume-.1));$('aa175-volume-up').addEventListener('click',()=>setVolume(volume+.1));$('aa175-progress').addEventListener('input',e=>{if(Number.isFinite(player.duration))player.currentTime=Number(e.target.value)});
 for(const name of ['play','playing','pause','loadedmetadata','timeupdate','volumechange'])player.addEventListener(name,syncUI);
 player.addEventListener('ended',onEnd);
 // Some browsers delay the ended event while the tab is busy. Never wait for another click.
 setInterval(()=>{if(t.cursor&&player.ended)onEnd()},500);
 player.addEventListener('error',()=>{if(t.cursor)handleFailure(t.generation,player.error)});
 settingsButton.addEventListener('click',openSettings);$('aa175-settings-open').addEventListener('click',openSettings);$('aa175-admin-close').addEventListener('click',()=>settingsDialog.close());
 settingsDialog.addEventListener('change',ev=>{if(ev.target.matches('#aa175-schedule [name="use_all"]'))$('aa175-choices').disabled=ev.target.checked});
 settingsDialog.addEventListener('submit',ev=>{
  const form=ev.target;if(!canManage())return;ev.preventDefault();const f=new FormData(form);
  if(form.id==='aa175-schedule'){void adminAction('save',{rotation_hours:Number(f.get('rotation_hours')),pin_hours:Number(f.get('pin_hours')),use_all:f.has('use_all'),selected_ids:f.getAll('selected_ids'),pinned_id:f.get('pinned_id')||null},'حُفظت الجدولة الجديدة لجميع الزوار.');return}
  if(form.id==='aa175-upload'){void uploadBatch(form);return}
  if(form.dataset.aa175Edit)void adminAction('update',{id:form.dataset.aa175Edit,title:f.get('title'),category:f.get('category'),sort_order:Number(f.get('sort_order')),published:f.has('published')},'تم حفظ المقطع.')
 });
 settingsDialog.addEventListener('click',ev=>{const x=ev.target.closest('[data-aa175-delete]');if(x&&canManage()&&confirm('هل تريد حذف هذا المقطع من مكتبة الشعار المستقلة؟'))void adminAction('delete',{id:x.dataset.aa175Delete},'تم حذف المقطع من المكتبة.')});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!panel.hidden&&!settingsDialog.open)closePanel()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){player.resumeContext?.();if(t.cursor&&player.ended)onEnd();void refresh(true)}});
 window.addEventListener('focus',()=>{void refresh(true)});
 setInterval(()=>{syncUI();if(!document.hidden)void refresh()},60000);
 syncUI();void refresh(true);
}
if(typeof render==='function'){const previous=render;render=function(...args){const x=previous.apply(this,args);syncAccess();return x}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.afaqHeaderAudioV178Test={currentDefault,nextIndex};
})();
