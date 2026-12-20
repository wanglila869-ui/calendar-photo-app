
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DB='calendar-recap-local-v1', STORE='projects';
let state={photos:{},photoOffsets:{},photoScales:{},weekdays:['mon','tue','wed','thu','fri','sat','sun'],background:null,bgOpacity:100,bgMask:0,bgFit:'cover',bgScale:1,bgOffset:{x:0,y:0},canvasColor:'#aaaaaa',gridOpacity:100,gridLineWidth:1,photoFit:'cover',title:'july recap',template:'classic',posterRatio:'4/5',cellRatio:'1/1',gridSize:58,gridPinchScale:1,gridX:0,gridY:0,titleX:0,titleY:0,titleColor:'#ffffff',labelColor:'#ffffff',dateColor:'#ffffff',fontPreset:'Georgia,serif',fontData:null,fontName:'ImportedCalendarFont',titleSize:25,labelSize:14,dateSize:16,paperWidth:90,paperHeight:75,paperX:0,paperY:0,paperNumber:'',paperNumberColor:'#171613',paperNumberSize:32,paperMonthName:'',paperMonthNameColor:'#171613',paperMonthNameSize:16,dateLabels:{}};
let selected=null,db=null,saveTimer=null;
let historyUndo=[],historyRedo=[],historyBaseline=null,historyTimer=null,historySuspend=false;
const HISTORY_LIMIT=35;
function cloneState(){return {...state,photos:{...(state.photos||{})},photoOffsets:{...(state.photoOffsets||{})},photoScales:{...(state.photoScales||{})},weekdays:[...(state.weekdays||[])],bgOffset:{...(state.bgOffset||{})},dateLabels:{...(state.dateLabels||{})}}}
function historyChanged(a,b){try{return JSON.stringify(a)!==JSON.stringify(b)}catch(_){return true}}
function updateHistoryButtons(){const u=$('undoAction'),r=$('redoAction');if(u)u.disabled=historyUndo.length===0;if(r)r.disabled=historyRedo.length===0}
function scheduleHistory(){if(historySuspend)return;clearTimeout(historyTimer);historyTimer=setTimeout(()=>{const now=cloneState();if(historyBaseline&&historyChanged(historyBaseline,now)){historyUndo.push(historyBaseline);if(historyUndo.length>HISTORY_LIMIT)historyUndo.shift();historyRedo=[];historyBaseline=now;updateHistoryButtons()}},450)}
function applyHistorySnapshot(snapshot){state={...snapshot};applySettings();render();updatePhotoControls();historyBaseline=cloneState();updateHistoryButtons();historySuspend=true;persist();historySuspend=false}
function undoEdit(){clearTimeout(historyTimer);const now=cloneState();if(historyBaseline&&historyChanged(historyBaseline,now)){historyUndo.push(historyBaseline);historyBaseline=now;}if(!historyUndo.length){updateHistoryButtons();return}historyRedo.push(now);const previous=historyUndo.pop();applyHistorySnapshot(previous)}
function redoEdit(){clearTimeout(historyTimer);if(!historyRedo.length)return;const now=cloneState();historyUndo.push(now);if(historyUndo.length>HISTORY_LIMIT)historyUndo.shift();const next=historyRedo.pop();applyHistorySnapshot(next)}

const month=$('month');
names.forEach((n,i)=>{const o=document.createElement('option');o.value=i;o.textContent=n;month.append(o)});
month.value=6;
const yearSelect=$('year');
for(let y=1900;y<=2100;y++){const option=document.createElement('option');option.value=String(y);option.textContent=String(y);yearSelect.append(option)}
yearSelect.value='2026';
function dateKey(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function current(){const y=Number(yearSelect.value)||2026;return {y:Math.max(1900,Math.min(2100,y)),m:Number(month.value)}}
function setStatus(s){$('saveState').textContent=s}
function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){resolve(null);return}const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function load(){try{db=await openDB();if(db){const value=await new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).get('main');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});if(value){state={...state,...value};if(value.bgMask===undefined)state.bgMask=100-(value.bgOpacity??100)}}}catch(e){console.warn(e)}historyBaseline=cloneState();historyUndo=[];historyRedo=[];updateHistoryButtons();applySettings();render();setStatus('本地自动保存已开启')}
function persist(){scheduleHistory();setStatus('正在保存…');clearTimeout(saveTimer);saveTimer=setTimeout(async()=>{try{if(db)await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(state,'main');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});setStatus('已保存在本地设备')}catch(e){setStatus('保存失败：请检查浏览器存储空间')}} ,250)}
$('undoAction').addEventListener('click',e=>{e.stopPropagation();undoEdit()});$('redoAction').addEventListener('click',e=>{e.stopPropagation();redoEdit()});
function applySettings(){if(state.bgMask===undefined)state.bgMask=100-(state.bgOpacity??100);$('bgScaleControl').value=state.bgScale??1;$('bgScaleLabel').textContent=Math.round((state.bgScale??1)*100)+'%';$('bgOpacity').value=state.bgMask;$('bgOpacityLabel').textContent=state.bgMask<0?`白色遮罩 ${Math.abs(state.bgMask)}%`:state.bgMask>0?`黑色遮罩 ${state.bgMask}%`:'无遮罩';$('bgFit').value=state.bgFit;$('gridOpacity').value=state.gridOpacity;$('gridOpacityLabel').textContent=state.gridOpacity+'%';$('gridLineWidth').value=state.gridLineWidth??1;$('gridLineWidthLabel').textContent=(state.gridLineWidth??1)+' px';$('photoFit').value=state.photoFit;$('titleInput').value=state.title;$('template').value=state.template||'classic';syncTemplateGallery();$('posterRatio').value=state.posterRatio||'4/5';$('cellRatio').value=state.cellRatio||'1/1';$('gridSize').value=state.gridSize||58;$('gridSizeLabel').textContent=(state.gridSize||58)+'%';$('titleColor').value=state.titleColor||'#ffffff';$('labelColor').value=state.labelColor||'#ffffff';$('dateColor').value=state.dateColor||'#ffffff';$('fontPreset').value=state.fontData?'custom':(state.fontPreset||'Georgia,serif');['titleSize','labelSize','dateSize'].forEach(k=>{$(k).value=state[k]||({titleSize:25,labelSize:14,dateSize:16}[k]);$(k+'Label').textContent=$(k).value+' px'});$('paperWidth').value=state.paperWidth??90;$('paperWidthLabel').textContent=(state.paperWidth??90)+'%';$('paperHeight').value=state.paperHeight??75;$('paperHeightLabel').textContent=(state.paperHeight??75)+'%';$('paperNumberInput').value=state.paperNumber??'';$('paperNumberColor').value=state.paperNumberColor||'#171613';$('paperNumberSize').value=state.paperNumberSize??32;$('paperNumberSizeLabel').textContent=(state.paperNumberSize??32)+' px';$('paperMonthNameInput').value=state.paperMonthName??'';$('paperMonthNameColor').value=state.paperMonthNameColor||'#171613';$('paperMonthNameSize').value=state.paperMonthNameSize??16;$('paperMonthNameSizeLabel').textContent=(state.paperMonthNameSize??16)+' px';$('fontStatus').textContent=state.fontData?'已导入：'+(state.fontFileName||'自定义字体'):'可导入你已下载且允许个人使用的字体文件。';applyFontFace()}
function applyFontFace(){let style=document.getElementById('customFontStyle');if(!style){style=document.createElement('style');style.id='customFontStyle';document.head.append(style)}style.textContent=state.fontData?`@font-face{font-family:'${state.fontName||'ImportedCalendarFont'}';src:url("${state.fontData}");font-display:swap}`:''}
function activeFont(){return state.fontData&&state.fontPreset==='custom'?`'${state.fontName||'ImportedCalendarFont'}'`: (state.fontPreset||'Georgia,serif')}
function updatePhotoControls(){
 const box=$('photoAdjust'); if(!selected||!state.photos[selected]){box.hidden=true;return}
 box.hidden=false;const zoom=Number(state.photoScales?.[selected]??1),off=state.photoOffsets?.[selected]||{x:0,y:0};
 $('photoZoom').value=zoom;$('photoZoomLabel').textContent=Math.round(zoom*100)+'%';
 $('photoOffsetX').value=off.x||0;$('photoOffsetXLabel').textContent=String(Math.round(off.x||0));
 $('photoOffsetY').value=off.y||0;$('photoOffsetYLabel').textContent=String(Math.round(off.y||0));
}
function syncTitlePlacement(){
 const title=$('posterTitle'),heading=$('paperHeading'),content=document.querySelector('.poster-content'),grid=$('calendarMovable'),isPaper=(state.template||'classic')==='paper';
 if(isPaper){if(title.parentElement!==heading)heading.insertBefore(title,$('paperMonthName'));}
 else{if(title.parentElement!==content)content.insertBefore(title,grid);}
 heading.hidden=!isPaper;
}
function render(){
const {y,m}=current();if(y<1900||y>2100)return;
const poster=$('poster');poster.style.setProperty('--poster-ratio',(state.posterRatio||'4/5').replace('/', ' / '));poster.style.setProperty('--grid-scale',String((state.gridSize||58)/58));poster.style.setProperty('--title-color',state.titleColor||'#fff');poster.style.setProperty('--label-color',state.labelColor||'#fff');poster.style.setProperty('--date-color',state.dateColor||'#fff');poster.style.setProperty('--title-font',activeFont());poster.style.setProperty('--label-font',activeFont());poster.style.setProperty('--date-font',activeFont());poster.style.setProperty('--title-size',(state.titleSize||25)+'px');poster.style.setProperty('--label-size',(state.labelSize||14)+'px');poster.style.setProperty('--date-size',(state.dateSize||16)+'px');$('calendarMovable').style.setProperty('--grid-x',(state.gridX||0)+'%');$('calendarMovable').style.setProperty('--grid-y',(state.gridY||0)+'%');$('calendarMovable').style.setProperty('--grid-pinch-scale',String(Math.max(.5,Math.min(2.5,Number(state.gridPinchScale)||1))));poster.dataset.template=state.template||'classic';syncTitlePlacement();const pw=Number(state.paperWidth??90),ph=Number(state.paperHeight??75);$('paperSheet').style.left=((100-pw)/2)+'%';$('paperSheet').style.width=pw+'%';$('paperSheet').style.right='auto';$('paperSheet').style.top='22%';$('paperSheet').style.height=ph+'%';poster.style.setProperty('--paper-left',((100-pw)/2)+'%');poster.style.setProperty('--paper-width',pw+'%');poster.style.setProperty('--paper-height',ph+'%');poster.style.setProperty('--paper-x',(Number(state.paperX)||0)+'%');poster.style.setProperty('--paper-y',(Number(state.paperY)||0)+'%');$('paperSheet').style.left=`calc(${((100-pw)/2)}% + ${(Number(state.paperX)||0)}%)`;$('paperSheet').style.top=`calc(22% + ${(Number(state.paperY)||0)}%)`;poster.style.setProperty('--paper-number-color',state.paperNumberColor||'#171613');poster.style.setProperty('--paper-number-font',activeFont());poster.style.setProperty('--paper-number-size',(state.paperNumberSize??32)+'px');poster.style.setProperty('--paper-month-name-color',state.paperMonthNameColor||'#171613');poster.style.setProperty('--paper-month-name-font',activeFont());poster.style.setProperty('--paper-month-name-size',(state.paperMonthNameSize??16)+'px');const paperMonths=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];$('paperMonthNumber').textContent=(state.paperNumber!==undefined&&state.paperNumber!==null&&String(state.paperNumber).length)?String(state.paperNumber):String(m+1).padStart(2,'0');$('paperMonthName').textContent=(state.paperMonthName!==undefined&&state.paperMonthName!==null&&String(state.paperMonthName).length)?String(state.paperMonthName):paperMonths[m];$('paperMonthName').setAttribute('contenteditable','true');$('paperMonthName').setAttribute('spellcheck','false');$('paperMonthNumber').setAttribute('contenteditable','true');$('paperMonthNumber').setAttribute('spellcheck','false');poster.style.backgroundImage='none';poster.style.backgroundColor=state.canvasColor||'#aaaaaa';const bgLayer=$('backgroundLayer');bgLayer.innerHTML='';if(state.background){const bgImg=document.createElement('img');bgImg.src=state.background;bgImg.alt='背景图片';bgImg.draggable=false;bgImg.style.objectFit=state.bgFit||'cover';bgImg.style.objectPosition='center center';bgLayer.append(bgImg)}poster.style.setProperty('--bg-zoom',String(Math.max(.01,Math.min(4,Number(state.bgScale)||1))));const mask=Number(state.bgMask)||0;poster.style.setProperty('--bg-overlay-color',mask<0?'#fff':'#000');poster.style.setProperty('--bg-overlay-opacity',String(Math.abs(mask)/100));
poster.style.setProperty('--grid-alpha',state.gridOpacity/100);poster.style.setProperty('--grid-line-width',(state.gridLineWidth??1)+'px');
$('posterTitle').textContent=state.title||' ';$('posterTitle').style.setProperty('--title-x',(Number(state.titleX)||0)+'px');$('posterTitle').style.setProperty('--title-y',(Number(state.titleY)||0)+'px');
const first=(new Date(y,m,1).getDay()+6)%7,total=new Date(y,m+1,0).getDate(),rows=Math.ceil((first+total)/7);
const weekdayEls=$('calendarMovable').querySelectorAll('.weekdays span');(state.weekdays||['mon','tue','wed','thu','fri','sat','sun']).forEach((v,i)=>{if(weekdayEls[i]){weekdayEls[i].textContent=v;weekdayEls[i].setAttribute('contenteditable','true');weekdayEls[i].setAttribute('spellcheck','false')}});const grid=$('days');grid.innerHTML='';grid.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;const cellRatio=(state.cellRatio||'1/1').split('/').map(Number);const overallGridRatio=(7*(cellRatio[0]/cellRatio[1]))/rows;grid.style.setProperty('--grid-ratio',String(overallGridRatio));
for(let i=0;i<rows*7;i++){const d=i-first+1,cell=document.createElement('div');cell.className='day';
if(d<1||d>total){cell.classList.add('empty');grid.append(cell);continue}
const k=dateKey(y,m,d);if(selected===k)cell.classList.add('selected');
if(state.photos[k]){const img=document.createElement('img');img.src=state.photos[k];img.alt=`${d}日照片`;img.draggable=false;img.style.objectFit=state.photoFit;img.style.objectPosition='center center';const off=state.photoOffsets?.[k]||{x:0,y:0};const ox=Math.max(-50,Math.min(50,Number(off.x)||0)),oy=Math.max(-50,Math.min(50,Number(off.y)||0));const zoom=Number(state.photoScales?.[k]??1);img.style.setProperty('--photo-zoom',zoom);img.style.setProperty('--photo-pan-x',`${-ox*(zoom-1)}%`);img.style.setProperty('--photo-pan-y',`${-oy*(zoom-1)}%`);cell.append(img)}
const number=document.createElement('span');number.className='number';number.textContent=d;cell.append(number);
if(!state.photos[k]){const hint=document.createElement('span');hint.className='hint';hint.textContent='＋ 添加照片';cell.append(hint)}
cell.setAttribute('role','button');cell.setAttribute('tabindex','0');cell.setAttribute('aria-label',`${d}日，选择照片`);
const choose=()=>{selected=k;$('selectedDate').textContent=`${y}年${m+1}月${d}日`;document.querySelectorAll('.day.selected').forEach(el=>el.classList.remove('selected'));cell.classList.add('selected');$('backgroundActions').hidden=true;if(state.photos[k]){$('photoActionTitle').textContent=`${m+1}月${d}日照片`;$('photoActions').hidden=false;updatePhotoControls()}else{$('photoActions').hidden=true;render();$('photoFile').click()}};
cell.addEventListener('click',choose);cell.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});
grid.append(cell)}
updatePhotoControls();
}
function readImage(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/')){reject(new Error('请选择图片文件'));return}const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)})}
$('uploadBg').onclick=()=>$('bgFile').click();
$('bgFile').onchange=async e=>{try{if(!e.target.files[0])return;state.background=await readImage(e.target.files[0]);state.bgScale=1;state.bgOffset={x:0,y:0};render();applySettings();persist()}catch(err){alert(err.message)}e.target.value=''};
$('removeBg').onclick=()=>{state.background=null;state.bgOpacity=100;state.bgMask=0;state.bgScale=1;state.bgOffset={x:0,y:0};applySettings();render();persist()};
$('bgActionReplace').onclick=()=>{$('backgroundActions').hidden=true;$('bgFile').click()};
$('bgActionAdjust').onclick=()=>{$('backgroundActions').hidden=true;if(!state.background){alert('请先上传背景图片');return}activatePanel('background');const panel=document.querySelector('.sidebar .panel[data-category="background"]');const control=$('bgOpacity');if(panel&&control){panel.scrollTo({top:Math.max(0,control.offsetTop-panel.offsetTop-24),behavior:'smooth'});}};
$('bgActionRemove').onclick=()=>{$('backgroundActions').hidden=true;$('removeBg').click()};
$('bgActionCancel').onclick=()=>{$('backgroundActions').hidden=true};
$('photoActionReplace').onclick=()=>{$('photoActions').hidden=true;$('photoFile').click()};
$('photoActionCrop').onclick=()=>{ $('photoActions').hidden=true; activatePanel('photos'); updatePhotoControls(); const adjust=$('photoAdjust'),panel=document.querySelector('.sidebar .panel[data-category="photos"]'); if(adjust&&panel){adjust.hidden=false; const top=adjust.offsetTop-panel.offsetTop-8; if(panel.scrollHeight>panel.clientHeight)panel.scrollTo({top:Math.max(0,top),behavior:'smooth'}); adjust.scrollIntoView({behavior:'smooth',block:'nearest'}); } };
$('photoActionRemove').onclick=()=>{$('photoActions').hidden=true;$('removePhoto').click()};
$('photoActionCancel').onclick=()=>{$('photoActions').hidden=true};
document.addEventListener('click',e=>{if(!e.target.closest('#backgroundActions')&&!e.target.closest('#poster'))$('backgroundActions').hidden=true;if(!e.target.closest('#photoActions')&&!e.target.closest('#poster'))$('photoActions').hidden=true});
function maskText(v){return v<0?`白色遮罩 ${Math.abs(v)}%`:v>0?`黑色遮罩 ${v}%`:'无遮罩'}
function syncMaskUI(){const v=Number(state.bgMask)||0;$('bgOpacity').value=v;$('bgOpacityLabel').textContent=maskText(v)}
function setMaskValue(v){state.bgMask=Math.max(-100,Math.min(100,Number(v)||0));syncMaskUI();render();persist()}
$('bgOpacity').addEventListener('input',e=>setMaskValue(e.target.value));
$('bgFit').onchange=e=>{state.bgFit=e.target.value;render();persist()};
$('bgScaleControl').oninput=e=>{state.bgScale=Math.max(.01,Number(e.target.value));$('bgScaleLabel').textContent=Math.round(state.bgScale*100)+'%';poster.style.setProperty('--bg-zoom',String(state.bgScale));persist()};
// 点击画布背景上传/替换；双指捏合只缩放背景图片，不改变画布比例，也不干扰日历网格操作。
const bgPointers=new Map();let bgPinchStart=null,bgGestureMoved=false,bgSuppressClick=false;
$('poster').addEventListener('pointerdown',e=>{if(e.target.closest('.calendar-movable,.poster-title,[contenteditable="true"]'))return;bgPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{$('poster').setPointerCapture(e.pointerId)}catch(_){}if(bgPointers.size===2){const pts=[...bgPointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y;bgPinchStart={distance:Math.max(1,Math.hypot(dx,dy)),scale:Number(state.bgScale)||1};bgGestureMoved=false;e.preventDefault()}},{capture:true});
$('poster').addEventListener('pointermove',e=>{if(!bgPointers.has(e.pointerId)||!bgPinchStart)return;bgPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(bgPointers.size<2)return;const pts=[...bgPointers.values()],dx=pts[0].x-pts[1].x,dy=pts[0].y-pts[1].y,dist=Math.max(1,Math.hypot(dx,dy));state.bgScale=Math.max(.01,Math.min(4,bgPinchStart.scale*dist/bgPinchStart.distance));$('poster').style.setProperty('--bg-zoom',String(state.bgScale));$('bgScaleControl').value=state.bgScale;$('bgScaleLabel').textContent=Math.round(state.bgScale*100)+'%';bgGestureMoved=true;e.preventDefault()},{capture:true,passive:false});
const finishBgGesture=e=>{if(!bgPointers.has(e.pointerId))return;bgPointers.delete(e.pointerId);if(bgPinchStart&&bgPointers.size<2){bgPinchStart=null;if(bgGestureMoved){bgSuppressClick=true;persist();setTimeout(()=>bgSuppressClick=false,450)}}};
$('poster').addEventListener('pointerup',finishBgGesture,true);$('poster').addEventListener('pointercancel',finishBgGesture,true);
// iOS Safari/PWA 兼容：阻止预览画布内的双指手势触发网页视口缩放；只在背景区域由上方 pointer 手势更新背景比例。
$('poster').addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false,capture:true});
$('poster').addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});$('poster').addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
$('poster').addEventListener('click',e=>{if(e.target.closest('.history-controls,.calendar-movable,.poster-title,[contenteditable="true"]')||e.target.closest('#backgroundActions')||e.target.closest('#photoActions'))return;if(bgSuppressClick){e.preventDefault();e.stopImmediatePropagation();bgSuppressClick=false;return}if(state.background){$('backgroundActions').hidden=false}else{$('bgFile').click()}},true);
$('uploadPhoto').onclick=()=>{if(!selected){alert('请先点击日历中的一个日期方格');return}$('photoFile').click()};
$('photoFile').onchange=async e=>{try{if(!selected)throw new Error('请先选择日期');state.photos[selected]=await readImage(e.target.files[0]);render();persist()}catch(err){if(err.message)alert(err.message)}e.target.value=''};
$('removePhoto').onclick=()=>{if(!selected){alert('请先选择日期');return}delete state.photos[selected];render();persist()};
function updateSelectedPhoto(){if(!selected||!state.photos[selected])return;state.photoScales=state.photoScales||{};state.photoOffsets=state.photoOffsets||{};const ox=Number($('photoOffsetX').value),oy=Number($('photoOffsetY').value);let zoom=Number($('photoZoom').value);if((ox!==0||oy!==0)&&zoom<1.2){zoom=1.2;$('photoZoom').value='1.2'}state.photoScales[selected]=zoom;state.photoOffsets[selected]={x:ox,y:oy};$('photoZoomLabel').textContent=Math.round(zoom*100)+'%';$('photoOffsetXLabel').textContent=$('photoOffsetX').value;$('photoOffsetYLabel').textContent=$('photoOffsetY').value;render();persist()}
['photoZoom','photoOffsetX','photoOffsetY'].forEach(id=>$(id).addEventListener('input',updateSelectedPhoto));
$('resetPhotoAdjust').onclick=()=>{if(!selected)return;delete state.photoScales[selected];delete state.photoOffsets[selected];render();persist()};
$('month').onchange=()=>{selected=null;$('selectedDate').textContent='尚未选择日期';render()};
$('year').onchange=()=>{selected=null;$('selectedDate').textContent='尚未选择日期';render()};
$('paperWidth').oninput=e=>{state.paperWidth=Number(e.target.value);$('paperWidthLabel').textContent=state.paperWidth+'%';render();persist()};
$('paperHeight').oninput=e=>{state.paperHeight=Number(e.target.value);$('paperHeightLabel').textContent=state.paperHeight+'%';render();persist()};
// 纸张月历：拖动纸张露出的边缘即可移动整张纸及其内部内容。
const paperSheetEl=$('paperSheet');let paperDrag=null;
paperSheetEl.addEventListener('pointerdown',e=>{if((state.template||'classic')!=='paper'||(e.button!==undefined&&e.button!==0))return;const pr=$('poster').getBoundingClientRect();paperDrag={id:e.pointerId,startX:e.clientX,startY:e.clientY,posterW:Math.max(1,pr.width),posterH:Math.max(1,pr.height),originX:Number(state.paperX)||0,originY:Number(state.paperY)||0,moved:false};try{paperSheetEl.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();});
paperSheetEl.addEventListener('pointermove',e=>{if(!paperDrag||e.pointerId!==paperDrag.id)return;const pw=Number(state.paperWidth??90),ph=Number(state.paperHeight??75),dx=(e.clientX-paperDrag.startX)/paperDrag.posterW*100,dy=(e.clientY-paperDrag.startY)/paperDrag.posterH*100;state.paperX=Math.max(-((100-pw)/2),Math.min((100-pw)/2,paperDrag.originX+dx));state.paperY=Math.max(0-22,Math.min(100-22-ph,paperDrag.originY+dy));if(Math.hypot(dx,dy)>0.3)paperDrag.moved=true;$('poster').style.setProperty('--paper-x',state.paperX+'%');$('poster').style.setProperty('--paper-y',state.paperY+'%');paperSheetEl.style.left=`calc(${((100-pw)/2)}% + ${state.paperX}%)`;paperSheetEl.style.top=`calc(22% + ${state.paperY}%)`;e.preventDefault();});
const finishPaperDrag=e=>{if(!paperDrag||e.pointerId!==paperDrag.id)return;if(paperDrag.moved)persist();paperDrag=null;};paperSheetEl.addEventListener('pointerup',finishPaperDrag);paperSheetEl.addEventListener('pointercancel',finishPaperDrag);
$('paperNumberInput').oninput=e=>{state.paperNumber=e.target.value;render();persist()};
$('paperNumberColor').oninput=e=>{state.paperNumberColor=e.target.value;render();persist()};
$('paperNumberSize').oninput=e=>{state.paperNumberSize=Number(e.target.value);$('paperNumberSizeLabel').textContent=state.paperNumberSize+' px';render();persist()};$('paperMonthNameInput').oninput=e=>{state.paperMonthName=e.target.value;render();persist()};$('paperMonthNameColor').oninput=e=>{state.paperMonthNameColor=e.target.value;render();persist()};$('paperMonthNameSize').oninput=e=>{state.paperMonthNameSize=Number(e.target.value);$('paperMonthNameSizeLabel').textContent=state.paperMonthNameSize+' px';render();persist()};
$('titleInput').oninput=e=>{state.title=e.target.value;render();persist()};
// 编辑状态只放大当前文字目标，不缩放页面视口；失焦后立即恢复原始排版，页面仍可由用户手动捏合缩放。
document.addEventListener('focusin',e=>{if(e.target.matches('.poster-title[contenteditable="true"],.weekdays span[contenteditable="true"]'))document.body.classList.add('calendar-text-editing')});
document.addEventListener('focusout',e=>{if(e.target.matches('.poster-title[contenteditable="true"],.weekdays span[contenteditable="true"]'))requestAnimationFrame(()=>{if(!document.activeElement?.matches('.poster-title[contenteditable="true"],.weekdays span[contenteditable="true"]'))document.body.classList.remove('calendar-text-editing')})});
$('posterTitle').setAttribute('contenteditable','true');$('posterTitle').setAttribute('spellcheck','false');$('posterTitle').addEventListener('input',()=>{$('titleInput').value=$('posterTitle').textContent;state.title=$('posterTitle').textContent;persist()});$('posterTitle').addEventListener('blur',()=>{state.title=$('posterTitle').textContent;$('titleInput').value=state.title;persist()});
document.querySelectorAll('.weekdays span').forEach((el,i)=>{el.addEventListener('input',()=>{state.weekdays=Array.from(document.querySelectorAll('.weekdays span')).map(x=>x.textContent);persist()});el.addEventListener('click',e=>e.stopPropagation())});
$('paperMonthNumber').addEventListener('input',()=>{state.paperNumber=$('paperMonthNumber').textContent; $('paperNumberInput').value=state.paperNumber;persist()});$('paperMonthName').addEventListener('input',()=>{state.paperMonthName=$('paperMonthName').textContent;$('paperMonthNameInput').value=state.paperMonthName;persist()});['paperMonthNumber','paperMonthName'].forEach(id=>$(id).addEventListener('click',e=>e.stopPropagation()));
$('posterTitle').addEventListener('click',e=>e.stopPropagation());
// 手机端底部分类工具栏：图片预览保持固定，切换分类时只更换下方设置面板。
const mobileTabs=$('mobileTabs');
// 手机端将每个功能分类拆成横向分页：按 layout-group / h3 标题分组，左右滑动切换设置页。
function buildPanelSwipe(panel){
 if(panel.dataset.swipeBuilt==='1')return;
 const title=panel.querySelector(':scope > h2');if(!title)return;
 const nodes=Array.from(panel.children).filter(n=>n!==title);
 const track=document.createElement('div');track.className='panel-track';
 let current=null;
 const startSlide=()=>{current=document.createElement('div');current.className='panel-slide';track.appendChild(current);};
 nodes.forEach(node=>{
   if(panel.dataset.category==='font'&&node.classList?.contains('text-page')){current=null;const slide=document.createElement('div');slide.className='panel-slide';slide.appendChild(node);track.appendChild(slide);return;}
   const isGroup=node.classList?.contains('layout-group');
   const isHeading=node.tagName==='H3';
   if(isGroup){current=null;const slide=document.createElement('div');slide.className='panel-slide';slide.appendChild(node);track.appendChild(slide);return;}
   if(isHeading){startSlide();current.appendChild(node);return;}
   if(!current)startSlide();
   current.appendChild(node);
 });
 const hint=document.createElement('div');hint.className='panel-swipe-hint';
 const update=()=>{const total=track.children.length;const index=Math.min(total,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))+1);hint.textContent=total>1?`← 左右滑动查看更多 · ${index} / ${total} →`:'当前功能';};
 track.addEventListener('scroll',update,{passive:true});
 panel.append(title,hint,track);panel.dataset.swipeBuilt='1';requestAnimationFrame(update);
}
if(window.matchMedia('(max-width: 850px)').matches)document.querySelectorAll('.sidebar .panel').forEach(buildPanelSwipe);
function activatePanel(name,expand=true){document.querySelectorAll('.sidebar .panel').forEach(panel=>panel.classList.toggle('active',panel.dataset.category===name));mobileTabs.querySelectorAll('button').forEach(tab=>tab.classList.toggle('active',tab.dataset.panel===name));if(expand){document.querySelector('.app')?.classList.add('editing-expanded');setDockHeight(Math.min(window.innerHeight*.46,window.innerHeight-210));}}
mobileTabs.querySelectorAll('button').forEach(tab=>tab.addEventListener('click',()=>activatePanel(tab.dataset.panel,true)));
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
activatePanel('photos',false);
$('gridLineWidth').oninput=e=>{state.gridLineWidth=Number(e.target.value);$('gridLineWidthLabel').textContent=state.gridLineWidth+' px';render();persist()};
$('gridOpacity').oninput=e=>{state.gridOpacity=Number(e.target.value);$('gridOpacityLabel').textContent=state.gridOpacity+'%';render();persist()};
$('photoFit').onchange=e=>{state.photoFit=e.target.value;render();persist()};
$('template').onchange=e=>{state.template=e.target.value;render();persist()};
function syncTemplateGallery(){const isPaper=(state.template||'classic')==='paper';document.querySelectorAll('[data-template-choice]').forEach(card=>card.classList.toggle('active',card.dataset.templateChoice===(state.template||'classic')));['paperSizeControls','paperMonthNameControls'].forEach(id=>{const el=$(id);el.hidden=!isPaper;if(isPaper)el.style.removeProperty('display');else el.style.setProperty('display','none','important')})}
document.querySelectorAll('[data-template-choice]').forEach(card=>card.addEventListener('click',()=>{$('template').value=card.dataset.templateChoice;$('template').dispatchEvent(new Event('change',{bubbles:true}));syncTemplateGallery()}));
syncTemplateGallery();
$('posterRatio').onchange=e=>{state.posterRatio=e.target.value;render();persist()};
$('cellRatio').onchange=e=>{state.cellRatio=e.target.value;render();persist()};
$('gridSize').oninput=e=>{state.gridSize=Number(e.target.value);$('gridSizeLabel').textContent=state.gridSize+'%';render();persist()};
['titleColor','labelColor','dateColor'].forEach(id=>$(id).oninput=e=>{state[id]=e.target.value;render();persist()});
// 标题可独立拖动；标题与日历网格移动时，靠近画布水平/垂直中心自动吸附。
const posterEl=$('poster'),guides=$('snapGuides');
function showSnapGuides(x,y){guides.classList.toggle('active',!!(x||y));guides.querySelector('.vertical').style.display=x?'block':'none';guides.querySelector('.horizontal').style.display=y?'block':'none'}
let moving=false,moveStart=null,activePointer=null,suppressGridClick=false;const moveArea=$('calendarMovable');
moveArea.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;if(e.isPrimary===false)return;if(e.target.closest('.day img'))return;const r=moveArea.getBoundingClientRect();activePointer=e.pointerId;moving=false;moveStart={x:e.clientX,y:e.clientY,w:Math.max(1,r.width),h:Math.max(1,r.height),ox:Number(state.gridX)||0,oy:Number(state.gridY)||0};},{capture:true});
document.addEventListener('pointermove',e=>{if(!moveStart||e.pointerId!==activePointer)return;const dx=e.clientX-moveStart.x,dy=e.clientY-moveStart.y;if(!moving&&Math.hypot(dx,dy)<5)return;moving=true;state.gridX=Math.max(-60,Math.min(60,moveStart.ox+dx/moveStart.w*100));state.gridY=Math.max(-60,Math.min(60,moveStart.oy+dy/moveStart.h*100));moveArea.style.setProperty('--grid-x',state.gridX+'%');moveArea.style.setProperty('--grid-y',state.gridY+'%');let r=moveArea.getBoundingClientRect(),pr=posterEl.getBoundingClientRect(),sx=false,sy=false;const snapX=pr.left+pr.width/2-(r.left+r.width/2),snapY=pr.top+pr.height/2-(r.top+r.height/2);if(Math.abs(snapX)<11){state.gridX+=snapX/r.width*100; sx=true}if(Math.abs(snapY)<11){state.gridY+=snapY/r.height*100; sy=true}moveArea.style.setProperty('--grid-x',state.gridX+'%');moveArea.style.setProperty('--grid-y',state.gridY+'%');showSnapGuides(sx,sy);e.preventDefault();},{passive:false,capture:true});
const finishGridMove=e=>{if(!moveStart||e.pointerId!==activePointer)return;if(moving){suppressGridClick=true;persist();setTimeout(()=>{suppressGridClick=false},400)}moveStart=null;activePointer=null;moving=false;showSnapGuides(false,false);};document.addEventListener('pointerup',finishGridMove,true);document.addEventListener('pointercancel',finishGridMove,true);
moveArea.addEventListener('click',e=>{if(suppressGridClick){e.preventDefault();e.stopImmediatePropagation();suppressGridClick=false;}},true);
// 双指捏合缩放日历网格：只改变网格自身比例，不影响背景、照片或页面视口。
const gridPointers=new Map();let gridPinchStart=null,gridPinchChanged=false;
const gridDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
moveArea.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse')return;
 gridPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(gridPointers.size===2){
  moveStart=null;activePointer=null;moving=false;showSnapGuides(false,false);
  const pts=[...gridPointers.values()];gridPinchStart={distance:Math.max(1,gridDistance(pts[0],pts[1])),scale:Math.max(.5,Math.min(2.5,Number(state.gridPinchScale)||1))};gridPinchChanged=false;
  e.preventDefault();
 }
},{capture:true,passive:false});
document.addEventListener('pointermove',e=>{
 if(!gridPointers.has(e.pointerId))return;
 gridPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(gridPinchStart&&gridPointers.size>=2){const pts=[...gridPointers.values()].slice(0,2);const next=Math.max(.5,Math.min(2.5,gridPinchStart.scale*gridDistance(pts[0],pts[1])/gridPinchStart.distance));state.gridPinchScale=next;moveArea.style.setProperty('--grid-pinch-scale',String(next));gridPinchChanged=true;e.preventDefault();}
},{capture:true,passive:false});
const endGridPinch=e=>{
 if(!gridPointers.has(e.pointerId))return;gridPointers.delete(e.pointerId);
 if(gridPinchStart&&gridPointers.size<2){gridPinchStart=null;if(gridPinchChanged){suppressGridClick=true;persist();setTimeout(()=>{suppressGridClick=false},450)}gridPinchChanged=false;}
};
document.addEventListener('pointerup',endGridPinch,true);document.addEventListener('pointercancel',endGridPinch,true);

const titleEl=$('posterTitle');let titleDrag=null;
titleEl.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;if(e.isPrimary===false)return;const r=titleEl.getBoundingClientRect();titleDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,ox:Number(state.titleX)||0,oy:Number(state.titleY)||0,moved:false};});
document.addEventListener('pointermove',e=>{if(!titleDrag||e.pointerId!==titleDrag.id)return;const dx=e.clientX-titleDrag.x,dy=e.clientY-titleDrag.y;if(!titleDrag.moved&&Math.hypot(dx,dy)<5)return;titleDrag.moved=true;titleEl.classList.add('dragging');titleEl.setAttribute('contenteditable','false');let nx=titleDrag.ox+dx,ny=titleDrag.oy+dy;const r=titleEl.getBoundingClientRect(),pr=posterEl.getBoundingClientRect();const desiredCenterX=titleDrag.left+r.width/2+dx,desiredCenterY=titleDrag.top+r.height/2+dy;let sx=false,sy=false;const deltaX=pr.left+pr.width/2-desiredCenterX,deltaY=pr.top+pr.height/2-desiredCenterY;if(Math.abs(deltaX)<11){nx+=deltaX;sx=true}if(Math.abs(deltaY)<11){ny+=deltaY;sy=true}state.titleX=nx;state.titleY=ny;titleEl.style.setProperty('--title-x',nx+'px');titleEl.style.setProperty('--title-y',ny+'px');showSnapGuides(sx,sy);e.preventDefault();},{passive:false});
function finishTitleDrag(e){if(!titleDrag||e.pointerId!==titleDrag.id)return;const moved=titleDrag.moved;titleDrag=null;titleEl.classList.remove('dragging');titleEl.setAttribute('contenteditable','true');showSnapGuides(false,false);if(moved){persist();e.preventDefault()}}
document.addEventListener('pointerup',finishTitleDrag,true);document.addEventListener('pointercancel',finishTitleDrag,true);
$('fontPreset').onchange=e=>{state.fontPreset=e.target.value;if(e.target.value==='custom'&&!state.fontData){alert('请先导入字体文件');state.fontPreset='Georgia,serif';e.target.value=state.fontPreset}render();persist()};$('uploadFont').onclick=()=>$('fontFile').click();$('fontFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const ext=f.name.split('.').pop().toLowerCase();if(!['ttf','otf','woff','woff2'].includes(ext)){alert('请选择 TTF、OTF、WOFF 或 WOFF2 字体文件');e.target.value='';return}try{state.fontData=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(f)});state.fontFileName=f.name;state.fontName='ImportedCalendarFont';state.fontPreset='custom';$('fontPreset').value='custom';applyFontFace();await document.fonts.load(`16px '${state.fontName}'`);$('fontStatus').textContent='已导入：'+f.name;render();persist()}catch(err){alert('字体导入失败，请换一个字体文件重试。')}e.target.value=''};$('removeFont').onclick=()=>{state.fontData=null;state.fontFileName='';state.fontPreset='Georgia,serif';$('fontPreset').value=state.fontPreset;applyFontFace();$('fontStatus').textContent='已移除自定义字体。';render();persist()};['titleSize','labelSize','dateSize'].forEach(k=>$(k).oninput=e=>{state[k]=Number(e.target.value);$(k+'Label').textContent=state[k]+' px';render();persist()});
$('clearMonth').onclick=()=>{if(!confirm('清空当前月份的所有照片？'))return;const {y,m}=current();const prefix=`${y}-${String(m+1).padStart(2,'0')}-`;Object.keys(state.photos).filter(k=>k.startsWith(prefix)).forEach(k=>delete state.photos[k]);render();persist()};
function imageFrom(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function drawCover(ctx,img,x,y,w,h,fit,offset={x:0,y:0},zoom=1){const base=fit==='contain'?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height),s=base*zoom,dw=img.width*s,dh=img.height*s;if(fit==='contain'||zoom<1){const dx=x+(w-dw)/2+(offset.x||0)*w/200,dy=y+(h-dh)/2+(offset.y||0)*h/200;ctx.drawImage(img,dx,dy,dw,dh)}else{const sw=w/s,sh=h/s,extraX=img.width-sw,extraY=img.height-sh,sx=extraX*(.5+(offset.x||0)/200),sy=extraY*(.5+(offset.y||0)/200);ctx.drawImage(img,Math.max(0,Math.min(extraX,sx)),Math.max(0,Math.min(extraY,sy)),sw,sh,x,y,w,h)}}
function drawPhotoCover(ctx,img,x,y,w,h,fit,offset={x:0,y:0},zoom=1){const ox=Math.max(-50,Math.min(50,Number(offset.x)||0)),oy=Math.max(-50,Math.min(50,Number(offset.y)||0));const base=fit==='contain'?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height),s=base*zoom,dw=img.width*s,dh=img.height*s;const dx=x+(w-dw)/2-ox*(zoom-1)*w/100,dy=y+(h-dh)/2-oy*(zoom-1)*h/100;ctx.drawImage(img,dx,dy,dw,dh)}
function drawFittedImage(ctx,img,x,y,w,h,fit='cover',zoom=1,panX=0,panY=0){
 const base=fit==='contain'?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height);
 const dw=img.width*base,dh=img.height*base;
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 // Match the preview's CSS transform: translate(...) scale(...), centered at the image element.
 const tx=panX*w,ty=panY*h;
 ctx.drawImage(img,x+(w-dw*zoom)/2+tx,y+(h-dh*zoom)/2+ty,dw*zoom,dh*zoom);
 ctx.restore();
}
function drawTrackedText(ctx,text,centerX,baseline,letterSpacing=0){
 const chars=Array.from(String(text));if(!letterSpacing){ctx.fillText(text,centerX,baseline);return}
 const widths=chars.map(ch=>ctx.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0)+letterSpacing*Math.max(0,chars.length-1);let x=centerX-total/2;
 chars.forEach((ch,i)=>{ctx.fillText(ch,x+widths[i]/2,baseline);x+=widths[i]+letterSpacing});
}
$('export').onclick=async()=>{
 const btn=$('export'),format=$('exportFormat').value;btn.disabled=true;btn.textContent='正在生成…';
 try{
  // 以实际预览 DOM 的位置和尺寸为唯一排版依据，避免旧版导出使用固定百分比造成错位。
  await document.fonts.ready;
  const poster=$('poster'),pr=poster.getBoundingClientRect();
  if(!pr.width||!pr.height)throw new Error('预览画布尚未完成布局，请稍后重试');
  const W=2000,scale=W/pr.width,H=Math.round(pr.height*scale),c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
  const px=v=>v*scale,relRect=el=>{const r=el.getBoundingClientRect();return {x:px(r.left-pr.left),y:px(r.top-pr.top),w:px(r.width),h:px(r.height)}};
  ctx.fillStyle=getComputedStyle(poster).backgroundColor||state.canvasColor||'#aaaaaa';ctx.fillRect(0,0,W,H);
  if(state.background){const bg=await imageFrom(state.background);ctx.save();drawFittedImage(ctx,bg,0,0,W,H,state.bgFit||'cover',Math.max(.01,Math.min(4,Number(state.bgScale)||1)));const mask=Number(state.bgMask)||0,shadeAlpha=Math.abs(mask)/100;if(shadeAlpha>0){ctx.globalAlpha=shadeAlpha;ctx.fillStyle=mask<0?'#fff':'#000';ctx.fillRect(0,0,W,H)}ctx.restore()}
  if(state.template==='paper'){
   const sheet=relRect($('paperSheet'));ctx.save();ctx.shadowColor='rgba(0,0,0,.22)';ctx.shadowBlur=px(18);ctx.shadowOffsetY=px(7);ctx.fillStyle='#f5f1e8';ctx.fillRect(sheet.x,sheet.y,sheet.w,sheet.h);ctx.restore();
   // subtle paper grain, deterministic so repeated exports remain consistent
   ctx.save();for(let i=0;i<900;i++){const gx=sheet.x+((i*7919)%1000)/1000*sheet.w,gy=sheet.y+((i*3571)%1000)/1000*sheet.h;ctx.fillStyle=i%2?'rgba(120,105,80,.025)':'rgba(255,255,255,.12)';ctx.fillRect(gx,gy,px(.7),px(.7));}ctx.restore();
   const hr=relRect($('paperHeading')),numEl=$('paperMonthNumber'),num=numEl.textContent,monthName=$('paperMonthName').textContent,phs=getComputedStyle($('paperHeading')),nrs=getComputedStyle(numEl),nr=relRect(numEl),mrs=getComputedStyle($('paperMonthName')),mr=relRect($('paperMonthName'));ctx.save();ctx.fillStyle=nrs.color;ctx.font=`${nrs.fontWeight} ${px(parseFloat(nrs.fontSize))}px ${nrs.fontFamily}`;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(num,nr.x,nr.y+nr.h/2);ctx.fillStyle=mrs.color;ctx.font=`${mrs.fontWeight} ${px(parseFloat(mrs.fontSize))}px ${mrs.fontFamily}`;ctx.textAlign='right';ctx.fillText(monthName,mr.x+mr.w,mr.y+mr.h/2);ctx.restore();
  }
  const titleEl=$('posterTitle'),titleStyle=getComputedStyle(titleEl),tr=relRect(titleEl);
  if(state.fontData)await document.fonts.load(`${titleStyle.fontSize} ${activeFont()}`);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=titleStyle.color;ctx.font=`${titleStyle.fontWeight} ${px(parseFloat(titleStyle.fontSize))}px ${titleStyle.fontFamily}`;ctx.shadowColor='rgba(51,51,51,.22)';ctx.shadowBlur=px(5);
  const titleLine=parseFloat(titleStyle.lineHeight)||parseFloat(titleStyle.fontSize)*1.2;const titleBaseline=tr.y+(tr.h-px(titleLine))/2+px(parseFloat(titleStyle.fontSize))*.82;
  let titleText=titleEl.textContent||'';if(titleStyle.textTransform==='uppercase')titleText=titleText.toUpperCase();drawTrackedText(ctx,titleText,tr.x+tr.w/2,titleBaseline,px(parseFloat(titleStyle.letterSpacing)||0));ctx.restore();
  const weekdayEls=[...$('calendarMovable').querySelectorAll('.weekdays span')];
  weekdayEls.forEach(el=>{const r=relRect(el),st=getComputedStyle(el);ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=st.color;ctx.font=`${st.fontWeight} ${px(parseFloat(st.fontSize))}px ${st.fontFamily}`;ctx.shadowColor='rgba(51,51,51,.22)';ctx.shadowBlur=px(4);let t=el.textContent||'';if(st.textTransform==='uppercase')t=t.toUpperCase();drawTrackedText(ctx,t,r.x+r.w/2,r.y+r.h/2,px(parseFloat(st.letterSpacing)||0));ctx.restore()});
  const days=[...$('days').children];
  for(const cell of days){const r=relRect(cell);if(r.w<=0||r.h<=0)continue;const date=cell.querySelector('.number');
   if(date){const {y,m}=current(),key=dateKey(y,m,Number(date.textContent)),cellStyle=getComputedStyle(cell);ctx.fillStyle=cellStyle.backgroundColor;ctx.fillRect(r.x,r.y,r.w,r.h);
    if(state.photos[key]){const im=await imageFrom(state.photos[key]);const z=Math.max(.01,Number(state.photoScales?.[key]??1));const off=state.photoOffsets?.[key]||{x:0,y:0};const ox=Math.max(-50,Math.min(50,Number(off.x)||0)),oy=Math.max(-50,Math.min(50,Number(off.y)||0));drawFittedImage(ctx,im,r.x,r.y,r.w,r.h,state.photoFit||'cover',z,-ox*(z-1)/100,-oy*(z-1)/100)}
    // 日期数字直接读取预览中数字元素的真实位置、字体、字号和颜色。
    const dr=relRect(date),ds=getComputedStyle(date);ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=ds.color;ctx.font=`${ds.fontWeight} ${px(parseFloat(ds.fontSize))}px ${ds.fontFamily}`;ctx.shadowColor='rgba(34,34,34,.8)';ctx.shadowBlur=px(5);ctx.fillText(date.textContent,dr.x,dr.y+px(parseFloat(ds.fontSize))*.84);ctx.restore();
   }
   const cs=getComputedStyle(cell),bw=px(parseFloat(cs.borderRightWidth)||1),bh=px(parseFloat(cs.borderBottomWidth)||1);ctx.save();ctx.strokeStyle=cs.borderRightColor||`rgba(255,255,255,${state.gridOpacity/100})`;ctx.lineWidth=Math.max(.5,px(Number(state.gridLineWidth??1)));ctx.beginPath();ctx.moveTo(r.x+r.w-bw/2,r.y);ctx.lineTo(r.x+r.w-bw/2,r.y+r.h);ctx.stroke();ctx.strokeStyle=cs.borderBottomColor||`rgba(255,255,255,${state.gridOpacity/100})`;ctx.lineWidth=Math.max(.5,px(Number(state.gridLineWidth??1)));ctx.beginPath();ctx.moveTo(r.x,r.y+r.h-bh/2);ctx.lineTo(r.x+r.w,r.y+r.h-bh/2);ctx.stroke();ctx.restore();
  }
  // 补齐网格左边和上边的外框，与预览 .days 的边框一致。
  const gridRect=relRect($('days'));ctx.save();ctx.strokeStyle=state.template==='paper'?`rgba(48,45,39,${state.gridOpacity/100})`:`rgba(255,255,255,${state.gridOpacity/100})`;ctx.lineWidth=Math.max(.5,px(Number(state.gridLineWidth??1)));ctx.beginPath();ctx.moveTo(gridRect.x,gridRect.y);ctx.lineTo(gridRect.x+gridRect.w,gridRect.y);ctx.moveTo(gridRect.x,gridRect.y);ctx.lineTo(gridRect.x,gridRect.y+gridRect.h);ctx.stroke();ctx.restore();
  const {y,m}=current(),mime=format==='jpg'?'image/jpeg':'image/png',ext=format==='jpg'?'jpg':'png',filename=`${y}-${String(m+1).padStart(2,'0')}-recap.${ext}`;
  const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('图片生成失败')),mime,format==='jpg'?.94:undefined));
  const file=new File([blob],filename,{type:mime});
  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'月历照片编辑器导出'})}
  else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);if(/iPhone|iPad|iPod/i.test(navigator.userAgent))alert('当前环境未提供系统分享功能，已尝试下载文件。请使用 Safari 打开应用后再导出，并在分享面板中选择“存储图像”保存到照片。')}
 }catch(e){if(e.name!=='AbortError')alert('导出失败：'+(e.message||'请稍后重试。'))}finally{btn.disabled=false;btn.textContent='导出到相册 / 分享 ↓'}
};
load();
if ('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')) {
  // 记录进入页面时是否已有控制器：只有已有旧版本切换到新版本时才自动刷新。
  const hadController = !!navigator.serviceWorker.controller;
  let refreshedForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !refreshedForUpdate) {
      refreshedForUpdate = true;
      location.reload();
    }
  });
  const checkForAppUpdate = async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      await registration.update();
    } catch (err) {
      console.warn('应用更新检查失败，将在下次打开时重试', err);
    }
  };
  window.addEventListener('load', checkForAppUpdate, { once: true });
  // 从后台返回应用时再次检查，避免主屏幕 App 长时间停留在旧版本。
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForAppUpdate();
  });
}
})();
