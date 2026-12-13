
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DB='calendar-recap-local-v1', STORE='projects';
let state={photos:{},photoOffsets:{},photoScales:{},weekdays:['mon','tue','wed','thu','fri','sat','sun'],background:null,bgOpacity:100,bgFit:'cover',bgScale:1,bgOffset:{x:0,y:0},canvasColor:'#aaaaaa',gridOpacity:100,photoFit:'cover',title:'july recap',template:'classic',posterRatio:'4/5',cellRatio:'1/1',gridSize:58,gridX:0,gridY:0,titleColor:'#ffffff',labelColor:'#ffffff',dateColor:'#ffffff',fontPreset:'Georgia,serif',fontData:null,fontName:'ImportedCalendarFont',titleSize:25,labelSize:14,dateSize:16};
let selected=null,db=null,saveTimer=null;
const month=$('month');
names.forEach((n,i)=>{const o=document.createElement('option');o.value=i;o.textContent=n;month.append(o)});
month.value=6;
function dateKey(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function current(){return {y:Number($('year').value)||2026,m:Number(month.value)}}
function setStatus(s){$('saveState').textContent=s}
function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){resolve(null);return}const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function load(){try{db=await openDB();if(db){const value=await new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).get('main');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});if(value)state={...state,...value}}}catch(e){console.warn(e)}applySettings();render();setStatus('本地自动保存已开启')}
function persist(){setStatus('正在保存…');clearTimeout(saveTimer);saveTimer=setTimeout(async()=>{try{if(db)await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(state,'main');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});setStatus('已保存在本地设备')}catch(e){setStatus('保存失败：请检查浏览器存储空间')}} ,250)}
function applySettings(){$('canvasColor').value=state.canvasColor||'#aaaaaa';$('bgScaleControl').value=state.bgScale??1;$('bgScaleLabel').textContent=Math.round((state.bgScale??1)*100)+'%';$('bgOpacity').value=state.bgOpacity;$('bgOpacityLabel').textContent=state.bgOpacity+'%';$('bgFit').value=state.bgFit;$('gridOpacity').value=state.gridOpacity;$('gridOpacityLabel').textContent=state.gridOpacity+'%';$('photoFit').value=state.photoFit;$('titleInput').value=state.title;$('template').value=state.template||'classic';$('posterRatio').value=state.posterRatio||'4/5';$('cellRatio').value=state.cellRatio||'1/1';$('gridSize').value=state.gridSize||58;$('gridSizeLabel').textContent=(state.gridSize||58)+'%';$('titleColor').value=state.titleColor||'#ffffff';$('labelColor').value=state.labelColor||'#ffffff';$('dateColor').value=state.dateColor||'#ffffff';$('fontPreset').value=state.fontData?'custom':(state.fontPreset||'Georgia,serif');['titleSize','labelSize','dateSize'].forEach(k=>{$(k).value=state[k]||({titleSize:25,labelSize:14,dateSize:16}[k]);$(k+'Label').textContent=$(k).value+' px'});$('fontStatus').textContent=state.fontData?'已导入：'+(state.fontFileName||'自定义字体'):'可导入你已下载且允许个人使用的字体文件。';applyFontFace()}
function applyFontFace(){let style=document.getElementById('customFontStyle');if(!style){style=document.createElement('style');style.id='customFontStyle';document.head.append(style)}style.textContent=state.fontData?`@font-face{font-family:'${state.fontName||'ImportedCalendarFont'}';src:url("${state.fontData}");font-display:swap}`:''}
function activeFont(){return state.fontData&&state.fontPreset==='custom'?`'${state.fontName||'ImportedCalendarFont'}'`: (state.fontPreset||'Georgia,serif')}
function updatePhotoControls(){
 const box=$('photoAdjust'); if(!selected||!state.photos[selected]){box.hidden=true;return}
 box.hidden=false;const zoom=Number(state.photoScales?.[selected]??1),off=state.photoOffsets?.[selected]||{x:0,y:0};
 $('photoZoom').value=zoom;$('photoZoomLabel').textContent=Math.round(zoom*100)+'%';
 $('photoOffsetX').value=off.x||0;$('photoOffsetXLabel').textContent=String(Math.round(off.x||0));
 $('photoOffsetY').value=off.y||0;$('photoOffsetYLabel').textContent=String(Math.round(off.y||0));
}
function render(){
const {y,m}=current();if(y<1900||y>2100)return;
const poster=$('poster');poster.style.setProperty('--poster-ratio',(state.posterRatio||'4/5').replace('/', ' / '));poster.style.setProperty('--grid-scale',String((state.gridSize||58)/58));poster.style.setProperty('--title-color',state.titleColor||'#fff');poster.style.setProperty('--label-color',state.labelColor||'#fff');poster.style.setProperty('--date-color',state.dateColor||'#fff');poster.style.setProperty('--title-font',activeFont());poster.style.setProperty('--label-font',activeFont());poster.style.setProperty('--date-font',activeFont());poster.style.setProperty('--title-size',(state.titleSize||25)+'px');poster.style.setProperty('--label-size',(state.labelSize||14)+'px');poster.style.setProperty('--date-size',(state.dateSize||16)+'px');$('calendarMovable').style.setProperty('--grid-x',(state.gridX||0)+'%');$('calendarMovable').style.setProperty('--grid-y',(state.gridY||0)+'%');poster.dataset.template=state.template||'classic';poster.style.backgroundImage='none';poster.style.backgroundColor=state.canvasColor||'#aaaaaa';const bgLayer=$('backgroundLayer');bgLayer.innerHTML='';if(state.background){const bgImg=document.createElement('img');bgImg.src=state.background;bgImg.alt='背景图片';bgImg.draggable=false;bgImg.style.objectFit=state.bgFit||'cover';bgImg.style.objectPosition='center center';bgLayer.append(bgImg)}poster.style.setProperty('--bg-zoom',String(Math.max(.01,Math.min(4,Number(state.bgScale)||1))));poster.style.setProperty('--bg-opacity',String((state.bgOpacity??100)/100));
poster.style.setProperty('--grid-alpha',state.gridOpacity/100);
$('posterTitle').textContent=state.title||' ';
const first=(new Date(y,m,1).getDay()+6)%7,total=new Date(y,m+1,0).getDate(),rows=Math.ceil((first+total)/7);
const weekdayEls=$('calendarMovable').querySelectorAll('.weekdays span');(state.weekdays||['mon','tue','wed','thu','fri','sat','sun']).forEach((v,i)=>{if(weekdayEls[i]){weekdayEls[i].textContent=v;weekdayEls[i].setAttribute('contenteditable','true');weekdayEls[i].setAttribute('spellcheck','false')}});const grid=$('days');grid.innerHTML='';grid.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;const cellRatio=(state.cellRatio||'1/1').split('/').map(Number);const overallGridRatio=(7*(cellRatio[0]/cellRatio[1]))/rows;grid.style.setProperty('--grid-ratio',String(overallGridRatio));
for(let i=0;i<rows*7;i++){const d=i-first+1,cell=document.createElement('div');cell.className='day';
if(d<1||d>total){cell.classList.add('empty');grid.append(cell);continue}
const k=dateKey(y,m,d);if(selected===k)cell.classList.add('selected');
if(state.photos[k]){const img=document.createElement('img');img.src=state.photos[k];img.alt=`${d}日照片`;img.style.objectFit=state.photoFit;const off=state.photoOffsets?.[k]||{x:0,y:0};let zoom=Number(state.photoScales?.[k]||1);img.style.objectPosition=`${50+off.x}% ${50+off.y}%`;img.style.setProperty('--photo-zoom',zoom);img.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();selected=k;$('selectedDate').textContent=`${y}年${m+1}月${d}日`;$('photoActionTitle').textContent=`${m+1}月${d}日照片`;$('backgroundActions').hidden=true;$('photoActions').hidden=false;updatePhotoControls()});cell.append(img)}
const number=document.createElement('span');number.className='number';number.textContent=d;cell.append(number);
const hint=document.createElement('span');hint.className='hint';hint.textContent=state.photos[k]?'替换照片':'＋ 添加照片';cell.append(hint);
cell.setAttribute('role','button');cell.setAttribute('tabindex','0');cell.setAttribute('aria-label',`${d}日，选择照片`);
const choose=()=>{selected=k;$('selectedDate').textContent=`${y}年${m+1}月${d}日`;render();if(state.photos[k]){$('photoActionTitle').textContent=`${m+1}月${d}日照片`;$('backgroundActions').hidden=true;$('photoActions').hidden=false;updatePhotoControls()}else{$('photoActions').hidden=true;$('photoFile').click()}};
cell.addEventListener('click',choose);cell.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});
grid.append(cell)}
updatePhotoControls();
}
function readImage(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/')){reject(new Error('请选择图片文件'));return}const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)})}
$('uploadBg').onclick=()=>$('bgFile').click();
$('bgFile').onchange=async e=>{try{if(!e.target.files[0])return;state.background=await readImage(e.target.files[0]);state.bgScale=1;state.bgOffset={x:0,y:0};render();applySettings();persist()}catch(err){alert(err.message)}e.target.value=''};
$('removeBg').onclick=()=>{state.background=null;state.bgOpacity=100;state.bgScale=1;state.bgOffset={x:0,y:0};applySettings();render();persist()};
$('bgActionReplace').onclick=()=>{$('backgroundActions').hidden=true;$('bgFile').click()};
$('bgActionAdjust').onclick=()=>{$('backgroundActions').hidden=true;activatePanel('background')};
$('bgActionRemove').onclick=()=>{$('backgroundActions').hidden=true;$('removeBg').click()};
$('bgActionCancel').onclick=()=>{$('backgroundActions').hidden=true};
$('photoActionReplace').onclick=()=>{$('photoActions').hidden=true;$('photoFile').click()};
$('photoActionCrop').onclick=()=>{$('photoActions').hidden=true;activatePanel('photos');updatePhotoControls();$('photoAdjust').scrollIntoView({behavior:'smooth',block:'nearest'})};
$('photoActionRemove').onclick=()=>{$('photoActions').hidden=true;$('removePhoto').click()};
$('photoActionCancel').onclick=()=>{$('photoActions').hidden=true};
document.addEventListener('click',e=>{if(!e.target.closest('#backgroundActions')&&!e.target.closest('#poster'))$('backgroundActions').hidden=true;if(!e.target.closest('#photoActions')&&!e.target.closest('#poster'))$('photoActions').hidden=true});
$('bgOpacity').oninput=e=>{state.bgOpacity=Number(e.target.value);$('bgOpacityLabel').textContent=state.bgOpacity+'%';render();persist()};
$('bgFit').onchange=e=>{state.bgFit=e.target.value;render();persist()};
$('bgScaleControl').oninput=e=>{state.bgScale=Math.max(.01,Number(e.target.value));$('bgScaleLabel').textContent=Math.round(state.bgScale*100)+'%';poster.style.setProperty('--bg-zoom',String(state.bgScale));persist()};
$('canvasColor').oninput=e=>{state.canvasColor=e.target.value;render();persist()};
// 点击画布背景上传/替换；双指捏合只缩放背景图片，不改变画布比例，也不干扰日历网格操作。
const bgPointers=new Map();let bgPinchStart=null,bgGestureMoved=false,bgSuppressClick=false;
$('poster').addEventListener('pointerdown',e=>{if(e.target.closest('.calendar-movable'))return;bgPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{$('poster').setPointerCapture(e.pointerId)}catch(_){}if(bgPointers.size===2){const pts=[...bgPointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y;bgPinchStart={distance:Math.max(1,Math.hypot(dx,dy)),scale:Number(state.bgScale)||1};bgGestureMoved=false;e.preventDefault()}},{capture:true});
$('poster').addEventListener('pointermove',e=>{if(!bgPointers.has(e.pointerId)||!bgPinchStart)return;bgPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(bgPointers.size<2)return;const pts=[...bgPointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y,dist=Math.max(1,Math.hypot(dx,dy));state.bgScale=Math.max(.01,Math.min(4,bgPinchStart.scale*dist/bgPinchStart.distance));$('poster').style.setProperty('--bg-zoom',String(state.bgScale));$('bgScaleControl').value=state.bgScale;$('bgScaleLabel').textContent=Math.round(state.bgScale*100)+'%';bgGestureMoved=true;e.preventDefault()},{capture:true,passive:false});
const finishBgGesture=e=>{if(!bgPointers.has(e.pointerId))return;bgPointers.delete(e.pointerId);if(bgPinchStart&&bgPointers.size<2){bgPinchStart=null;if(bgGestureMoved){bgSuppressClick=true;persist();setTimeout(()=>bgSuppressClick=false,450)}}};
$('poster').addEventListener('pointerup',finishBgGesture,true);$('poster').addEventListener('pointercancel',finishBgGesture,true);
// iOS Safari/PWA 兼容：阻止预览画布内的双指手势触发网页视口缩放；只在背景区域由上方 pointer 手势更新背景比例。
$('poster').addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false,capture:true});
$('poster').addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});$('poster').addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
$('poster').addEventListener('click',e=>{if(e.target.closest('.calendar-movable')||e.target.closest('#backgroundActions')||e.target.closest('#photoActions'))return;if(bgSuppressClick){e.preventDefault();e.stopImmediatePropagation();bgSuppressClick=false;return}if(state.background){$('backgroundActions').hidden=false}else{$('bgFile').click()}},true);
$('uploadPhoto').onclick=()=>{if(!selected){alert('请先点击日历中的一个日期方格');return}$('photoFile').click()};
$('photoFile').onchange=async e=>{try{if(!selected)throw new Error('请先选择日期');state.photos[selected]=await readImage(e.target.files[0]);render();persist()}catch(err){if(err.message)alert(err.message)}e.target.value=''};
$('removePhoto').onclick=()=>{if(!selected){alert('请先选择日期');return}delete state.photos[selected];render();persist()};
function updateSelectedPhoto(){if(!selected||!state.photos[selected])return;state.photoScales=state.photoScales||{};state.photoOffsets=state.photoOffsets||{};const zoom=Number($('photoZoom').value);state.photoScales[selected]=zoom;state.photoOffsets[selected]={x:Number($('photoOffsetX').value),y:Number($('photoOffsetY').value)};$('photoZoomLabel').textContent=Math.round(zoom*100)+'%';$('photoOffsetXLabel').textContent=$('photoOffsetX').value;$('photoOffsetYLabel').textContent=$('photoOffsetY').value;render();persist()}
['photoZoom','photoOffsetX','photoOffsetY'].forEach(id=>$(id).addEventListener('input',updateSelectedPhoto));
$('resetPhotoAdjust').onclick=()=>{if(!selected)return;delete state.photoScales[selected];delete state.photoOffsets[selected];render();persist()};
$('month').onchange=()=>{selected=null;$('selectedDate').textContent='尚未选择日期';render()};
$('year').onchange=()=>{selected=null;$('selectedDate').textContent='尚未选择日期';render()};
$('titleInput').oninput=e=>{state.title=e.target.value;render();persist()};
$('posterTitle').setAttribute('contenteditable','true');$('posterTitle').setAttribute('spellcheck','false');$('posterTitle').addEventListener('input',()=>{$('titleInput').value=$('posterTitle').textContent;state.title=$('posterTitle').textContent;persist()});$('posterTitle').addEventListener('blur',()=>{state.title=$('posterTitle').textContent;$('titleInput').value=state.title;persist()});
document.querySelectorAll('.weekdays span').forEach((el,i)=>{el.addEventListener('input',()=>{state.weekdays=Array.from(document.querySelectorAll('.weekdays span')).map(x=>x.textContent);persist()});el.addEventListener('click',e=>e.stopPropagation())});
$('posterTitle').addEventListener('click',e=>e.stopPropagation());
// 手机端底部分类工具栏：图片预览保持固定，切换分类时只更换下方设置面板。
const mobileTabs=$('mobileTabs');
function activatePanel(name){document.querySelectorAll('.sidebar .panel').forEach(panel=>panel.classList.toggle('active',panel.dataset.category===name));mobileTabs.querySelectorAll('button').forEach(tab=>tab.classList.toggle('active',tab.dataset.panel===name));}
mobileTabs.querySelectorAll('button').forEach(tab=>tab.addEventListener('click',()=>activatePanel(tab.dataset.panel)));
// 单指拖动底部工具栏顶部把手：向下收起工具栏、向上展开；预览区自动获得空间，海报按原比例放大。
const dockGrabber=$('dockGrabber'),dock=$('mobileDock');let dockDrag=null;
function setDockHeight(px){const min=88,max=Math.min(window.innerHeight*.62,window.innerHeight-220);const h=Math.max(min,Math.min(max,px));dock.style.setProperty('--dock-height',h+'px');}
dockGrabber.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;const h=dock.getBoundingClientRect().height;dockDrag={id:e.pointerId,startY:e.clientY,startH:h};dockGrabber.setPointerCapture(e.pointerId);e.preventDefault();});
dockGrabber.addEventListener('pointermove',e=>{if(!dockDrag||e.pointerId!==dockDrag.id)return;setDockHeight(dockDrag.startH-(e.clientY-dockDrag.startY));e.preventDefault();});
const endDockDrag=e=>{if(dockDrag&&e.pointerId===dockDrag.id)dockDrag=null;};dockGrabber.addEventListener('pointerup',endDockDrag);dockGrabber.addEventListener('pointercancel',endDockDrag);
// iOS Safari/PWA：使用原生 Touch Events 拖动工具栏把手，避免 Pointer Capture 导致上下拖动失效。
let dockTouchStart=null;
dockGrabber.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;dockTouchStart={y:e.touches[0].clientY,h:dock.getBoundingClientRect().height};e.preventDefault()},{passive:false});
dockGrabber.addEventListener('touchmove',e=>{if(!dockTouchStart||e.touches.length!==1)return;setDockHeight(dockTouchStart.h-(e.touches[0].clientY-dockTouchStart.y));e.preventDefault()},{passive:false});
const endDockTouch=()=>{dockTouchStart=null};dockGrabber.addEventListener('touchend',endDockTouch,{passive:true});dockGrabber.addEventListener('touchcancel',endDockTouch,{passive:true});
activatePanel('photos');
$('gridOpacity').oninput=e=>{state.gridOpacity=Number(e.target.value);$('gridOpacityLabel').textContent=state.gridOpacity+'%';render();persist()};
$('photoFit').onchange=e=>{state.photoFit=e.target.value;render();persist()};
$('template').onchange=e=>{state.template=e.target.value;render();persist()};
$('posterRatio').onchange=e=>{state.posterRatio=e.target.value;render();persist()};
$('cellRatio').onchange=e=>{state.cellRatio=e.target.value;render();persist()};
$('gridSize').oninput=e=>{state.gridSize=Number(e.target.value);$('gridSizeLabel').textContent=state.gridSize+'%';render();persist()};
['titleColor','labelColor','dateColor'].forEach(id=>$(id).oninput=e=>{state[id]=e.target.value;render();persist()});
// 直接在星期栏或日期网格上按住并单指拖动，整体移动网格；轻点仍保留日期选择/替换。
let moving=false,moveStart=null,activePointer=null,suppressGridClick=false;const moveArea=$('calendarMovable');
moveArea.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;if(e.isPrimary===false)return;const r=moveArea.getBoundingClientRect();activePointer=e.pointerId;moving=false;moveStart={x:e.clientX,y:e.clientY,w:Math.max(1,r.width),h:Math.max(1,r.height),ox:Number(state.gridX)||0,oy:Number(state.gridY)||0};},{capture:true});
document.addEventListener('pointermove',e=>{if(!moveStart||e.pointerId!==activePointer)return;const dx=e.clientX-moveStart.x,dy=e.clientY-moveStart.y;if(!moving&&Math.hypot(dx,dy)<5)return;moving=true;state.gridX=Math.max(-60,Math.min(60,moveStart.ox+dx/moveStart.w*100));state.gridY=Math.max(-60,Math.min(60,moveStart.oy+dy/moveStart.h*100));moveArea.style.setProperty('--grid-x',state.gridX+'%');moveArea.style.setProperty('--grid-y',state.gridY+'%');e.preventDefault();},{passive:false,capture:true});
const finishGridMove=e=>{if(!moveStart||e.pointerId!==activePointer)return;if(moving){suppressGridClick=true;persist();setTimeout(()=>{suppressGridClick=false},400)}moveStart=null;activePointer=null;moving=false;};document.addEventListener('pointerup',finishGridMove,true);document.addEventListener('pointercancel',finishGridMove,true);
moveArea.addEventListener('click',e=>{if(suppressGridClick){e.preventDefault();e.stopImmediatePropagation();suppressGridClick=false;}},true);
$('fontPreset').onchange=e=>{state.fontPreset=e.target.value;if(e.target.value==='custom'&&!state.fontData){alert('请先导入字体文件');state.fontPreset='Georgia,serif';e.target.value=state.fontPreset}render();persist()};$('uploadFont').onclick=()=>$('fontFile').click();$('fontFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const ext=f.name.split('.').pop().toLowerCase();if(!['ttf','otf','woff','woff2'].includes(ext)){alert('请选择 TTF、OTF、WOFF 或 WOFF2 字体文件');e.target.value='';return}try{state.fontData=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(f)});state.fontFileName=f.name;state.fontName='ImportedCalendarFont';state.fontPreset='custom';$('fontPreset').value='custom';applyFontFace();await document.fonts.load(`16px '${state.fontName}'`);$('fontStatus').textContent='已导入：'+f.name;render();persist()}catch(err){alert('字体导入失败，请换一个字体文件重试。')}e.target.value=''};$('removeFont').onclick=()=>{state.fontData=null;state.fontFileName='';state.fontPreset='Georgia,serif';$('fontPreset').value=state.fontPreset;applyFontFace();$('fontStatus').textContent='已移除自定义字体。';render();persist()};['titleSize','labelSize','dateSize'].forEach(k=>$(k).oninput=e=>{state[k]=Number(e.target.value);$(k+'Label').textContent=state[k]+' px';render();persist()});
$('clearMonth').onclick=()=>{if(!confirm('清空当前月份的所有照片？'))return;const {y,m}=current();const prefix=`${y}-${String(m+1).padStart(2,'0')}-`;Object.keys(state.photos).filter(k=>k.startsWith(prefix)).forEach(k=>delete state.photos[k]);render();persist()};
$('resetAll').onclick=()=>{if(!confirm('确定重置全部内容？此操作无法撤销。'))return;state={photos:{},photoOffsets:{},photoScales:{},weekdays:['mon','tue','wed','thu','fri','sat','sun'],background:null,bgOpacity:100,bgFit:'cover',bgScale:1,bgOffset:{x:0,y:0},canvasColor:'#aaaaaa',gridOpacity:100,photoFit:'cover',title:'july recap',template:'classic',posterRatio:'4/5',cellRatio:'1/1',gridSize:58,gridX:0,gridY:0,titleColor:'#ffffff',labelColor:'#ffffff',dateColor:'#ffffff',fontPreset:'Georgia,serif',fontData:null,fontName:'ImportedCalendarFont',titleSize:25,labelSize:14,dateSize:16};selected=null;$('selectedDate').textContent='尚未选择日期';applySettings();render();persist()};
function imageFrom(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function drawCover(ctx,img,x,y,w,h,fit,offset={x:0,y:0},zoom=1){const base=fit==='contain'?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height),s=base*zoom,dw=img.width*s,dh=img.height*s;if(fit==='contain'||zoom<1){const dx=x+(w-dw)/2+(offset.x||0)*w/200,dy=y+(h-dh)/2+(offset.y||0)*h/200;ctx.drawImage(img,dx,dy,dw,dh)}else{const sw=w/s,sh=h/s,extraX=img.width-sw,extraY=img.height-sh,sx=extraX*(.5+(offset.x||0)/200),sy=extraY*(.5+(offset.y||0)/200);ctx.drawImage(img,Math.max(0,Math.min(extraX,sx)),Math.max(0,Math.min(extraY,sy)),sw,sh,x,y,w,h)}}
$('export').onclick=async()=>{
const btn=$('export'),format=$('exportFormat').value;btn.disabled=true;btn.textContent='正在生成…';
try{
const {y,m}=current(),total=new Date(y,m+1,0).getDate(),first=(new Date(y,m,1).getDay()+6)%7,rows=Math.ceil((first+total)/7);
const W=2000,ratio=(state.posterRatio||'4/5').split('/').map(Number),H=Math.round(W/(ratio[0]/ratio[1])),gridW=W*.92*((state.gridSize||58)/58),cellW=gridW/7,cellRatio=(state.cellRatio||'1/1').split('/').map(Number),cellH=cellW/(cellRatio[0]/cellRatio[1]),gridH=cellH*rows,gridOffsetX=gridW*(state.gridX||0)/100,gridOffsetY=gridH*(state.gridY||0)/100,top=Math.round(H*.245)+gridOffsetY,c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
ctx.fillStyle=state.canvasColor||'#aaaaaa';ctx.fillRect(0,0,W,H);
if(state.background){const bg=await imageFrom(state.background);ctx.save();ctx.globalAlpha=(state.bgOpacity??100)/100;drawCover(ctx,bg,0,0,W,H,state.bgFit||'cover',state.bgOffset||{x:0,y:0},Math.max(.01,Math.min(4,Number(state.bgScale)||1)));ctx.restore()}
const font=activeFont();if(state.fontData)await document.fonts.load(`42px '${state.fontName||'ImportedCalendarFont'}'`);ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='#3338';ctx.shadowBlur=5;ctx.fillStyle=state.titleColor||'#fff';ctx.font=`${Math.round((state.titleSize||25)*1.68)}px ${font}`;ctx.fillText(state.title,W/2,Math.round(H*.105));
ctx.fillStyle=state.labelColor||'#fff';ctx.font=`${Math.round((state.labelSize||14)*1.5)}px ${font}`;(state.weekdays||['mon','tue','wed','thu','fri','sat','sun']).forEach((v,i)=>ctx.fillText(v,(i+.5)*cellW+W*.04+gridOffsetX,Math.round(H*.205)+gridOffsetY));ctx.shadowBlur=0;
for(let i=0;i<rows*7;i++){const d=i-first+1,x=W*.04+(i%7)*cellW+gridOffsetX,yy=top+Math.floor(i/7)*cellH;
if(d>=1&&d<=total){const k=dateKey(y,m,d);if(state.photos[k]){const im=await imageFrom(state.photos[k]);ctx.save();ctx.beginPath();ctx.rect(x,yy,cellW,cellH);ctx.clip();drawCover(ctx,im,x,yy,cellW,cellH,state.photoFit,state.photoOffsets?.[k]||{x:0,y:0},state.photoScales?.[k]||1);ctx.restore()}
ctx.fillStyle=state.dateColor||'#fff';ctx.textAlign='left';ctx.font=`${Math.round((state.dateSize||16)*1.7)}px ${font}`;ctx.shadowColor='#222';ctx.shadowBlur=5;ctx.fillText(d,x+13,yy+36);ctx.shadowBlur=0}
ctx.strokeStyle=`rgba(255,255,255,${state.gridOpacity/100})`;ctx.lineWidth=1.5;ctx.strokeRect(x,yy,cellW,cellH)}
const mime=format==='jpg'?'image/jpeg':'image/png',ext=format==='jpg'?'jpg':'png',filename=`${y}-${String(m+1).padStart(2,'0')}-recap.${ext}`;
const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('图片生成失败')),mime,format==='jpg'?.94:undefined));
const file=new File([blob],filename,{type:mime});
// iPhone/iPad PWA：通过系统分享面板交给“照片”App；用户选择“存储图像”完成保存。
if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
  await navigator.share({files:[file],title:'月历照片编辑器导出'});
}else{
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  if(/iPhone|iPad|iPod/i.test(navigator.userAgent))alert('当前环境未提供系统分享功能，已尝试下载文件。请使用 Safari 打开应用后再导出，并在分享面板中选择“存储图像”保存到照片。');
}
}catch(e){if(e.name!=='AbortError')alert('导出失败：'+(e.message||'请稍后重试。'))}finally{btn.disabled=false;btn.textContent='导出到相册 / 分享 ↓'}
};
load();
if ('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')) {
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('离线缓存注册失败',err)));
}
})();
