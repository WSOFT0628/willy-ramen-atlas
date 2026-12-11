/* 拉麵手帖 1.5 — 複選篩選、地圖範圍清單、分享連結、地圖小卡、拉麵日記、拉麵護照、今天吃哪家、深色模式、PWA */

/* ── 複選篩選 ─────────────────────────────────────── */
const ratingFilters=[['r3','3 星以上',3],['r4','4 星以上',4],['r5','5 星',5]];
let activeFilters=new Set(),boundsOnly=false,mapItems=[],markerKey='',lastPick='';
try{activeFilters=new Set(JSON.parse(localStorage.getItem('ramen-filters')||'[]'));boundsOnly=localStorage.getItem('ramen-bounds-only')==='1'}catch{}
function saveFilters(){try{localStorage.setItem('ramen-filters',JSON.stringify([...activeFilters]));localStorage.setItem('ramen-bounds-only',boundsOnly?'1':'')}catch{}}
function matchFilters(s){
  for(const g of filterGroups){const on=g.items.filter(i=>activeFilters.has(i[0]));if(on.length&&!on.some(i=>filterRecord(s,i[0])))return false}
  const r=ratingFilters.filter(r=>activeFilters.has(r[0]));if(r.length&&!(Number(s.rating)>=Math.min(...r.map(x=>x[2]))))return false;
  if(activeFilters.has('fav')&&!s.favorite)return false;
  return true}
function activeCount(){return activeFilters.size}
function toggleFilter(v){activeFilters.has(v)?activeFilters.delete(v):activeFilters.add(v);saveFilters();locationPoint=null;render();renderFilterPanel()}
function clearAllFilters(){activeFilters.clear();saveFilters();renderFilterPanel()}
function filterCount(v){return v==='fav'?stores.filter(s=>s.favorite).length:v[0]==='r'&&v.length===2?stores.filter(s=>Number(s.rating)>=Number(v[1])).length:stores.filter(s=>filterRecord(s,v)).length}
function renderFilterPanel(){
  const el=document.getElementById('filterGroups');if(!el)return;
  const groups=[...filterGroups.map(g=>({title:g.title,items:g.items.map(([v,t,c])=>[v,t,c])})),{title:'評分',items:ratingFilters.map(([v,t])=>[v,t,'#d69e2e'])},{title:'其他',items:[['fav','只看收藏','#d6336c']]}];
  el.innerHTML=groups.map(g=>'<fieldset><legend>'+g.title+'</legend><div class="fchips">'+g.items.map(([v,t,c])=>'<button type="button" class="fchip'+(activeFilters.has(v)?' on':'')+'" aria-pressed="'+activeFilters.has(v)+'" style="--c:'+c+'" onclick="toggleFilter(\''+v+'\')"><i></i>'+t+'<span>'+filterCount(v)+'</span></button>').join('')+'</div></fieldset>').join('');
  const n=activeCount(),b=document.getElementById('filterCount');if(b){b.textContent=n||'';b.hidden=!n}
  const sum=document.getElementById('filterApply');if(sum)sum.textContent='顯示 '+visible.length+' 間'}
function openFilters(){const p=document.getElementById('filterPanel');renderFilterPanel();p.hidden=!p.hidden;document.getElementById('filterButton').setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden)p.querySelector('.fchip')?.focus()}
function closeFilters(){const p=document.getElementById('filterPanel');if(p){p.hidden=true;document.getElementById('filterButton')?.setAttribute('aria-expanded','false')}}

/* ── 清單跟著地圖範圍 ─────────────────────────────── */
function inView(s){try{return map.getBounds().pad(-0.02).contains([s.lat,s.lng])}catch{return true}}
function toggleBounds(){boundsOnly=!boundsOnly;saveFilters();render();toast(boundsOnly?'清單只列出地圖畫面內的店，移動地圖會跟著更新':'清單列出所有符合條件的店')}
let boundsTimer=0;function onMapMove(){if(!boundsOnly)return;clearTimeout(boundsTimer);boundsTimer=setTimeout(render,160)}

/* ── 地圖標記：只在內容改變時重建，小卡、滑過亮起 ────────── */
function renderMarkers(){
  if(!layer)return;
  const key=preferences.showLogos+'|'+mapItems.map(s=>s.id+(s.updatedAt||'')+(s.visited?1:0)).join(',');
  if(key===markerKey)return;markerKey=key;
  layer.clearLayers();markers=[];const ms=[];
  for(const s of mapItems){const logo=preferences.showLogos&&resolveLogo(s);const m=L.marker([s.lat,s.lng],{icon:L.divIcon({className:'',html:markerHtml(s),iconSize:logo?[34,34]:[18,18]}),title:s.name,riseOnHover:true,zIndexOffset:s.id===selected?1000:0}).on('click',()=>openMini(s.id));m.storeId=s.id;ms.push(m);markers.push(m)}
  layer.addLayers?layer.addLayers(ms):ms.forEach(m=>m.addTo(layer))}
function miniHtml(s){
  const logo=logoMarkup(s),d=locationPoint?distance(s).toFixed(1)+' 公里':'';
  return '<div class="mini">'+(logo?'<div class="minilogo">'+logo+'</div>':'')+'<div class="minibody"><span class="badge" style="--tag:'+storeColor(s)+'">'+esc(storeLabel(s))+'</span><b>'+esc(s.name)+'</b><small>'+[s.rating?'★ '+esc(s.rating):'',s.visited?'吃過':'',d].filter(Boolean).join('　')+'</small><div class="miniact"><button class="primary" onclick="show(\''+esc(s.id)+'\')">詳情</button><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination='+s.lat+','+s.lng+'">導航</a></div></div></div>'}
function openMini(id){const s=stores.find(s=>s.id===id);if(!s||!map)return;L.popup({closeButton:false,className:'minipop',offset:[0,-14],autoPanPadding:[24,24],maxWidth:300}).setLatLng([s.lat,s.lng]).setContent(miniHtml(s)).openOn(map)}
function hoverStore(id,on){const m=markers.find(m=>m.storeId===id);if(!m||!layer)return;const p=layer.getVisibleParent?layer.getVisibleParent(m):m;const el=p&&(p._icon||p.getElement?.());el?.classList.toggle('hl',on)}

/* ── 分享連結與網址路由 ───────────────────────────── */
function storeLink(s){return location.origin+location.pathname+'#store='+encodeURIComponent(s.id)+'&ll='+s.lat.toFixed(5)+','+s.lng.toFixed(5)+'&n='+encodeURIComponent(s.name)}
async function shareStore(id){const s=stores.find(s=>s.id===id);if(!s)return;const url=storeLink(s);try{if(navigator.share&&isMobile()){await navigator.share({title:s.name,text:'拉麵手帖：'+s.name,url});return}await navigator.clipboard.writeText(url);toast('連結已複製，貼給朋友就能直接打開這間店')}catch(e){if(e.name!=='AbortError')prompt('複製這個連結分享：',url)}}
function setStoreHash(id){try{history.replaceState(null,'',id?'#store='+encodeURIComponent(id):location.pathname+location.search)}catch{}}
function parseHash(){const h=location.hash.replace(/^#/,'');if(!h.startsWith('store='))return null;const p=new URLSearchParams(h);const ll=(p.get('ll')||'').split(',').map(Number);return{id:p.get('store'),name:p.get('n')||'',lat:ll[0],lng:ll[1]}}
function routeHash(){
  if(location.hash==='#settings')return showSettings();
  if(location.hash==='#passport')return showPassport();
  const link=parseHash();if(!link){if(currentPage!=='map')showMapPage();return}
  showMapPage();const s=stores.find(s=>s.id===link.id);
  if(s){show(s.id);return}
  if(map&&Number.isFinite(link.lat)&&Number.isFinite(link.lng)){map.setView([link.lat,link.lng],16);L.popup({closeButton:true,className:'minipop',maxWidth:280}).setLatLng([link.lat,link.lng]).setContent('<div class="mini"><div class="minibody"><span class="badge">朋友分享的店</span><b>'+esc(link.name||'未命名店家')+'</b><small>這間店還不在你的店單裡。</small><div class="miniact"><button class="primary" onclick="addSharedStore()">加入我的店單</button></div></div></div>').openOn(map);window.__sharedLink=link}}
function addSharedStore(){const l=window.__sharedLink;if(!l)return;map?.closePopup();edit(null,{lat:l.lat,lng:l.lng});form.elements.name.value=l.name;previewLogo?.()}

/* ── 圖片壓縮（照片上傳、日記照片） ─────────────────── */
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const DATA_IMG=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
async function compressImage(file,max=1000,q=.78){
  if(!file||!/^image\//.test(file.type))throw Error('請選擇圖片檔');
  if(file.size>25e6)throw Error('照片太大，請選 25 MB 以下的檔案');
  const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  let url=c.toDataURL('image/webp',q);if(!url.startsWith('data:image/webp'))url=c.toDataURL('image/jpeg',q);return url}
let pendingUploads=[];
function renderUploads(){const el=document.getElementById('uploadList');if(!el)return;el.innerHTML=pendingUploads.map((u,i)=>'<figure><img src="'+u+'" alt="已上傳照片 '+(i+1)+'"><button type="button" aria-label="移除這張照片" onclick="pendingUploads.splice('+i+',1);renderUploads()">✕</button></figure>').join('')}
async function addUploads(files){try{for(const f of [...files].slice(0,8-pendingUploads.length))pendingUploads.push(await compressImage(f));renderUploads();if(files.length&&pendingUploads.length>=8)toast('每間店最多 8 張上傳照片')}catch(e){toast(e.message)}finally{const i=document.getElementById('photoUpload');if(i)i.value=''}}
function storePhotos(s){return[...(s.photos||[]).filter(safe),...(s.uploads||[]).filter(u=>DATA_IMG.test(u))]}

/* ── 拉麵日記 ─────────────────────────────────────── */
function visitsOf(s){const v=Array.isArray(s.visits)?s.visits.filter(v=>v&&v.date):[];if(!v.length&&s.visitDate)return[{id:'legacy',date:s.visitDate,order:'',rating:'',notes:'',legacy:true}];return v.slice().sort((a,b)=>b.date.localeCompare(a.date))}
function stars(n){n=Number(n)||0;return n?'<span class="stars" aria-label="'+n+' 星">'+'★'.repeat(n)+'<span>'+'★'.repeat(5-n)+'</span></span>':''}
function diaryHtml(s){
  const v=visitsOf(s);
  return '<section class="diary" aria-label="拉麵日記"><div class="diaryhead"><h3>拉麵日記</h3><button onclick="openDiary(\''+esc(s.id)+'\')">＋ 記一碗</button></div>'+
  (v.length?'<ol class="entries">'+v.map(e=>'<li class="entry"><time>'+esc(e.date)+'</time><div class="entrybody">'+(e.order?'<b>'+esc(e.order)+'</b>':'')+stars(e.rating)+(e.notes?'<p>'+esc(e.notes)+'</p>':'')+(DATA_IMG.test(e.photo||'')?'<img src="'+e.photo+'" alt="'+esc(e.order||s.name)+' 照片" loading="lazy">':'')+(e.legacy?'<p class="muted">早期紀錄，只有造訪日期。</p>':'')+'</div>'+(e.legacy?'':'<div class="entryact"><button class="linkbtn" onclick="openDiary(\''+esc(s.id)+'\',\''+esc(e.id)+'\')">編輯</button><button class="linkbtn danger" onclick="deleteVisit(\''+esc(s.id)+'\',\''+esc(e.id)+'\')">刪除</button></div>')+'</li>').join('')+'</ol>':'<p class="emptynote">還沒有紀錄。吃完記下點了什麼、這碗幾分，再拍一張照。</p>')+'</section>'}
let diaryStore='',diaryVisit='',diaryPhoto='';
function openDiary(id,visitId=''){
  const s=stores.find(s=>s.id===id);if(!s)return;diaryStore=id;diaryVisit=visitId;const e=(s.visits||[]).find(v=>v.id===visitId);
  const f=document.getElementById('diaryForm');f.reset();diaryPhoto=e?.photo||'';
  f.elements.date.value=e?.date||new Date().toLocaleDateString('en-CA');f.elements.order.value=e?.order||'';f.elements.notes.value=e?.notes||'';
  [...f.querySelectorAll('[name=vrating]')].forEach(r=>r.checked=String(r.value)===String(e?.rating||''));
  document.getElementById('diaryTitle').textContent=(e?'編輯紀錄':'記一碗')+'：'+s.name;renderDiaryPhoto();document.getElementById('diaryDialog').showModal()}
function renderDiaryPhoto(){const el=document.getElementById('diaryPhotoPreview');el.innerHTML=diaryPhoto?'<figure><img src="'+diaryPhoto+'" alt="這碗的照片"><button type="button" aria-label="移除照片" onclick="diaryPhoto=\'\';renderDiaryPhoto()">✕</button></figure>':''}
async function diaryPhotoPicked(file){try{diaryPhoto=await compressImage(file,1100);renderDiaryPhoto()}catch(e){toast(e.message)}}
async function saveDiary(ev){
  ev.preventDefault();const f=ev.target,s=stores.find(s=>s.id===diaryStore);if(!s)return;
  const entry={id:diaryVisit||uid(),date:f.elements.date.value,order:f.elements.order.value.trim().slice(0,120),rating:f.querySelector('[name=vrating]:checked')?.value||'',notes:f.elements.notes.value.trim().slice(0,2000),photo:diaryPhoto};
  if(!entry.date)return;
  const list=(s.visits||[]).filter(v=>v.id!==entry.id).concat(entry);const latest=list.map(v=>v.date).sort().pop();
  try{await persist(stores.map(x=>x.id===s.id?{...x,visits:list,visited:true,visitDate:latest,rating:x.rating||entry.rating,updatedAt:new Date().toISOString()}:x));document.getElementById('diaryDialog').close();toast(diaryVisit?'紀錄已更新':'記好了，這是你在這間店的第 '+list.length+' 碗');if(document.getElementById('detail').open)show(s.id)}catch(e){toast(e.message)}}
async function deleteVisit(id,visitId){if(!confirm('刪除這筆紀錄？'))return;const s=stores.find(s=>s.id===id);const list=(s.visits||[]).filter(v=>v.id!==visitId);try{await persist(stores.map(x=>x.id===id?{...x,visits:list,visitDate:list.map(v=>v.date).sort().pop()||'',updatedAt:new Date().toISOString()}:x));show(id)}catch(e){toast(e.message)}}

/* ── 拉麵護照 ─────────────────────────────────────── */
function allBowls(){return stores.flatMap(s=>visitsOf(s).map(v=>({...v,store:s})))}
function showPassport(){
  currentPage='passport';document.querySelectorAll('.filters,.workspace,.mobileviews').forEach(e=>e.hidden=true);
  document.getElementById('settingsPage').hidden=true;const p=document.getElementById('passportPage');p.hidden=false;
  document.getElementById('breadcrumbTitle').textContent='拉麵護照';if(location.hash!=='#passport')location.hash='passport';
  renderPassport();document.getElementById('passportHeading').focus();markNav()}
function markNav(){document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('current',b.dataset.page===currentPage))}
function renderPassport(){
  const visited=stores.filter(s=>s.visited),bowls=allBowls(),rated=stores.filter(s=>Number(s.rating)>0);
  const avg=rated.length?(rated.reduce((a,s)=>a+Number(s.rating),0)/rated.length).toFixed(1):'—';
  const over=visited.filter(s=>getRegion(s)==='overseas').length,tw=visited.filter(s=>getShopType(s)==='taiwan').length,diary=bowls.filter(b=>!b.legacy).length,photos=bowls.filter(b=>b.photo).length;
  const stamps=[['第一碗','吃過 1 間店',visited.length,1],['十碗之路','吃過 10 間店',visited.length,10],['半百','吃過 50 間店',visited.length,50],['百麵斬','吃過 100 間店',visited.length,100],['海外遠征','吃過 5 間海外店家',over,5],['臺味','吃過 3 間臺式風味拉麵',tw,3],['日記家','寫下 10 筆拉麵日記',diary,10],['評審','替 20 間店評分',rated.length,20],['攝影師','日記裡附 5 張照片',photos,5]];
  const now=new Date(),months=[...Array(12)].map((_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-11+i,1);return d.toLocaleDateString('en-CA').slice(0,7)});
  const perMonth=months.map(m=>bowls.filter(b=>b.date.startsWith(m)).length),peak=Math.max(1,...perMonth);
  const groups=filterGroups.filter(g=>g.title!=='我的紀錄').flatMap(g=>g.items).map(([v,t,c])=>{const all=stores.filter(s=>filterRecord(s,v));return[t,c,all.filter(s=>s.visited).length,all.length]}).filter(g=>g[3]);
  const recent=bowls.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  document.getElementById('passportBody').innerHTML=
  '<div class="pp-summary"><div><b>'+visited.length+'</b><span>吃過的店</span></div><div><b>'+bowls.length+'</b><span>記下的碗數</span></div><div><b>'+avg+'</b><span>平均評分</span></div><div><b>'+(stores.length?Math.round(visited.length/stores.length*100):0)+'%</b><span>店單完成度</span></div></div>'+
  '<section class="settings-card"><h3>印章</h3><div class="stamps">'+stamps.map(([t,d,n,goal])=>{const ok=n>=goal;return'<div class="pstamp'+(ok?' got':'')+'" title="'+d+'"><div class="seal"><span>'+t+'</span></div><small>'+d+'</small><em>'+(ok?'已達成':Math.min(n,goal)+' / '+goal)+'</em></div>'}).join('')+'</div></section>'+
  '<section class="settings-card"><h3>最近 12 個月</h3><div class="months">'+perMonth.map((n,i)=>'<div class="mbar" title="'+months[i]+'：'+n+' 碗"><span style="height:'+(n/peak*100)+'%"></span><b>'+(n||'')+'</b><small>'+Number(months[i].slice(5))+'月</small></div>').join('')+'</div>'+(bowls.length?'':'<p class="muted">在店家詳情按「記一碗」，這裡就會開始累積。</p>')+'</section>'+
  '<section class="settings-card"><h3>各類完成度</h3><div class="pbars">'+groups.map(([t,c,n,all])=>'<div class="pbar"><span>'+t+'</span><div><i style="width:'+(n/all*100)+'%;background:'+c+'"></i></div><b>'+n+' / '+all+'</b></div>').join('')+'</div></section>'+
  '<section class="settings-card"><h3>最近的拉麵日記</h3>'+(recent.length?'<ol class="recent">'+recent.map(b=>'<li><button class="linkrow" onclick="showMapPage();show(\''+esc(b.store.id)+'\')"><time>'+esc(b.date)+'</time><b>'+esc(b.store.name)+'</b><span>'+esc(b.order||'')+'</span>'+stars(b.rating)+'</button></li>').join('')+'</ol>':'<p class="muted">還沒有日記。下次吃完拉麵，記得在店家詳情記一碗。</p>')+'</section>'}

/* ── 今天吃哪家 ───────────────────────────────────── */
function pickPool(){
  const o=locationPoint||(map?map.getCenter():{lat:25.04,lng:121.53});const dist=s=>{const r=Math.PI/180,a=(s.lat-o.lat)*r,b=(s.lng-o.lng)*r;return 12742*Math.asin(Math.sqrt(Math.sin(a/2)**2+Math.cos(s.lat*r)*Math.cos(o.lat*r)*Math.sin(b/2)**2))};
  const pool=stores.filter(s=>!s.visited&&getBusiness(s)!=='closed'&&getShopType(s)!=='other').map(s=>({s,d:dist(s)})).sort((a,b)=>a.d-b.d);
  const near=pool.filter(x=>x.d<=3);return{list:(near.length>=3?near:pool).slice(0,15),fromMe:!!locationPoint}}
function pickToday(){
  const {list,fromMe}=pickPool();const dlg=document.getElementById('pickDialog');
  if(!list.length){toast('附近沒有還沒吃過的店，換個地方或加幾間新店吧');return}
  let choice=list[Math.floor(Math.random()*list.length)];if(list.length>1&&choice.s.id===lastPick)choice=list.find(x=>x.s.id!==lastPick);lastPick=choice.s.id;
  const body=document.getElementById('pickBody');if(!dlg.open)dlg.showModal();
  const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  const final=()=>{const s=choice.s,logo=logoMarkup(s);body.innerHTML='<div class="pickcard">'+(logo?'<div class="picklogo">'+logo+'</div>':'<div class="picklogo empty">麵</div>')+'<span class="badge" style="--tag:'+storeColor(s)+'">'+esc(storeLabel(s))+'</span><h3>'+esc(s.name)+'</h3><p>'+(fromMe?'離你 ':'離地圖中心 ')+choice.d.toFixed(1)+' 公里'+(s.address?'<br>'+esc(s.address):'')+'</p></div><p class="muted pickfrom">從附近 '+list.length+' 間還沒吃過的店抽出</p><div class="pickact"><button onclick="pickToday()">換一家</button><button onclick="pickDialog.close();show(\''+esc(s.id)+'\')">看詳情</button><a class="btn primary" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination='+s.lat+','+s.lng+'">就吃這家，導航</a></div>'};
  if(reduce)return final();
  let n=0;const spin=setInterval(()=>{const x=list[Math.floor(Math.random()*list.length)].s;body.innerHTML='<div class="pickcard spinning"><div class="picklogo">'+(logoMarkup(x)||'麵')+'</div><h3>'+esc(x.name)+'</h3></div>';if(++n>=8){clearInterval(spin);final()}},70)}

/* ── 深色模式 ─────────────────────────────────────── */
function applyTheme(){const t=preferences.theme||'auto';const root=document.documentElement;if(!root)return;if(t==='auto')delete root.dataset.theme;else root.dataset.theme=t;
  const dark=t==='dark'||(t==='auto'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme:dark)').matches);document.querySelector?.('meta[name=theme-color]')?.setAttribute?.('content',dark?'#121826':'#1e2b47')}

/* ── 快捷鍵與 PWA ─────────────────────────────────── */
function initFeatures(){
  applyTheme();if(typeof matchMedia==='function')matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',applyTheme);
  document.addEventListener?.('keydown',e=>{const t=e.target;if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test(t.tagName)&&!t.isContentEditable){e.preventDefault();showMapPage();$('search').focus()}if(e.key==='Escape')closeFilters()});
  document.addEventListener?.('click',e=>{const p=document.getElementById('filterPanel');if(p&&!p.hidden&&e.target.isConnected&&!e.composedPath().some(el=>el===p||el.id==='filterButton'))closeFilters()});
  const cards=$('cards');cards.addEventListener?.('mouseover',e=>{const c=e.target.closest?.('.card');if(c&&c.dataset.id!==cards.__hover){if(cards.__hover)hoverStore(cards.__hover,false);cards.__hover=c.dataset.id;hoverStore(c.dataset.id,true)}});
  cards.addEventListener?.('mouseleave',()=>{if(cards.__hover)hoverStore(cards.__hover,false);cards.__hover=''});
  if(map)map.on('moveend',onMapMove);
  if(typeof navigator!=='undefined'&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{})}
