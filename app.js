'use strict';
const $=s=>document.querySelector(s), canvas=$('#atlas'), view=$('#mapView'), ctx=canvas.getContext('2d');
const KEY='dragontopia-atlas-done-v1', valid=new Set(LOCATIONS.map(p=>p.id));
let pageOpen=false,panMode=false,completed=new Set(),filter='all',category='all',region='all',section=-1,query='',selected=null,near=[],w=0,h=0,base=1,zoom=1,ox=0,oy=0,ready=false;
try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');completed=new Set(Array.isArray(saved)?saved.filter(id=>valid.has(id)):[])}catch(e){$('#storageStatus').textContent='Storage unavailable · progress may not persist'}
const categories=[...new Set(LOCATIONS.map(p=>p.region))];
const regions=categories.filter(c=>LOCATIONS.some(p=>p.region===c&&p.kind==='Watchtower'));
for(const c of categories.filter(c=>!regions.includes(c))){const o=document.createElement('option');o.value=c;o.textContent=c+' · '+LOCATIONS.filter(p=>p.region===c).length;$('#category').append(o)}
const inRegion=p=>region==='all'||(p.kind==='Watchtower'&&p.region===region);
const inSection=p=>region==='all'||section===-1||SECTIONS[region][section].ids.includes(p.id);
function bounds(){
 if(region==='all')return {x0:0,x1:100,y0:0,y1:100};
 const pts=LOCATIONS.filter(p=>inRegion(p)&&inSection(p)),pad=section===-1?5:3.5;
 let x0=Math.min(...pts.map(p=>p.lon)),x1=Math.max(...pts.map(p=>p.lon)),y0=Math.min(...pts.map(p=>p.lat)),y1=Math.max(...pts.map(p=>p.lat));
 let dx=Math.max(16,x1-x0+pad*2),dy=Math.max(16,y1-y0+pad*2);
 // Keep narrow groups usable on phones, with generous terrain context and edge clearance.
 dx=Math.min(100,Math.max(dx,dy*.82));dy=Math.min(100,Math.max(dy,dx*.8));
 let cx=(x0+x1)/2,cy=(y0+y1)/2;
 const xx=Math.max(0,Math.min(100-dx,cx-dx/2)),yy=Math.max(0,Math.min(100-dy,cy-dy/2));
 return {x0:xx,x1:xx+dx,y0:yy,y1:yy+dy}
}
function setMapAspect(){
 const b=bounds();view.style.setProperty('--map-aspect',(b.x1-b.x0)+' / '+(b.y1-b.y0));view.classList.toggle('region-view',region!=='all')
}

const img=new Image();img.onload=()=>{ready=true;draw()};img.src='map-refined.webp';
const coords=p=>p.lat.toFixed(1)+' LAT · '+p.lon.toFixed(1)+' LON';
const visible=p=>inRegion(p)&&(filter==='all'||(filter==='done')===completed.has(p.id))&&(category==='all'||category===p.kind||category===p.region)&&(!query||[p.name,p.region,p.crystal||'',coords(p),p.lat.toFixed(1)+', '+p.lon.toFixed(1)].join(' ').toLowerCase().includes(query));
const shown=()=>LOCATIONS.filter(visible);
const mapShown=()=>shown().filter(inSection);
const size=()=>base*zoom;
const xy=p=>[ox+p.lon/100*size(),oy+p.lat/100*size()];
function constrain(){let s=size();const left=(w-s)/2,top=(h-s)/2;ox=zoom===1?left:Math.min(w/2,Math.max(w/2-s,ox));oy=zoom===1?top:Math.min(h/2,Math.max(h/2-s,oy))}
function fit(){
 const b=bounds(),dx=(b.x1-b.x0)/100,dy=(b.y1-b.y0)/100;
 zoom=Math.max(1,Math.min(w/dx,h/dy)/base);
 ox=w/2-(b.x0+b.x1)/200*size();oy=h/2-(b.y0+b.y1)/200*size();
 if(region==='all'){zoom=1;ox=(w-base)/2;oy=(h-base)/2}
 else {const s=size();if(s>=w)ox=Math.max(w-s,Math.min(0,ox));if(s>=h)oy=Math.max(h-s,Math.min(0,oy))}
 draw()
}
function resize(){
 const nw=view.clientWidth,nh=view.clientHeight;if(!nw||!nh)return;
 const changed=nw!==w||nh!==h;w=nw;h=nh;base=Math.min(w,h);const d=Math.min(3,devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);if(changed)fit();else draw()
}
new ResizeObserver(resize).observe(view);
function zoomTo(z,x=w/2,y=h/2){let scale=size(),px=(x-ox)/scale,py=(y-oy)/scale;zoom=Math.min(8,Math.max(1,z));ox=x-px*size();oy=y-py*size();constrain();draw()}
function draw(){
 if(!pageOpen||!w||!h)return;ctx.clearRect(0,0,w,h);ctx.fillStyle='#14242a';ctx.fillRect(0,0,w,h);
 const s=size();if(ready){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,ox,oy,s,s)}else{ctx.fillStyle='#354f51';ctx.fillRect(ox,oy,s,s)}
 ctx.save();ctx.beginPath();ctx.rect(ox,oy,s,s);ctx.clip();
 ctx.strokeStyle='rgba(26,64,70,.55)';ctx.lineWidth=.8;
 let step=zoom>=4?2:zoom>=2.2?5:10;
 for(let n=0;n<=100;n+=step){let x=ox+n*s/100,y=oy+n*s/100;ctx.beginPath();ctx.moveTo(x,oy);ctx.lineTo(x,oy+s);ctx.moveTo(ox,y);ctx.lineTo(ox+s,y);ctx.stroke()}
 ctx.font='600 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let n=0;n<=100;n+=step){let x=ox+n*s/100,y=oy+n*s/100;if(n>0&&n<100){let yt=Math.max(oy+9,10),xt=Math.max(ox+12,13);if(yt<oy+s&&x>14&&x<w-14){ctx.fillStyle='#172a32da';ctx.fillRect(x-10,yt-7,20,14);ctx.fillStyle='#f2f5ec';ctx.fillText(n,x,yt)}if(xt<ox+s&&y>15&&y<h-10){ctx.fillStyle='#172a32da';ctx.fillRect(xt-10,y-7,20,14);ctx.fillStyle='#f2f5ec';ctx.fillText(n,xt,y)}}}
 const pins=mapShown().sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 for(const p of pins){
  let [x,y]=xy(p);if(x<-30||x>w+30||y<-30||y>h+30)continue;
  const done=completed.has(p.id),r=p.id===selected?16:region!=='all'&&section!==-1?14:region!=='all'?12:zoom<1.5?9:12;
  if(done){const halo=ctx.createRadialGradient(x,y,r*.35,x,y,r+10);halo.addColorStop(0,'rgba(255,185,70,.65)');halo.addColorStop(1,'rgba(255,185,70,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r+10,0,Math.PI*2);ctx.fill()}
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=done?'#bb7a27':'#232521';ctx.fill();
  ctx.lineWidth=p.id===selected?3:2;ctx.strokeStyle=p.id===selected?'#fff2c9':done?'#ffdb88':p.color;ctx.stroke();
  ctx.fillStyle=done?'#201a0e':'#fff2d5';ctx.font='800 '+(r===9?9:13)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.mark,x,y+.4);
  if(done){const br=r===9?6:8,bx=x+r*.72,by=y-r*.72;ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fillStyle='#ffe0a0';ctx.fill();ctx.strokeStyle='#6d431b';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#42290d';ctx.font='bold '+(br+3)+'px system-ui';ctx.fillText('✓',bx,by+.5)}
 }
 ctx.restore();
}
function save(id,checked){if(checked)completed.add(id);else completed.delete(id);try{localStorage.setItem(KEY,JSON.stringify([...completed]));$('#storageStatus').textContent='Progress saved on this device'}catch(e){$('#storageStatus').textContent='Could not save progress on this device'}render()}
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
function check(p){let l=node('label','done-label'),i=node('input');i.type='checkbox';i.checked=completed.has(p.id);i.setAttribute('aria-label','Done: '+p.name);i.addEventListener('change',()=>save(p.id,i.checked));l.append(i,document.createTextNode('Done'));return l}
// Scroll the smallest distance that fits both the detail strip and the selected pin,
 // prioritizing the whole detail strip if the viewport is too short for both.
function revealDetail(p){
 requestAnimationFrame(()=>{
  if(!pageOpen||selected!==p.id)return;
  const detail=$('#details'),rect=detail.getBoundingClientRect(),mapRect=canvas.getBoundingClientRect();
  const vv=window.visualViewport,top=(vv?.offsetTop||0)+12,bottom=Math.min(window.innerHeight,(vv?.offsetTop||0)+(vv?.height||window.innerHeight))-20;
  let lo=rect.bottom-bottom,hi=rect.top-top;
  const [px,py]=xy(p),pinY=mapRect.top+py,pinR=24;
  // Do not attempt to keep an off-canvas marker visible.
  if(px>=0&&px<=mapRect.width&&py>=0&&py<=mapRect.height){
   const bothLo=Math.max(lo,pinY+pinR-bottom),bothHi=Math.min(hi,pinY-pinR-top);
   if(bothLo<=bothHi){lo=bothLo;hi=bothHi}
  }
  const dy=lo>hi?hi:Math.max(lo,Math.min(hi,0));
  if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 });
}
function completionButton(p){
 const done=completed.has(p.id),b=node('button','completion-button'+(done?' is-done':''),done?'✓ Done':'Mark done');
 b.type='button';b.setAttribute('aria-pressed',String(done));b.setAttribute('aria-label',(done?'Done: ':'Mark done: ')+p.name+(done?' (tap to undo)':''));
 b.onclick=()=>{const restoreFocus=b.matches(':focus-visible');save(p.id,!done);if(restoreFocus)$('#details .completion-button')?.focus({preventScroll:true});if(selected===p.id)revealDetail(p)};
 return b
}
function selectPin(p,neighbors=[],center=false){
 if(center&&region!=='all'&&!inSection(p)){section=SECTIONS[region].findIndex(s=>s.ids.includes(p.id));setMapAspect();resize();fit();render()}
 selected=p.id;near=neighbors.map(q=>q.id);
 if(center){if(region==='all')zoom=Math.max(zoom,3);else fit();ox=w/2-p.lon/100*size();oy=h/2-p.lat/100*size();constrain()}
 renderDetail();draw();if(panMode)setPanMode(false);revealDetail(p)
}
function renderDetail(){const el=$('#details');el.replaceChildren();const p=LOCATIONS.find(p=>p.id===selected&&visible(p)&&inSection(p));el.hidden=!p;if(!p)return;const top=node('div','detailtop'),text=node('div','detailtext');text.append(node('h3','',p.name),node('div','coords',coords(p)),node('div','small',p.region+(p.crystal?' · 100 '+p.crystal+' crystals':'')));top.append(text,completionButton(p));el.append(top);const candidates=near.map(id=>LOCATIONS.find(p=>p.id===id)).filter(p=>p&&visible(p)&&inSection(p));if(candidates.length>1){el.append(node('div','small','Nearby pins · select one:'));const bar=node('div','nearby');for(const b of candidates){const btn=node('button','',b.name);btn.setAttribute('aria-pressed',String(b.id===selected));btn.onclick=()=>selectPin(b,candidates);bar.append(btn)}el.append(bar)}}
const thumbs=['elder','storm','scarlet','ash','elemental'];
const regionKinds=['GRASS','ELECTRIC','GLACIER','VOLCANO','ELEMENTAL'];
// A native-like, in-page single-selection listbox with roving focus.
const sectionTrigger=$('#sectionSelect'),sectionMenu=$('#sectionMenu'),sectionPicker=$('#sectionPicker');
let sectionTypeBuffer='',sectionTypeTimer=null;
function sectionOptions(){return [{name:'Whole region',ids:LOCATIONS.filter(inRegion).map(p=>p.id)},...SECTIONS[region]]}
function pickerRows(){return Array.from(sectionMenu.querySelectorAll('[role="option"]'))}
function renderSectionPicker(){
 const options=sectionOptions(),current=options[section+1];
 $('#sectionValue').textContent=current.name+' · '+current.ids.length+' towers';
 if(sectionTrigger.dataset.region!==region){
  closeSectionMenu(false);sectionMenu.replaceChildren();
  options.forEach((item,i)=>{
   const b=node('button','section-option');b.type='button';b.setAttribute('role','option');b.tabIndex=-1;b.dataset.section=String(i-1);
   b.append(node('span','section-option-name',item.name),node('span','section-option-count',item.ids.length+' towers'));
   const mark=node('span','section-option-check','✓');mark.setAttribute('aria-hidden','true');b.append(mark);
   b.addEventListener('click',()=>chooseSection(Number(b.dataset.section)));sectionMenu.append(b)
  });sectionTrigger.dataset.region=region
 }
 pickerRows().forEach(b=>b.setAttribute('aria-selected',String(Number(b.dataset.section)===section)));
}
function focusSectionRow(row){
 if(!row)return;row.focus({preventScroll:true});
 const r=row.getBoundingClientRect(),m=sectionMenu.getBoundingClientRect();
 if(r.top<m.top)sectionMenu.scrollTop-=m.top-r.top;
 else if(r.bottom>m.bottom)sectionMenu.scrollTop+=r.bottom-m.bottom
}
function openSectionMenu(moveFocus=true){
 if(region==='all'||!pageOpen)return;
 sectionMenu.hidden=false;sectionTrigger.setAttribute('aria-expanded','true');sectionPicker.classList.add('picker-open');
 if(moveFocus)focusSectionRow(pickerRows().find(b=>Number(b.dataset.section)===section)||pickerRows()[0]);
 requestAnimationFrame(()=>{
  if(sectionMenu.hidden)return;
  const vv=window.visualViewport,bottom=Math.min(window.innerHeight,(vv?.offsetTop||0)+(vv?.height||window.innerHeight))-12;
  const r=sectionMenu.getBoundingClientRect();
  if(r.bottom>bottom)window.scrollBy({top:r.bottom-bottom,behavior:'instant'});
 })
}
function closeSectionMenu(restoreFocus=false){
 if(sectionMenu.hidden)return;
 sectionMenu.hidden=true;sectionTrigger.setAttribute('aria-expanded','false');sectionPicker.classList.remove('picker-open');
 clearTimeout(sectionTypeTimer);sectionTypeBuffer='';
 if(restoreFocus)sectionTrigger.focus({preventScroll:true})
}
function chooseSection(i){
 closeSectionMenu(true);
 if(i!==section)changeSection(i);
}
sectionTrigger.addEventListener('click',()=>{if(sectionMenu.hidden)openSectionMenu();else closeSectionMenu(true)});
sectionTrigger.addEventListener('keydown',e=>{
 if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(sectionMenu.hidden)openSectionMenu();else focusSectionRow(pickerRows().find(b=>Number(b.dataset.section)===section)||pickerRows()[0]);if(e.key==='Home')focusSectionRow(pickerRows()[0]);if(e.key==='End')focusSectionRow(pickerRows().at(-1))}
 else if(e.key==='Escape'&&!sectionMenu.hidden){e.preventDefault();closeSectionMenu(true)}
});
sectionMenu.addEventListener('keydown',e=>{
 const rows=pickerRows(),i=rows.indexOf(document.activeElement);let next=null;
 switch(e.key){
  case 'ArrowDown': next=rows[Math.min(rows.length-1,i+1)];break;
  case 'ArrowUp': next=rows[Math.max(0,i-1)];break;
  case 'Home': next=rows[0];break;
  case 'End': next=rows.at(-1);break;
  case 'Enter':case ' ':if(i>=0){e.preventDefault();chooseSection(Number(rows[i].dataset.section))}return;
  case 'Escape':e.preventDefault();closeSectionMenu(true);return;
  case 'Tab':if(e.shiftKey){e.preventDefault();closeSectionMenu(true)}return; // Normal forward Tab leaves the list.
  default:if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   clearTimeout(sectionTypeTimer);sectionTypeBuffer+=e.key.toLowerCase();
   sectionTypeTimer=setTimeout(()=>sectionTypeBuffer='',650);
   next=rows.slice(i+1).concat(rows.slice(0,i+1)).find(b=>b.querySelector('.section-option-name').textContent.toLowerCase().startsWith(sectionTypeBuffer))
  }
 }
 if(next){e.preventDefault();focusSectionRow(next)}
});
sectionPicker.addEventListener('focusout',e=>{
 // Pointer clicks on an option focus it before its click handler.
 if(e.relatedTarget&&!sectionPicker.contains(e.relatedTarget))closeSectionMenu(false)
});
document.addEventListener('pointerdown',e=>{
 if(!sectionMenu.hidden&&!sectionPicker.contains(e.target)){
  closeSectionMenu(false);
  if(e.target===canvas)e.stopPropagation(); // dismiss without selecting a tower through the menu
 }
},true);

function renderNavigation(){
 const cards=$('#regionCards');cards.replaceChildren();
 for(let i=0;i<regions.length;i++){
  const r=regions[i],pts=LOCATIONS.filter(p=>p.kind==='Watchtower'&&p.region===r),n=pts.filter(p=>completed.has(p.id)).length;
  const b=node('button','region-card');b.type='button';b.dataset.region=r;b.setAttribute('aria-label',r+', '+n+' of '+pts.length+' towers completed');
  const im=node('img');im.src='thumb-'+thumbs[i]+'.webp';im.alt='';im.loading='eager';
  const meter=node('span','realm-progress'),fill=node('i');fill.style.width=(n/pts.length*100)+'%';meter.append(fill);
  b.append(im,node('span','realm-tag',regionKinds[i]),node('span','region-name',r),node('span','region-count',n+' / '+pts.length+' towers completed'),meter);
  b.onclick=()=>changeRegion(r,true);cards.append(b)
 }
 if(!pageOpen)return;
 const picker=$('#sectionPicker');picker.hidden=region==='all';
 if(region==='all'){closeSectionMenu(false);return}
 renderSectionPicker();
}
function makeGroup(title,rows,total){
 const n=total.filter(p=>completed.has(p.id)).length,g=node('section','group'),head=node('div','group-title');head.append(node('strong','',title),node('span','',n+' / '+total.length+' done'));g.append(head);
 for(const p of rows){const row=node('div','entry'+(completed.has(p.id)?' completed':'')),info=node('div','entry-main');info.append(node('div','entry-name',p.name),node('div','entry-coord',coords(p)));const btn=node('button','','Show on map');btn.setAttribute('aria-label','Show on map: '+p.name);btn.onclick=()=>selectPin(p,[],true);row.append(info,check(p),btn);g.append(row)}
 return g
}
function render(){
 const towers=LOCATIONS.filter(p=>p.kind==='Watchtower'&&completed.has(p.id)).length;
 $('#towerCount').textContent=towers+' of 84 towers activated';$('#allCount').textContent=completed.size+' of 96 locations done';$('#progress').style.width=(towers/84*100)+'%';$('.track').setAttribute('aria-valuenow',towers);
 renderNavigation();if(!pageOpen)return;
 const regional=LOCATIONS.filter(p=>p.kind==='Watchtower'&&inRegion(p)),regionalDone=regional.filter(p=>completed.has(p.id)).length;
 $('#regionProgress').textContent=regionalDone+' of '+regional.length+' towers completed'+(region==='all'?' across all regions':' in '+region);
 $('#regionMeta').textContent=regionalDone+' / '+regional.length+' towers completed';
 $('#mapTitle').textContent=region==='all'?'Dragontopia · World map':region;
 $('#checklistTitle').textContent=region==='all'?'Location checklist':region+' checklist';
 document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter===filter)));
 $('#mapPage').classList.toggle('world-page',region==='all');
 const list=$('#list'),matches=shown();$('#visibleCount').textContent=matches.length+' shown';list.replaceChildren();
 if(region==='all'||section===-1){for(const c of categories){const rows=matches.filter(p=>p.region===c);if(rows.length)list.append(makeGroup(c,rows,LOCATIONS.filter(p=>p.region===c)))}}
 else{const sections=SECTIONS[region],order=[section,...sections.map((_,i)=>i).filter(i=>i!==section)];for(const i of order){const item=sections[i],total=LOCATIONS.filter(p=>item.ids.includes(p.id)),rows=matches.filter(p=>item.ids.includes(p.id));if(rows.length)list.append(makeGroup(item.name+(i===section?' · on map':''),rows,total))}}
 if(!matches.length)list.append(node('div','empty','No locations match these filters.'));
 if(!mapShown().some(p=>p.id===selected)){selected=null;near=[]}
 renderDetail();draw()
}
function changeSection(i){closeSectionMenu(false);setPanMode(false);section=i;selected=null;near=[];setMapAspect();resize();fit();render()}
function updateURL(r){const url=new URL(location.href);url.searchParams.delete('menu');if(r===null)url.searchParams.delete('region');else url.searchParams.set('region',r);history.pushState({},'',url)}
function changeRegion(r,writeHistory=false){
 closeSectionMenu(false);pageOpen=true;setPanMode(false);region=r;section=r==='all'?-1:0;
 $('#cover').hidden=true;$('#mapPage').hidden=false;document.body.classList.remove('cover-screen');document.body.classList.add('reading-screen');
 category='all';$('#category').value='all';$('#categoryWrap').hidden=region!=='all';selected=null;near=[];query='';$('#search').value='';filter='all';
 if(writeHistory)updateURL(r);
 setMapAspect();resize();fit();render();window.scrollTo({top:0,behavior:'instant'});
}
function showCover(writeHistory=false){
 closeSectionMenu(false);pageOpen=false;$('#mapPage').hidden=true;$('#cover').hidden=false;document.body.classList.remove('reading-screen');document.body.classList.add('cover-screen');
 if(writeHistory)updateURL(null);render();window.scrollTo({top:0,behavior:'instant'});
}
function route(){const r=new URLSearchParams(location.search).get('region');if(regions.includes(r)||r==='all')changeRegion(r);else showCover()}
window.addEventListener('popstate',route);
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});
$('#category').onchange=e=>{category=e.target.value;render()};$('#worldMap').onclick=()=>changeRegion('all',true);
function setPanMode(on){
 panMode=on;view.classList.toggle('pan-active',on);
 const b=$('#panMode');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Scroll page':'Pan map');b.textContent=on?'Scroll page':'Pan map';
 $('#gestureHint').textContent=on?'Drag to pan':'Swipe to scroll';
}
$('#panMode').onclick=()=>setPanMode(!panMode);
$('#search').oninput=e=>{query=e.target.value.trim().toLowerCase();render()};$('#plus').onclick=()=>zoomTo(zoom*1.5);$('#minus').onclick=()=>zoomTo(zoom/1.5);$('#fit').onclick=fit;$('#backRegions').onclick=()=>showCover(true);
function tap(x,y){const matches=mapShown().map(p=>{const [px,py]=xy(p);return {p,dist:Math.hypot(px-x,py-y)}}).filter(o=>o.dist<=22).sort((a,b)=>a.dist-b.dist).map(o=>o.p);if(matches.length)selectPin(matches[0],matches)}
let pointers=new Map(),gesture=null,moved=false;
function local(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function two(){const [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);const p=local(e);pointers.set(e.pointerId,p);if(pointers.size===1){moved=false;gesture={...p,ox,oy}}else if(pointers.size===2){moved=true;const t=two();gesture={...t,zoom,px:(t.x-ox)/size(),py:(t.y-oy)/size()}}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const p=local(e);pointers.set(e.pointerId,p);if(pointers.size===2){const t=two();zoom=Math.max(1,Math.min(8,gesture.zoom*t.d/Math.max(1,gesture.d)));ox=t.x-gesture.px*size();oy=t.y-gesture.py*size();constrain();draw()}else if(pointers.size===1&&gesture){let dx=p.x-gesture.x,dy=p.y-gesture.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved&&(e.pointerType!=='touch'||panMode)){ox=gesture.ox+dx;oy=gesture.oy+dy;constrain();draw()}}});
function end(e){const p=local(e);if(!pointers.has(e.pointerId))return;if(pointers.size===1&&!moved&&e.type==='pointerup')tap(p.x,p.y);pointers.delete(e.pointerId);if(pointers.size===1){const q=[...pointers.values()][0];gesture={...q,ox,oy};moved=true}else if(!pointers.size)gesture=null}
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('wheel',e=>{if(!panMode&&!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const p=local(e);zoomTo(zoom*Math.exp(-e.deltaY*.002),p.x,p.y)},{passive:false});
route();
// Optional shareable review link shows the real opened picker without changing the default flow.
if(pageOpen&&region!=='all'&&new URLSearchParams(location.search).get('menu')==='1')requestAnimationFrame(()=>openSectionMenu(false));

window.addEventListener('storage',e=>{if(e.key===KEY){try{const v=JSON.parse(e.newValue||'[]');completed=new Set(Array.isArray(v)?v.filter(id=>valid.has(id)):[]);render()}catch{}}});
