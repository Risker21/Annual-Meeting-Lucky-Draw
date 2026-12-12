(function(){
'use strict';
const $=id=>document.getElementById(id),C=Lottery;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),6000);}
let mode='formal',state,phase='idle',selected=null,roundCount=1,winnerPage=0,currentRound=null,lastRaw=null,blocked=false,prefs=defaultPreferences();
function defaultPreferences(){return {music:30,fx:65,spin:78,spinStyle:'silk',muted:false,soft:matchMedia('(prefers-reduced-motion: reduce)').matches};}
const key=()=>`gold-lottery-v1-${mode}`;
function load(){const raw=localStorage.getItem(key());const next=raw?C.validate(JSON.parse(raw)):C.create(DEFAULT_PEOPLE);state=next;lastRaw=raw;blocked=false;}
function commit(next){if(blocked)throw Error('本地数据读取失败，请先恢复有效备份');C.validate(next);if(localStorage.getItem(key())!==lastRaw)throw Error('数据已在其他窗口更新，请刷新本页面后继续');const raw=JSON.stringify(next);try{localStorage.setItem(key(),raw);}catch{throw Error('无法保存结果，抽奖已停止。请检查浏览器存储空间，或导出备份。');}lastRaw=raw;state=next;}
try{const p=JSON.parse(localStorage.getItem('gold-lottery-prefs')||'null');if(p){prefs.music=Number.isFinite(p.music)?Math.min(100,Math.max(0,p.music)):30;prefs.fx=Number.isFinite(p.fx)?Math.min(100,Math.max(0,p.fx)):65;prefs.spinStyle=p.spinStyle==='paper'?'paper':'silk';prefs.spin=Number.isFinite(p.spin)?Math.min(100,Math.max(0,p.spin)):78;prefs.soft=!!p.soft;prefs.muted=!!p.muted;mode=p.mode==='demo'?'demo':'formal';}}catch{}
let startupMessage='';
try{load();}catch(e){state=C.create(DEFAULT_PEOPLE);blocked=true;startupMessage='本地记录无法读取，已锁定抽奖。请到中奖记录恢复备份。';}
const stage=new Stage($('stage'),$('confetti')),sound=new Sound();stage.setPeople(C.eligible(state));stage.soft=prefs.soft;document.body.classList.toggle('soft',prefs.soft);sound.setVolume(prefs.music/100,prefs.fx/100);sound.setSpinVolume(prefs.spin/100);sound.setSpinStyle(prefs.spinStyle);sound.spinSpeed=()=>stage.speed/2.8*(stage.soft?.12:1);let hypeBeats=0,hypeThreshold=10,hypeTimer=0,lastHypeAt=0;const hypeLines=['我中奖了？！','好运正在锁定……','大奖信号已出现！','下一位锦鲤会是谁？','心跳加速中……','幸运值正在飙升！','全场准备，一起见证！','福气正在向你靠近','好运马上到站，请注意查收','愿你成为今晚最亮的那颗星','掌声准备好，惊喜即将登场','金光一闪，好运出现','好运加载中……请稍候','今晚的幸运主角会是谁？','把好运传给身边的人','锦鲤出没，请保持微笑','好运正在穿越人海','准备接收这份新年祝福','下一秒，惊喜可能属于你','心愿已发送，幸运正在派送','新年有喜，万事皆宜','好事正在发生','全场一起倒数，迎接好运','祝你新年快乐，福气满满'];function clearHype(){clearTimeout(hypeTimer);$('hypeCard').classList.remove('show');$('hypeOverlay').classList.remove('active');stage.setHypeRect(null);}function hypeSpot(card){const width=card.offsetWidth||250,height=card.offsetHeight||112,pad=18,control=document.querySelector('.controls').getBoundingClientRect(),minY=Math.max(112,innerHeight*.16),maxY=Math.min(innerHeight*.68,control.top-height-22);if(maxY<minY)return null;const blocked=['header','.headline','.prize-heading','.orb','.controls','#winnerCards','#winnerPager'].map(s=>document.querySelector(s)).filter(el=>el&&el.getClientRects().length).map(el=>el.getBoundingClientRect());for(let i=0;i<80;i++){const left=pad+Math.random()*Math.max(1,innerWidth-width-pad*2),top=minY+Math.random()*(maxY-minY),candidate={left,top,right:left+width,bottom:top+height};if(blocked.some(r=>candidate.left<r.right+24&&candidate.right>r.left-24&&candidate.top<r.bottom+24&&candidate.bottom>r.top-24))continue;return candidate;}return null;}function showHype(){if(phase!=='running'||performance.now()-lastHypeAt<3200)return;const card=$('hypeCard');card.querySelector('strong').textContent=hypeLines[Math.floor(Math.random()*hypeLines.length)];const spot=hypeSpot(card);if(!spot)return;lastHypeAt=performance.now();card.classList.remove('show');card.style.left=spot.left+'px';card.style.top=spot.top+'px';$('hypeOverlay').classList.add('active');void card.offsetWidth;card.classList.add('show');stage.setHypeRect(spot);clearTimeout(hypeTimer);hypeTimer=setTimeout(()=>{card.classList.remove('show');setTimeout(()=>{if(!card.classList.contains('show')){$('hypeOverlay').classList.remove('active');stage.setHypeRect(null);}},380);},2100);}sound.onBeat=scene=>{stage.beat=1;if(scene==='running'&&phase==='running'&&++hypeBeats>=hypeThreshold){hypeBeats=0;hypeThreshold=8+Math.floor(Math.random()*7);showHype();}};
let hypeRunning=false;
setInterval(()=>{
 const running=phase==='running';
 if(running&&!hypeRunning)lastHypeAt=performance.now();
 if(running&&performance.now()-lastHypeAt>=5200)showHype();
 if(!running&&hypeRunning)clearHype();
 hypeRunning=running;
},300);
addEventListener('resize',clearHype);
addEventListener('scroll',clearHype);
const formation=new NameFormation($('nameFormation'));
const speedChoices=[...document.querySelectorAll('input[name="formationSpeed"]')];
const speedValues=speedChoices.map(input=>Number(input.value));
const safeSpeed=value=>speedValues.includes(Number(value))?Number(value):1;
const defaults={speed:1,showCursor:false,opening:['2027','羊年大吉'],ending:['感谢相聚','万事胜意']};
let formationPrefs=defaults,previewReturn=null,saveTimer;
function normalizeLines(value,kind){
 const lines=Array.isArray(value)?value:typeof value==='string'?value.split('\n'):[];
 const clean=lines.filter(s=>typeof s==='string').map(s=>Array.from(s.trim()).slice(0,24).join('')).filter(Boolean).slice(0,20);
 return clean.length?clean:defaults[kind];
}
try{
 const saved=JSON.parse(localStorage.getItem('gold-lottery-formation'));
 if(saved)formationPrefs={speed:safeSpeed(saved.speed),showCursor:saved.showCursor===true,opening:normalizeLines(saved.opening,'opening'),ending:normalizeLines(saved.ending,'ending')};
}catch{}
function chooseAvailablePrize(restart=false){
 const current=state.prizes.find(p=>p.id===selected);
 if(!restart&&current&&C.remaining(state,current.id)>0)return;
 const available=state.prizes.find(p=>C.remaining(state,p.id)>0)||state.prizes.find(p=>p.total===null);
 selected=(available||state.prizes[0]).id;
}
let showSession=null;
function startShowAudio(){
 const session=showSession;if(!session)return;
 const attempt=++session.attempt;
 session.muted=false;
 const offset=formation.active?formation.playhead():0;
 sound.startShow(session.scene,offset/1000).then(()=>{
  if(showSession===session&&session.attempt===attempt)syncSound();
 }).catch(()=>{
  if(showSession!==session||session.attempt!==attempt)return;
  sound.enabled=false;sound.stopScenes();syncSound();
 });
}
function readPlayback(){
 return {speed:safeSpeed(speedChoices.find(input=>input.checked)?.value),showCursor:$('formationCursor').checked};
}
function showFormation(text,kind='opening'){
 const playback=previewReturn?readPlayback():formationPrefs;
 document.documentElement.classList.toggle('hide-show-cursor',!playback.showCursor);
 clearHype();stage.suspended=true;document.body.classList.remove('stage-return');document.body.classList.add('forming');
 const previous=sound.audio||sound.sceneAudio;
 showSession={kind,scene:kind==='ending'?'revealed':'idle',attempt:0,muted:false,
  previousScene:sound.scene,position:previous?.currentTime||0,enabled:sound.enabled};
 formation.show(text,state.people,prefs.soft,{
  speed:playback.speed,
  clock:()=>sound.formationClock(),onCue:(...args)=>sound.accent(...args),
  onSeek:()=>sound.cancelShow(),ending:kind==='ending',freeze:kind==='ending'&&!previewReturn,
  pulse:()=>sound.pulse,done:hideFormation
 });
 startShowAudio();
}
function hideFormation(){
 if(!formation.active)return;
 const session=showSession;showSession=null;
 sound.cancelShow();formation.hide();document.documentElement.classList.remove('hide-show-cursor');document.body.classList.remove('forming');stage.suspended=false;
 const returningFromFinale=session.kind==='ending'&&!previewReturn;
 if(!returningFromFinale)stage.resize();
 if(previewReturn){
  const {top,button}=previewReturn;previewReturn=null;
  $('panel').showModal();button.focus({preventScroll:true});$('panel').scrollTop=top;
  sound.scene=session.previousScene;
  if(session.enabled){
   sound.startShow(session.previousScene,session.position).catch(()=>{sound.enabled=false;syncSound();});
  }else sound.enable(false).catch(()=>{});
 }else{
  document.body.classList.add('stage-return');
  if(session.muted||prefs.muted)sound.enable(false).catch(()=>{});
  if(session.kind==='opening'&&startupMessage){toast(startupMessage);startupMessage='';}
  if(returningFromFinale){
   if(allAwarded())selected=state.prizes[0].id;
   chooseAvailablePrize();
   $('winnerCards').replaceChildren();$('winnerPager').replaceChildren();
   enterIdleStage();
  }
 }
 syncSound();
}
function numberFormationLines(kind){
 const rows=[...$(kind+'Lines').children];
 rows.forEach((row,i)=>{
  const label=(kind==='opening'?'开场':'谢幕')+'第'+(i+1)+'句';
  row.querySelector('input').setAttribute('aria-label',label);row.querySelector('label').dataset.number=i+1;
  const [up,down,remove]=row.querySelectorAll('button');up.disabled=i===0;down.disabled=i===rows.length-1;
  for(const b of [up,down,remove])b.setAttribute('aria-label',b.title+label);
 });
 document.querySelector('[data-add-line="'+kind+'"]').disabled=rows.length>=20;
}
function addFormationLine(kind,value=''){
 const container=$(kind+'Lines');if(container.children.length>=20)return;
 const row=document.createElement('div');row.className='formation-line';
 const input=document.createElement('input');input.type='text';input.maxLength=24;input.value=value;input.placeholder='输入这一句文字';
 const label=document.createElement('label');label.append(input);row.append(label);
 function action(text,title,fn){
  const button=document.createElement('button');button.type='button';button.className='outline-button';button.title=title;button.textContent=text;
  button.onclick=()=>{fn();numberFormationLines(kind);if(row.isConnected)input.focus();};row.append(button);
 }
 action('↑','上移',()=>container.insertBefore(row,row.previousElementSibling));
 action('↓','下移',()=>container.insertBefore(row.nextElementSibling,row));
 action('删除','删除',()=>{row.remove();if(!container.children.length)addFormationLine(kind)?.focus();});
 container.append(row);numberFormationLines(kind);return input;
}
function renderFormationLines(){
 for(const choice of speedChoices)choice.checked=Number(choice.value)===formationPrefs.speed;
 $('formationCursor').checked=formationPrefs.showCursor;
 for(const kind of ['opening','ending']){$(kind+'Lines').replaceChildren();formationPrefs[kind].forEach(line=>addFormationLine(kind,line));}
}
function readFormationLines(kind){return normalizeLines([...$(kind+'Lines').querySelectorAll('input')].map(input=>input.value),kind);}
function saveFormation(){
 clearTimeout(saveTimer);
 const next={...readPlayback(),opening:readFormationLines('opening'),ending:readFormationLines('ending')};
 try{localStorage.setItem('gold-lottery-formation',JSON.stringify(next));}
 catch{ $('saveFormation').textContent='未保存，请重试';return false; }
 formationPrefs=next;renderFormationLines();const b=$('saveFormation');b.textContent='拼字设置已保存 ✓';b.classList.add('saved');
 saveTimer=setTimeout(()=>{b.textContent='保存拼字设置';b.classList.remove('saved');},2200);return true;
}
function previewFormation(kind,button){
 if(busy())return;
 previewReturn={top:$('panel').scrollTop,button};$('panel').close();showFormation(readFormationLines(kind),kind);
}
document.querySelectorAll('[data-add-line]').forEach(button=>button.onclick=()=>addFormationLine(button.dataset.addLine)?.focus());
$('saveFormation').onclick=saveFormation;
$('playOpening').onclick=()=>{
 if(busy()||!saveFormation())return;
 $('panel').close();idle();showFormation(formationPrefs.opening);
};
$('previewFormation').onclick=e=>previewFormation('opening',e.currentTarget);
$('previewEnding').onclick=e=>previewFormation('ending',e.currentTarget);
function unlockShow(){
 if(!showSession||showSession.muted)return;
 if(!sound.enabled||sound.ctx?.state!=='running'||(sound.audio||sound.sceneAudio)?.paused)startShowAudio();
}
function muteShow(){
 if(!sound.enabled||sound.ctx?.state!=='running'){startShowAudio();return;}
 showSession.muted=true;showSession.attempt++;
 sound.enable(false).catch(()=>{});syncSound();
}
for(const el of [$('nameFormation'),formation.fallback]){
 el.addEventListener('click',unlockShow);el.addEventListener('dblclick',hideFormation);
}
addEventListener('keydown',e=>{
 if(!formation.active||$('panel').open||e.ctrlKey||e.altKey||e.metaKey)return;
 const actions={Escape:hideFormation,Space:hideFormation,
  ArrowUp:()=>formation.changeSpeed(speedValues,1),
  ArrowDown:()=>formation.changeSpeed(speedValues,-1),Digit0:()=>formation.changeSpeed(speedValues,0),Numpad0:()=>formation.changeSpeed(speedValues,0),
  ArrowRight:()=>formation.step(1),ArrowLeft:()=>formation.step(-1),KeyF:fullscreen,KeyM:muteShow};
 const action=actions[e.code];if(!action)return;
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(['KeyF','ArrowLeft','ArrowRight'].includes(e.code))unlockShow();
 action();
},true);
function savePrefs(){try{localStorage.setItem('gold-lottery-prefs',JSON.stringify({...prefs,mode}));}catch{toast('偏好设置未能保存');}}
function guard(fn){return async function(event){try{await fn(event);}catch(e){toast(e.message||'操作失败，请重试');}};}
function busy(){return phase==='running'||phase==='stopping';}
function allAwarded(){return state.prizes.every(p=>p.total!==null&&C.remaining(state,p.id)===0);}
function render(){
 $('nextBtn').innerHTML=allAwarded()?'播放谢幕 <b>✦</b>':'继续抽奖 <b>✦</b>';
 const p=state.prizes.find(p=>p.id===selected),remaining=C.remaining(state,selected),hasOther=state.prizes.some(x=>x.id!==selected&&(C.remaining(state,x.id)===null||C.remaining(state,x.id)>0));$('eventTitle').textContent=state.title==='羊年同心 · 喜乐同行'?'羊年大吉':state.title;const label=phase==='revealed'&&currentRound?C.roundLabel(state,currentRound):p;
 $('prizeLevel').hidden=!label.level;$('prizeLevel').textContent=label.level;$('prizeName').textContent=label.name;
 document.querySelector('.prize-heading').classList.toggle('wide-prize',label.level.length+label.name.length>12);
 $('modeBadge').textContent=mode==='demo'?'演练模式 · 不计入正式结果':'正式抽奖';$('modeBadge').classList.toggle('demo',mode==='demo');$('eligibleCount').textContent=C.eligible(state).length;$('totalCount').textContent=`共 ${state.people.length} 位嘉宾 · 已中奖 ${state.rounds.reduce((n,r)=>n+r.people.length,0)} 位`;$('prizeTabs').innerHTML=[...state.prizes].reverse().map(p=>
  '<button type="button" data-prize="'+esc(p.id)+'" class="'+(p.id===selected?'active':'')+'" '+(busy()?'disabled':'')+'><small>'+
  (p.level?esc(p.level)+' · ':'')+(p.total===null?'待设置':C.remaining(state,p.id)+' / '+p.total)+'</small><strong>'+esc(p.name)+'</strong></button>'
 ).join('');$('settingsBtn').disabled=busy();$('finaleBtn').disabled=busy();$('recordsBtn').disabled=busy();$('drawBtn').disabled=phase==='stopping'||blocked||C.remaining(state,selected)===0;$('backupBtn').disabled=blocked;$('saveSettings').disabled=blocked;$('resetBtn').disabled=blocked;$('drawBtn').hidden=phase==='revealed';$('nextBtn').hidden=phase!=='revealed';$('orb').hidden=phase==='revealed';$('reveal').hidden=phase!=='revealed';document.body.dataset.phase=phase;document.body.classList.toggle('running',phase==='running');$('drawBtn').innerHTML=phase==='running'?'<span>揭晓好运</span><b>✦</b>':phase==='stopping'?'<span>即将揭晓</span>':'<span>开始抽奖</span><b>✦</b>';$('stageHint').textContent=phase==='running'?'好运流转':phase==='stopping'?'屏息以待':phase==='revealed'?'恭喜中奖 · 祝羊年大吉':remaining===0?(hasOther?'本奖项已抽完 · 点击继续切换奖项':'所有奖项已抽完'):p.total===null?'请在设置中填写奖项份数':'羊年迎春 · 喜迎好运';}
function renderWinners(){if(!currentRound)return;const size=innerWidth<650?4:8,total=Math.ceil(currentRound.people.length/size);winnerPage=Math.min(winnerPage,total-1);$('winnerScroll').scrollTop=0;$('winnerCards').innerHTML=currentRound.people.slice(winnerPage*size,(winnerPage+1)*size).map((p,i)=>`<article class="winner-card" style="--delay:${i*42}ms"><h3>${esc(p.name)}</h3><p>${esc(p.dept||'幸运嘉宾')}</p></article>`).join('');$('winnerPager').innerHTML=total>1?`<button data-page="-1" ${winnerPage===0?'disabled':''}>← 上一页</button><span>${winnerPage+1} / ${total} · 共 ${currentRound.people.length} 位</span><button data-page="1" ${winnerPage===total-1?'disabled':''}>下一页 →</button>`:'';}
function idle(){hideFormation();enterIdleStage();}
function enterIdleStage(){
 clearHype();hypeBeats=0;phase='idle';currentRound=null;winnerPage=0;
 stage.setMode('idle');sound.setScene('idle').catch(()=>{});
 // After the finale, the full roster is only scenery. Draw eligibility stays in Lottery.
 stage.setPeople(allAwarded()?state.people:C.eligible(state));
 render();stage.resize();
}
function playFinale(){
 if(busy()||formation.active||$('panel').open)return;
 showFormation(formationPrefs.ending,'ending');
}
$('finaleBtn').onclick=playFinale;
function continueAfterReveal(){
 if(phase!=='revealed'||formation.active)return;
 if(allAwarded()){playFinale();return;}
 if(C.remaining(state,selected)>0){idle();return;}
 const order=state.prizes,index=order.findIndex(p=>p.id===selected);
 const candidates=order.slice(index+1).concat(order.slice(0,index));
 const next=candidates.find(p=>C.remaining(state,p.id)>0)||candidates.find(p=>p.total===null);
 if(!next)return;
 selected=next.id;idle();if(next.total===null)toast('已切换到'+(next.level||next.name)+'，请在设置中填写总名额');
}
async function toggleSound(){try{await sound.enable(!sound.enabled);prefs.muted=!sound.enabled;savePrefs();syncSound();}catch{sound.enabled=false;syncSound();toast('声音未能播放，请点击声音按钮重试或更换音频文件');}}
function syncSound(){

 $('soundBtn').innerHTML=sound.enabled?'♫ <span>关闭音乐</span>':'♫ <span>播放音乐</span>';$('soundBtn').setAttribute('aria-pressed',String(sound.enabled));}
function drawAction(){if(formation.active||phase==='stopping'||blocked||(phase==='idle'&&allAwarded()))return;if(phase==='revealed'){continueAfterReveal();return;}if(phase==='idle'){try{const prize=state.prizes.find(p=>p.id===selected),remaining=C.remaining(state,selected);roundCount=Math.min(prize.batch,remaining);C.check(state,selected,roundCount);if(localStorage.getItem(key())!==lastRaw)throw Error('数据已在其他窗口更新，请刷新后继续');const next=structuredClone(state);commit(next);}catch(e){toast(e.message);return;}hideFormation();hypeBeats=0;hypeThreshold=10;phase='running';stage.setMode('running');sound.running=true;sound.accents?.reset();sound.accent('launch');sound.setScene('running').catch(()=>{});if(!sound.enabled&&!prefs.muted)sound.enable(true).then(syncSound).catch(()=>toast('声音未能自动启动，可点击右上角声音按钮'));render();}else if(phase==='running'){clearHype();try{const next=C.draw(state,selected,roundCount);commit(next);currentRound=state.rounds.at(-1);}catch(e){phase='idle';sound.running=false;sound.setScene('idle').catch(()=>{});stage.setMode('idle');render();toast(e.message);return;}phase='stopping';sound.running=false;stage.setMode('stopping');render();sound.cueReveal(()=>{phase='revealed';winnerPage=0;stage.setMode('revealed');render();renderWinners();stage.celebrate();sound.celebrate();},prefs.soft);}}
$('panel').addEventListener('close',()=>sound.stopPreview());
function selectTab(tab){if(tab!=='sound')sound.stopPreview();document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.querySelectorAll('[data-section]').forEach(s=>s.hidden=s.dataset.section!==tab);}
function renderPeople(){const q=$('peopleSearch').value.trim().toLowerCase(),won=new Set(state.rounds.flatMap(r=>r.people.map(p=>p.id)));const rows=state.people.filter(p=>(p.name+' '+p.dept).toLowerCase().includes(q));$('peopleTitle').textContent=`嘉宾名单 · ${state.people.length} 人`;$('peopleList').innerHTML=rows.length?`<table><thead><tr><th>姓名</th><th>部门</th><th>状态</th></tr></thead><tbody>${rows.slice(0,500).map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.dept)}</td><td>${won.has(p.id)?'已中奖':'待开奖'}</td></tr>`).join('')}</tbody></table>${rows.length>500?'<p class="muted">仅展示前 500 人，请搜索定位其他嘉宾。</p>':''}`:'<div class="empty">没有找到匹配的嘉宾</div>';}
function renderRecords(){$('recordsTitle').textContent=`${mode==='demo'?'演练':'正式'}中奖记录 · ${state.rounds.length} 轮`;$('recordsList').innerHTML=state.rounds.length?`<table><thead><tr><th>奖项 / 轮次</th><th>中奖嘉宾</th><th>时间</th><th></th></tr></thead><tbody>${state.rounds.map((r,i)=>{const p=C.roundLabel(state,r);return `<tr><td>${esc([p.level,p.name].filter(Boolean).join(" · "))}<br><small>第 ${i+1} 轮 · ${r.people.length} 人</small></td><td>${r.people.map(p=>esc(p.name)).join('、')}</td><td>${esc(new Date(r.time).toLocaleTimeString())}</td><td><button class="outline-button" data-show-round="${esc(r.id)}">展示</button></td></tr>`;}).reverse().join('')}</tbody></table>`:'<div class="empty">好运尚未揭晓，第一位幸运嘉宾即将诞生。</div>';$('exportCsv').disabled=!state.rounds.length;}
// Display highest rank first. The stored array is always in actual draw order.
const prizeList=$('prizeSettings');
let savePrizeTimer;
function prizeRow(prize){
 const row=document.createElement('div');
 row.className='prize-row';row.dataset.prizeId=prize.id;
 const used=state.rounds.filter(r=>r.prizeId===prize.id).reduce((n,r)=>n+r.people.length,0);
 row.dataset.used=String(used);
 row.innerHTML='<label>等级（选填）<input data-key="level" maxlength="20" placeholder="如 特等奖"></label>'+
  '<label>奖项名称<input data-key="name" maxlength="40" required placeholder="输入奖项名称"></label>'+
  '<label>总名额<input data-key="total" type="number" min="'+used+'" max="10000" placeholder="待设置"></label>'+
  '<label>每轮人数<input data-key="batch" type="number" min="1" max="10000" required></label>'+
  '<div class="prize-tools"><small></small><button type="button" data-move="up" aria-label="上移奖项" title="上移，较晚开奖">↑</button>'+
  '<button type="button" data-move="down" aria-label="下移奖项" title="下移，较早开奖">↓</button>'+
  '<button type="button" data-move="remove">删除</button></div>';
 for(const input of row.querySelectorAll('input')){
  const field=input.dataset.key;input.id=field+'-'+prize.id;input.value=prize[field]??'';
 }
 return row;
}
function updatePrizeOrder(){
 const rows=[...prizeList.children];
 rows.forEach((row,i)=>{
  const used=Number(row.dataset.used),remove=row.querySelector('[data-move="remove"]');
  row.querySelector('small').textContent='第 '+(rows.length-i)+' 个开奖'+(used?' · 已抽 '+used+' 份':'');
  row.querySelector('[data-move="up"]').disabled=i===0;
  row.querySelector('[data-move="down"]').disabled=i===rows.length-1;
  remove.disabled=used>0||rows.length===1;
  remove.title=used?'有中奖记录的奖项不能删除':rows.length===1?'至少保留一个奖项':'保存后删除';
 });
}
function renderPrizeEditor(){
 prizeList.replaceChildren(...[...state.prizes].reverse().map(prizeRow));updatePrizeOrder();
 $('prizeError').hidden=true;
}
function clearPrizeFeedback(){
 clearTimeout(savePrizeTimer);$('prizeError').hidden=true;
 $('saveSettings').textContent='保存设置';$('saveSettings').classList.remove('saved');
}
prizeList.addEventListener('input',clearPrizeFeedback);
$('titleInput').addEventListener('input',clearPrizeFeedback);
$('addPrize').onclick=()=>{
 const row=prizeRow({id:'award-'+crypto.randomUUID(),level:'',name:'',total:null,batch:1});
 prizeList.prepend(row);clearPrizeFeedback();updatePrizeOrder();row.querySelector('[data-key="name"]').focus();
};
prizeList.onclick=e=>{
 const button=e.target.closest('[data-move]');if(!button||button.disabled)return;
 const row=button.closest('.prize-row');
 switch(button.dataset.move){
  case 'up':row.previousElementSibling.before(row);break;
  case 'down':row.nextElementSibling.after(row);break;
  case 'remove':if(prizeList.children.length>1&&!hasWinners(row.dataset.prizeId))row.remove();break;
 }
 clearPrizeFeedback();updatePrizeOrder();if(row.isConnected)row.scrollIntoView({block:'nearest'});
};
function readPrizes(){
 const seen=new Set();
 function invalid(input,message){input.focus();throw Error(message);}
 return [...prizeList.children].map(row=>{
  const id=row.dataset.prizeId,used=Number(row.dataset.used);
  const level=$('level-'+id).value.trim(),nameField=$('name-'+id),name=nameField.value.trim();
  const totalField=$('total-'+id),batchField=$('batch-'+id);
  if(!name)invalid(nameField,'请填写奖项名称');
  const label=JSON.stringify([level,name]);
  if(seen.has(label))invalid(nameField,'已有相同的等级和奖项名称，请修改其中一项');
  seen.add(label);
  const total=totalField.value===''?null:totalField.valueAsNumber,batch=batchField.valueAsNumber;
  if(!totalField.validity.valid||(used&&total===null))invalid(totalField,name+'的总名额须为 '+used+' 至 10000 的整数');
  if(!batchField.validity.valid)invalid(batchField,name+'的每轮人数须为 1 至 10000 的整数');
  return {id,level,name,total,batch};
 }).reverse();
}
function savePrizeSettings(){
 if(busy()||blocked)return;
 clearPrizeFeedback();
 try{
  const next=structuredClone(state);next.title=$('titleInput').value.trim();
  if(!next.title){$('titleInput').focus();throw Error('请填写活动标题');}
  next.prizes=readPrizes();
  // Older rounds stored just the ID. Preserve their original labels before a rename.
  for(const round of next.rounds)if(!round.prizeLabel){
   const {level,name}=C.roundLabel(state,round);round.prizeLabel={level,name};
  }
  const orderChanged=next.prizes.length!==state.prizes.length||next.prizes.some((p,i)=>p.id!==state.prizes[i].id);
  commit(next);
  if(phase==='revealed')currentRound=state.rounds.find(r=>r.id===currentRound.id);
  else chooseAvailablePrize(orderChanged&&!state.rounds.length);
  render();renderPrizeEditor();renderRecords();stage.resize();
  const button=$('saveSettings');button.textContent='设置已保存 ✓';button.classList.add('saved');
  savePrizeTimer=setTimeout(clearPrizeFeedback,2200);
 }catch(error){
  const msg=$('prizeError');msg.textContent=error.message;msg.hidden=false;
 }
}
function populatePanel(){ $('settingsMessage').hidden=true;renderFormationLines();$('titleInput').value=state.title;renderPrizeEditor();$('demoToggle').checked=mode==='demo';renderAudioSettings();$('peopleText').value='姓名\t部门\n'+state.people.map(p=>p.name+'\t'+p.dept).join('\n');renderPeople();renderRecords();}
function renderAudioSettings(){$('musicVolume').value=prefs.music;$('fxVolume').value=prefs.fx;for(const input of spinChoices)input.checked=input.value===prefs.spinStyle;$('spinVolume').value=prefs.spin;$('spinPercent').textContent=prefs.spin+'%';$('lowMotion').checked=prefs.soft;}
function openPanel(tab){if(busy())return;populatePanel();selectTab(tab);$('panel').showModal();}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function dated(){return new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);}
function csvCell(value){let s=String(value);if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
async function replacePeople(people){if(state.rounds.length)throw Error('当前模式已有中奖记录，请先备份并清空记录');if(!people.length)throw Error('名单不能为空');const next=structuredClone(state);next.people=people;C.validate(next);const counts=new Map();people.forEach(p=>counts.set(p.name,(counts.get(p.name)||0)+1));const duplicates=[...counts].filter(([,n])=>n>1).length;if(!confirm(`将当前${mode==='demo'?'演练':'正式'}名单替换为 ${people.length} 人。${duplicates?`发现 ${duplicates} 组同名人员，会按不同编号保留。`:''}\n确认导入？`))return;commit(next);idle();populatePanel();toast(`已导入 ${people.length} 位嘉宾`);}
$('drawBtn').onclick=drawAction;$('nextBtn').onclick=continueAfterReveal;$('soundBtn').onclick=toggleSound;
$('prizeTabs').onclick=e=>{const b=e.target.closest('[data-prize]');if(b&&!busy()){selected=b.dataset.prize;idle();}};
$('winnerPager').onclick=e=>{const b=e.target.closest('[data-page]');if(b){winnerPage+=Number(b.dataset.page);renderWinners();}};
$('settingsBtn').onclick=()=>openPanel('prizes');$('recordsBtn').onclick=()=>openPanel('records');$('closePanel').onclick=()=>$('panel').close();document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));
$('saveSettings').onclick=savePrizeSettings;
$('peopleSearch').oninput=renderPeople;$('applyPeople').onclick=guard(()=>replacePeople(Roster.fromText($('peopleText').value)));
$('peopleFile').onchange=guard(async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;toast('正在离线读取名单…');await replacePeople(await Roster.read(file));});
$('recordsList').onclick=e=>{const b=e.target.closest('[data-show-round]');if(!b)return;currentRound=state.rounds.find(r=>r.id===b.dataset.showRound);selected=currentRound.prizeId;phase='revealed';winnerPage=0;stage.setMode('revealed');$('panel').close();render();renderWinners();};
$('exportCsv').onclick=()=>{const rows=[['模式','轮次','奖项','奖项名称','姓名','部门','开奖时间']];state.rounds.forEach((r,i)=>{const p=C.roundLabel(state,r);r.people.forEach(person=>rows.push([mode==='demo'?'演练':'正式',i+1,p.level,p.name,person.name,person.dept,new Date(r.time).toLocaleString()]));});download(`中奖名单-${mode==='demo'?'演练':'正式'}-${dated()}.csv`,'\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');};
$('backupBtn').onclick=()=>download(`抽奖备份-${mode==='demo'?'演练':'正式'}-${dated()}.json`,JSON.stringify({app:'gold-lottery',mode,savedAt:new Date().toISOString(),state},null,2),'application/json');
$('restoreFile').onchange=guard(async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>20*1024*1024)throw Error('备份文件过大');const data=JSON.parse(await file.text());if(data.app!=='gold-lottery'||!['formal','demo'].includes(data.mode))throw Error('请选择本程序导出的备份');if(data.mode!==mode)throw Error('备份模式与当前模式不同，请先切换到'+(data.mode==='demo'?'演练':'正式')+'模式');const restored=C.validate(data.state);if(!confirm(`即将覆盖当前${mode==='demo'?'演练':'正式'}数据。备份含 ${restored.people.length} 位嘉宾、${restored.rounds.length} 轮记录。\n确认恢复？`))return;const raw=JSON.stringify(restored);localStorage.setItem(key(),raw);lastRaw=raw;state=restored;blocked=false;chooseAvailablePrize(true);idle();populatePanel();toast('备份已恢复');});
$('resetBtn').onclick=guard(()=>{const label=mode==='demo'?'演练':'正式';if(prompt(`将清空${label}模式的全部中奖记录，保留名单和奖项设置。建议先导出备份。\n请输入“清空${label}记录”确认：`)!==`清空${label}记录`)return;const next=structuredClone(state);next.rounds=[];commit(next);chooseAvailablePrize(true);idle();populatePanel();toast(label+'记录已清空');});
$('demoToggle').onchange=guard(()=>{mode=$('demoToggle').checked?'demo':'formal';try{const raw=localStorage.getItem(key());if(!raw&&mode==='demo'&&!blocked){const copy=structuredClone(state);copy.rounds=[];localStorage.setItem(key(),JSON.stringify(copy));}load();}catch(e){state=C.create(DEFAULT_PEOPLE);blocked=true;try{lastRaw=localStorage.getItem(key());}catch{lastRaw=null;}}chooseAvailablePrize(true);savePrefs();idle();populatePanel();if(blocked){selectTab('records');toast('此模式的数据无法读取，已锁定抽奖。请恢复该模式的有效备份。');}else toast(mode==='demo'?'已进入演练模式，正式记录不受影响':'已切回正式抽奖');});
const spinChoices=document.querySelectorAll('input[name="spinStyle"]');
for(const choice of spinChoices)choice.onchange=()=>{
 if(!choice.checked)return;
 prefs.spinStyle=choice.value;sound.setSpinStyle(prefs.spinStyle);savePrefs();
};
function volume(){prefs.music=Number($('musicVolume').value);prefs.fx=Number($('fxVolume').value);prefs.spin=Number($('spinVolume').value);$('spinPercent').textContent=prefs.spin+'%';sound.setVolume(prefs.music/100,prefs.fx/100);sound.setSpinVolume(prefs.spin/100);savePrefs();}$('musicVolume').oninput=volume;$('fxVolume').oninput=volume;$('spinVolume').oninput=volume;$('previewSpin').onclick=guard(()=>sound.previewSpin());sound.onPreview=active=>{$('previewSpin').textContent=active?'停止试听':'试听卡片旋转声';};
$('lowMotion').onchange=()=>{prefs.soft=$('lowMotion').checked;stage.soft=prefs.soft;document.body.classList.toggle('soft',prefs.soft);savePrefs();};
async function musicDb(action,value){return new Promise((resolve,reject)=>{const req=indexedDB.open('gold-lottery-media',1);req.onupgradeneeded=()=>req.result.createObjectStore('media');req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('media',action==='get'?'readonly':'readwrite'),store=tx.objectStore('media');let result;const r=action==='get'?store.get('music'):action==='put'?store.put(value,'music'):store.delete('music');r.onsuccess=()=>result=r.result;tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=()=>{db.close();reject(tx.error);};};});}
$('musicFile').onchange=guard(async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>50*1024*1024)throw Error('音乐文件不能超过 50 MB');if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name))throw Error('请选择音频文件');await sound.custom(file);$('musicName').textContent='当前：'+file.name;try{await musicDb('put',{blob:file,name:file.name});toast('音乐已保存，刷新后仍可使用');}catch{toast('本次音乐已启用，但浏览器不允许保存音频，刷新后需重新选择');}});
$('defaultMusic').onclick=guard(async()=>{await sound.custom(null);$('musicName').textContent='当前：年会三段配乐';try{await musicDb('delete');}catch{}toast('已恢复内置配乐');});
let ignoreCachedMusic=false;
musicDb('get').then(async data=>{if(data?.blob&&!ignoreCachedMusic){await sound.custom(data.blob);$('musicName').textContent='当前：'+data.name;}}).catch(()=>{});
let feedbackTimer;
const defaultsDialog=$('defaultsDialog'),defaultsForm=$('defaultsForm');
const hasWinners=id=>state.rounds.some(round=>round.prizeId===id);
function updateResetButton(){
 $('applyDefaults').disabled=!defaultsForm.querySelector('input:checked:not(:disabled)');
}
$('openDefaults').onclick=()=>{
 if(busy())return;
 sound.stopPreview();defaultsForm.reset();$('resetFeedback').hidden=true;
 $('restoreTitle').disabled=blocked;
 $('restoreQuotas').disabled=blocked||state.prizes.every(p=>hasWinners(p.id));
 $('restoreTitle').checked=!blocked;
 $('resetScope').textContent='标题和奖项只影响当前'+(mode==='demo'?'演练':'正式')+'模式。拼字和音乐由两种模式共用。';
 updateResetButton();defaultsDialog.showModal();
};
defaultsForm.onchange=updateResetButton;
$('cancelDefaults').onclick=()=>defaultsDialog.close();
defaultsForm.onsubmit=async e=>{
 e.preventDefault();if(busy()||$('applyDefaults').disabled)return;
 const checked=id=>!$(id).disabled&&$(id).checked;
 const show=checked('restoreShow'),audio=checked('restoreAudio'),title=checked('restoreTitle'),quotas=checked('restoreQuotas');
 const next=structuredClone(state),initial=C.create(state.people),fresh=defaultPreferences();
 if(title)next.title=initial.title;
 if(quotas)for(const p of next.prizes)if(!hasWinners(p.id)){
  p.total=null;p.batch=1;
 }
 const applied=[];const changes=[];
 if(show)changes.push(['gold-lottery-formation',defaults]);
 if(audio)changes.push(['gold-lottery-prefs',{...fresh,mode}]);
 try{
  for(const [id,value] of changes){
   const old=localStorage.getItem(id);localStorage.setItem(id,JSON.stringify(value));applied.push([id,old]);
  }
  if(title||quotas)commit(next);
 }catch(error){
  for(const [id,old] of applied.reverse()){
   try{if(old===null)localStorage.removeItem(id);else localStorage.setItem(id,old);}catch{}
  }
  $('resetFeedback').hidden=false;$('resetFeedback').textContent='恢复失败，请检查本地存储或刷新后重试。';return;
 }
 if(show){
  clearTimeout(saveTimer);formationPrefs=structuredClone(defaults);renderFormationLines();
  $('saveFormation').textContent='保存拼字设置';$('saveFormation').classList.remove('saved');
 }
 if(title)$('titleInput').value=state.title;
 if(quotas){
  for(const p of state.prizes)if(!hasWinners(p.id)){
   const total=$('total-'+p.id),batch=$('batch-'+p.id);
   if(total&&batch){total.value='';batch.value=p.batch;}
  }
  if(phase==='idle')chooseAvailablePrize(true);
 }
 render();stage.resize();
 if(audio){
  prefs=fresh;ignoreCachedMusic=true;stage.soft=prefs.soft;document.body.classList.toggle('soft',prefs.soft);
  sound.stopPreview();sound.setVolume(prefs.music/100,prefs.fx/100);sound.setSpinVolume(prefs.spin/100);sound.setSpinStyle(prefs.spinStyle);
  renderAudioSettings();$('musicName').textContent='当前：年会三段配乐';
 }
 defaultsDialog.close();
 const status=$('settingsMessage');clearTimeout(feedbackTimer);status.hidden=false;
 status.textContent='已恢复所选设置，嘉宾名单和中奖记录已保留。';
 feedbackTimer=setTimeout(()=>status.hidden=true,4200);
 if(audio){
  const result=await Promise.allSettled([sound.custom(null),musicDb('delete')]);
  if(result.some(item=>item.status==='rejected')){
   clearTimeout(feedbackTimer);status.hidden=false;status.textContent='其他设置已恢复，内置音乐未能完整恢复，请在音乐与现场中重试。';
  }
 }
};
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('无法进入全屏，可按浏览器 F11 键');}}$('fullscreenBtn').onclick=fullscreen;
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||$('panel').open||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement.tagName))return;if(e.code==='Space'){e.preventDefault();drawAction();}else if(e.key.toLowerCase()==='f')fullscreen();else if(e.key.toLowerCase()==='m')toggleSound();});
// Release button focus after pointer use so Space keeps controlling the draw, not a stale button.
document.addEventListener('pointerup',e=>{const b=e.target.closest('button');if(b&&!$('panel').open)setTimeout(()=>b.blur(),0);});
addEventListener('beforeunload',e=>{if(busy()){e.preventDefault();e.returnValue='';}});
addEventListener('resize',()=>{if(phase==='revealed')renderWinners();});
addEventListener('storage',e=>{if(e.key===key()&&e.newValue!==lastRaw){if(phase==='running'){phase='idle';sound.running=false;sound.setScene('idle').catch(()=>{});stage.setMode('idle');}blocked=true;render();toast('另一窗口已更新抽奖数据，请刷新本页');}});
chooseAvailablePrize();
if(state.rounds.length)startupMessage='已恢复 '+state.rounds.length+' 轮记录，可在「设置 → 中奖记录」查看';
if(allAwarded())stage.setPeople(state.people);
render();
showFormation(formationPrefs.opening);
})();
