(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const tau=Math.PI*2;
const fraction=x=>x-Math.floor(x);
const randomAt=i=>fraction(Math.sin(i*43.187+1.12)*26437.154);
const family='"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
function surface(w,h){
 const el=document.createElement('canvas');
 el.width=Math.max(1,Math.ceil(w));el.height=Math.max(1,Math.ceil(h));
 return el.getContext('2d');
}
function makeTicket(name,index){
 const c=surface(176,102),g=c.createLinearGradient(0,0,24,102);
 g.addColorStop(0,'#fff5c9');g.addColorStop(.42,index%4?'#ffdc88':'#ffefae');g.addColorStop(1,index%3?'#eca54b':'#d38535');
 c.fillStyle=g;c.beginPath();c.roundRect(1,1,174,100,8);c.fill();
 c.strokeStyle='#ffefba';c.lineWidth=3;c.stroke();
 c.strokeStyle='#94451699';c.lineWidth=2;c.strokeRect(8,8,160,86);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#73190e';c.font='bold 44px '+family;
 c.fillText(name,88,52,145);return c.canvas;
}
// Choose the largest balanced layout inside the projection safe area.
function lettering(text,w,h){
 const chars=Array.from(text),numeric=/^[0-9]+$/.test(text);
 const font=numeric?'bold 160px Arial, sans-serif':'900 160px '+family;
 const pen=surface(1,1);pen.font=font;
 const tracking=numeric?4:15;
 const advance=char=>pen.measureText(char).width+tracking;
 const measure=line=>Array.from(line).reduce((sum,ch)=>sum+advance(ch),-tracking);
 let best;
 for(let rows=1;rows<=Math.min(8,chars.length);rows++){
  let cursor=0;const lines=[];
  for(let r=0;r<rows;r++){
   let end=cursor+Math.ceil((chars.length-cursor)/(rows-r));
   if(end<chars.length&&/[，。！、？：；,.!?]/.test(chars[end]))end++;
   const line=chars.slice(cursor,end).join('').trim();if(line)lines.push(line);cursor=end;
  }
  const width=Math.max(1,...lines.map(measure));
  const height=(lines.length-1)*193+(numeric?121:157);
  const score=Math.min(w*.83/width,h*.62/height)/(1+rows*.035);
  if(!best||score>best.score)best={lines,score,width};
  if(numeric&&chars.length<=4&&w>=h)break;
 }
 const mask=surface(best.width+64,best.lines.length*193+32);
 mask.font=font;mask.textAlign='left';mask.textBaseline='middle';mask.fillStyle='#fff';
 best.lines.forEach((line,i)=>{
  let x=(mask.canvas.width-measure(line))/2;
  for(const ch of line){mask.fillText(ch,x,112+i*193);x+=advance(ch);}
 });
 const {width:mw,height:mh}=mask.canvas,data=mask.getImageData(0,0,mw,mh).data;
 let left=mw,top=mh,right=0,bottom=0;
 for(let y=0;y<mh;y++)for(let x=0;x<mw;x++)if(data[(y*mw+x)*4+3]>65){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(right<left)throw Error('没有可用的字形');
 const bw=right-left+1,bh=bottom-top+1;
 const scale=Math.min(w*.83/bw,h*.62/bh),width=bw*scale,height=bh*scale;
 const x0=(w-width)/2,y0=h*.484-height/2;
 // Keep an unbroken silhouette behind the cards, including fine Chinese strokes.
 mask.globalCompositeOperation='source-in';
 const gold=mask.createLinearGradient(0,top,0,bottom);
 gold.addColorStop(0,'#ffdb82');gold.addColorStop(.55,'#de923a');gold.addColorStop(1,'#aa491c');
 mask.fillStyle=gold;mask.fillRect(0,0,mw,mh);
 const step=Math.max(numeric?6.25:7.5,Math.sqrt(bw*bh/6500));
 const unit=step*scale,points=[];
 for(let r=0,y=top+step*.27;y<=bottom;y+=step*.61,r++){
  for(let x=left+step*(r%2?.71:.21);x<=right;x+=step){
   if(data[(Math.floor(y)*mw+Math.floor(x))*4+3]<128)continue;
   const tx=x0+(x-left)*scale,ty=y0+(y-top)*scale;
   const i=points.length,side=tx<w/2?-1:1,rand=randomAt(i);
   points.push({tx,ty,delay:rand*.24+Math.abs(tx/w-.5)*.27,
    sx:w*(.5+side*(.56+.19*rand)),sy:h*(.14+.72*randomAt(i+27)),
    bend:(randomAt(i+19)-.5)*h*.47});
  }
 }
 return {mask:mask.canvas,left,top,bw,bh,x0,y0,width,height,unit,points};
}
function diamond(c,x,y,size){
 c.beginPath();c.moveTo(x,y-size);c.lineTo(x+size*.18,y-size*.17);c.lineTo(x+size*.8,y);
 c.lineTo(x+size*.18,y+size*.17);c.lineTo(x,y+size);c.lineTo(x-size*.18,y+size*.17);
 c.lineTo(x-size*.8,y);c.lineTo(x-size*.18,y-size*.17);c.closePath();c.fill();
}
// A garnet silk backdrop and an engraved circular window, drawn once per size.
function backdrop(w,h,d){
 const c=surface(w*d,h*d),radius=Math.min(h*.415,w*.46);
 c.scale(d,d);c.translate(w*.5,h*.484);
 const wash=c.createRadialGradient(0,0,0,0,0,Math.hypot(w,h)*.55);
 wash.addColorStop(0,'#bb3020');wash.addColorStop(.42,'#890e19');wash.addColorStop(.79,'#470611');wash.addColorStop(1,'#20040b');
 c.fillStyle=wash;c.fillRect(-w/2,-h*.5,w,h*1.05);
 c.strokeStyle='#ffbf6844';c.lineWidth=1;
 for(const k of [.94,.965,1]){c.beginPath();c.arc(0,0,radius*k,0,tau);c.stroke();}
 for(let i=0;i<144;i++){
  c.rotate(tau/144);c.beginPath();c.moveTo(0,-radius*.967);c.lineTo(0,-radius*(i%6?.976:.993));c.stroke();
 }
 c.fillStyle='#ffca7c';diamond(c,0,-radius,radius*.038);
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let j=0;j<22;j++){
   c.beginPath();c.moveTo(0,h*.55);c.bezierCurveTo(w*.33,h*.28+j*2,w*.38,-h*.1+j*4,w*.58,-h*.45+j*5);
   c.lineWidth=1+j*.19;c.strokeStyle='rgba(255,99,48,'+(.015+.019*Math.cos(j*.22)**2)+')';c.stroke();
  }
  c.restore();
 }
 return c.canvas;
}
// The opening deck is a shuffled copy, independent of the lottery pool.
function shuffleNames(names){
 for(let i=names.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[names[i],names[j]]=[names[j],names[i]];
 }
}
function lacquerCard(name,foil=false){
 const c=surface(160,92),back=!name&&!foil;
 const g=c.createLinearGradient(0,0,140,92);
 const colors=back?['#ffdf85','#dc8c32','#ffe9a9']:['#f24929','#ac1022','#5c0519'];
 colors.forEach((color,i)=>g.addColorStop(i/2,color));
 c.fillStyle=g;c.beginPath();c.roundRect(2,2,156,88,8);c.fill();
 c.lineWidth=2;c.strokeStyle='#ffdf94';c.stroke();
 c.strokeStyle=back?'#a54d24':'#ffcd7299';c.lineWidth=1.5;c.strokeRect(9,9,142,74);
 c.fillStyle=back?'#a24320':'#ffd884';
 for(const x of [17,143])for(const y of [17,75])diamond(c,x,y,4);
 if(back||foil){
  c.translate(80,46);
  if(foil){
   c.strokeStyle='#ffcf78';c.lineWidth=1.8;
   c.beginPath();c.arc(0,0,29,0,tau);c.stroke();
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(side*36,0);c.lineTo(side*61,0);c.stroke();
    diamond(c,side*47,0,7);
   }
  }
  for(let i=0;i<8;i++){
   c.rotate(tau/8);c.beginPath();c.ellipse(0,-12,7,15,0,0,tau);c.stroke();
  }
  diamond(c,0,0,16);
 }else{
  c.font='bold 28px '+family;c.globalAlpha=.74;c.textAlign='center';c.textBaseline='middle';
  c.fillText(name,80,47,114);
 }
 return c.canvas;
}
const SHUFFLE_MS=6500,MERGE_MS=1600;
class ShuffleDeck {
 constructor(names){
  this.back=lacquerCard('');this.foil=lacquerCard('',true);
  this.faces=names.slice(0,240).map(name=>lacquerCard(name,false));
  const count=308;
  this.cards=Array.from({length:count},(_,i)=>({
   id:i,lane:i%2?1:-1,phase:tau*(i/count+randomAt(i+512)*.014),
   depth:randomAt(i+10),offset:randomAt(i+300)-.5,spin:randomAt(i+27)*tau,
   velocity:.85+.36*randomAt(i+192),free:i%7===0
  }));
 }
 paint(stage,age){
  const {w,h,c,art}=stage,points=art.points;
  const settle=clamp((age-SHUFFLE_MS+MERGE_MS)/MERGE_MS);
  const time=age*.001,drive=time*1.46+.115*time*time;
  const beat=stage.options.pulse?.()||0,span=Math.min(w,h*1.78);
  const swell=smooth(age/720)*(1-smooth(settle));
  const twist=.18*Math.sin(time*1.36)-.08;
  // Opposite currents cross in the middle, their depth determines the paint order.
  for(const card of this.cards){
   const {phase,velocity,offset,spin,lane,free,depth}=card;
   const a=phase+drive*velocity*lane,arc=Math.sin(a),z=(1+Math.cos(a))/2;
   card.z=.73*z+.27*depth;
   const spread=free?.76:.48+depth*.095;
   card.x=w*(.5+arc*spread*(.85+.15*swell));
   card.y=h*(.48+arc*twist+lane*Math.sin(2*a)*(.22+.08*depth)+offset*(free?.86:.32)+.045*Math.sin(spin+drive));
   card.angle=(.45*Math.cos(a*2)*lane+.56*offset+Math.sin(spin+drive)*.25)*(free?1.65:1);
   card.flip=Math.cos(spin+drive*(free?2.4:1.26));
  }
  this.cards.sort((a,b)=>a.z-b.z);
  c.save();c.translate(w*.5,h*.48);c.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
   for(let j=0;j<7;j++){
    c.beginPath();
    for(let k=0;k<=80;k++){
     const a=k*tau/80,arc=Math.sin(a);
     const px=w*arc*(.49+.004*j),py=h*(arc*twist+side*Math.sin(2*a)*(.235+.008*j)+.021*Math.sin(j+drive+a));
     if(k===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.globalAlpha=swell*(.08+beat*.032);c.strokeStyle='#ffa242';c.lineWidth=j===0?3:1;c.stroke();
   }
  }
  c.restore();
  for(const card of this.cards){
   const {id,x,y,z,angle,flip,depth,free}=card;
   const land=smooth((settle-depth*.32)/.68);
   const target=points[Math.floor((id+.5)*points.length/this.cards.length)]||{tx:w/2,ty:h*.48};
   const size=span*(.026+.054*z*z)*(free?1.13:1)*(1+beat*.046);
   const width=size*(1-land)+art.unit*land;
   // Fade the names under the gold motif as each face approaches the foreground.
   const front=flip>0;
   const cover=smooth((z-.52)/.24);
   const tile=!front?this.back:cover===1?this.foil:this.faces[id%this.faces.length];
   if(!tile)continue;
   const px=x+(target.tx-x)*land,py=y+(target.ty-y)*land;
   const alpha=(.28+.66*z)*smooth((age-depth*275)/410)*(1-.48*land);
   c.save();c.translate(px,py);c.rotate(angle*(1-land));
   c.scale(.08+.92*(Math.abs(flip)*(1-land)+land),1);
   const left=-width/2,top=-width*.2875;
   // Faint trailing impressions give the nearest cards a short directional blur.
   if(z>.55){
    c.globalAlpha=alpha*.14*(1-land);
    c.drawImage(tile,left-card.lane*width*.25,top,width,-top*2);
    c.globalAlpha=alpha*.26*(1-land);
    c.drawImage(tile,left-card.lane*width*.095,top,width,-top*2);
   }
   c.globalAlpha=alpha;c.drawImage(tile,left,top,width,-top*2);
   if(front&&cover>0&&cover<1){
    c.globalAlpha=alpha*cover;c.drawImage(this.foil,left,top,width,-top*2);
   }
   c.restore();
  }
 }
}
// All times below are milliseconds on the soundtrack, including repeated loops.
function planSentence(text,origin,clock,intro,ending,soft,freeze,speed=1){
 const {cues,period}=clock;
 function beat(target,minimum=0){
  if(!cues?.length)return target;
  const loop=Math.floor((origin+target)/period);
  let best=target,distance=420;
  for(const cycle of [loop-1,loop,loop+1]){
   for(const seconds of cues){
    const candidate=cycle*period+seconds*1000-origin,delta=Math.abs(candidate-target);
    if(candidate>=minimum&&delta<distance){distance=delta;best=candidate;}
   }
  }
  return best;
 }
 const arrive=beat((soft?420:intro?6640:2320)/speed,(soft?240:intro?6200:1950)/speed);
 const reading=Math.max(3800,Array.from(text).length*325+1400)/speed;
 const hold=beat(arrive+reading,arrive+Math.max(2380,reading-400));
 const end=soft?hold+280/speed:beat(hold+1050/speed,hold+710/speed);
 const glint=beat(arrive+940,arrive+650);
 const bloom=beat(arrive+460,arrive+300);
 const cuesToPlay=[];
 const cue=(at,kind,duration)=>cuesToPlay.push({at,kind,duration});
 if(intro){
  let prev=-1000;
  for(const mark of [320,1040,2020,3040,3900,4840,5540]){
   const time=beat(mark/speed,prev+330);
   if(time>prev+300&&time<arrive-840){cue(time,'deal');prev=time;}
  }
 }
 if(!soft){
  cue(beat(arrive-1490/speed,240),'gather');
  const rise=Math.min(arrive-220,beat(arrive-580/speed,arrive-880/speed));
  cue(rise,'sweep',Math.max(.22,(arrive-rise)/1000));
  cue(arrive,'seal');cue(glint,'glint');
  if(ending){cue(arrive,'leftBloom');cue(bloom,'rightBloom');}
  if(!freeze)cue(hold,'scatter');
 }else cue(arrive,'gold');
 return {arrive,hold,end,bloomDelay:bloom-arrive,glintLength:(glint-arrive)*2,
  cues:cuesToPlay.sort((a,b)=>a.at-b.at)};
}
root.planFormationSentence=planSentence;
class NameFormation {
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d');this.active=false;
  this.frame=this.frame.bind(this);
  this.fallback=document.createElement('div');this.fallback.id='formationText';
  this.fallback.hidden=true;canvas.after(this.fallback);
  const invalidate=()=>{if(this.active)this.dirty=true;};
  if(root.ResizeObserver){this.observer=new ResizeObserver(invalidate);this.observer.observe(canvas);}
  root.addEventListener('resize',invalidate);
  canvas.addEventListener('contextlost',()=>{if(this.active)this.useText();});
  canvas.addEventListener('contextrestored',invalidate);
 }
 show(lines,people,soft=false,options={}){
  this.hide();this.active=true;this.canvas.hidden=false;this.soft=soft;
  this.speed=this.initialSpeed=options.speed||1;
  this.options=options;this.pages=lines;this.names=people.map(p=>p.name);this.page=0;
  shuffleNames(this.names);
  this.introLength=options.ending||soft?0:SHUFFLE_MS;
  this.pendingPage=false;this.dirty=true;this.failed=false;this.attempts=0;this.retryAt=0;
  this.fallback.hidden=true;
  this.elapsed=0;this.lastNow=performance.now();this.track=null;this.period=30000;
  this.score={cues:root.MUSIC_CUES?.[options.ending?'revealed':'idle'],period:this.period};
  this.beginSentence(0);
  // Let the caller select the new music before we read its clock.
  this.raf=requestAnimationFrame(this.frame);
 }
 hide(){
  cancelAnimationFrame(this.raf);this.active=false;this.canvas.hidden=true;
  this.fallback.hidden=true;this.fallback.textContent='';this.canvas.style.visibility='';
  this.back=this.art=this.settled=this.tickets=this.deck=null;
  this.introLength=0;this.track=null;this.timeline=null;
 }
 updateFallback(){
  const text=this.pages[this.page];
  this.fallback.textContent=text;
  this.fallback.classList.toggle('long-line',Array.from(text).length>8);
 }
 useText(error){
  if(error&&!this.failed)console.warn('拼字使用文字展示',error);
  this.failed=true;this.canvas.style.visibility='hidden';
  this.updateFallback();this.fallback.hidden=false;
  this.retryAt=performance.now()+Math.min(2500,175*2**Math.min(4,this.attempts++));
 }
 resize(force=false){
  const {width:w,height:h}=this.canvas.getBoundingClientRect();
  if(w<1||h<1){this.useText();return;}
  if(!this.c)this.c=this.canvas.getContext('2d');
  if(!this.c||this.c.isContextLost?.()){this.useText();return;}
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(4500000/(w*h)));
  if(!force&&this.w===w&&this.h===h&&this.d===d)return;
  this.w=w;this.h=h;this.d=d;this.canvas.width=w*d;this.canvas.height=h*d;
  this.c.setTransform(d,0,0,d,0,0);this.back=backdrop(w,h,d);
  if(this.introLength&&!this.deck){
   this.deck=new ShuffleDeck(this.names);
   this.canvas.setAttribute('aria-label','开场 · 红金卡片交错汇聚');
  }
  this.compose();this.failed=false;this.canvas.style.visibility='';this.fallback.hidden=true;
 }
 compose(){
  const text=this.pages[this.page];if(!this.introLength)this.canvas.setAttribute('aria-label','姓名拼字 · '+text);
  const art=this.art=lettering(text,this.w,this.h);
  if(this.ticketPage!==this.page||!this.tickets){
   const count=Math.min(this.names.length,240);
   this.tickets=Array.from({length:count},(_,i)=>makeTicket(this.names[(this.page*count+i)%this.names.length],i));
   this.ticketPage=this.page;
  }
  // Cache each completed mosaic. Only the moving cards need individual draw calls.
  const layer=surface(this.canvas.width,this.canvas.height);layer.scale(this.d,this.d);
  const {mask,left,top,bw,bh,x0,y0,width,height,unit,points}=art;
  layer.shadowBlur=18*this.d;layer.shadowColor='#ff9d3688';
  layer.drawImage(mask,left,top,bw,bh,x0,y0,width,height);layer.shadowBlur=0;
  for(const [i,p] of points.entries())this.card(layer,i,p.tx,p.ty,unit*.96);
  this.settled=layer.canvas;
 }
 card(c,i,x,y,size){
  const tile=this.tickets[i%this.tickets.length];
  if(tile)c.drawImage(tile,x-size*.5,y-size*.29,size,size*.58);
 }
 playhead(){return (this.elapsed||0)%this.period;}
 beginSentence(origin){
  this.origin=origin;this.sentenceSpeed=this.speed;
  const freeze=this.options.freeze&&this.page===this.pages.length-1;
  this.timeline=planSentence(this.pages[this.page],origin,this.score,!!this.introLength,this.options.ending,this.soft,freeze,this.speed);
  this.nextCue=0;
  this.arrive=this.soft?this.timeline.arrive:this.introLength?2400/this.speed:this.timeline.arrive;
  this.offset=this.timeline.arrive-this.arrive;
  this.hold=this.timeline.hold-this.offset;this.end=this.timeline.end-this.offset;
  if(this.introLength)this.introLength=this.timeline.arrive-240/this.speed;
 }
 changeSpeed(choices,direction){
  const index=choices.indexOf(this.speed);
  const speed=direction?choices[Math.max(0,Math.min(choices.length-1,index+direction))]:this.initialSpeed;
  if(!speed||speed===this.speed)return;
  this.speed=speed;
  // Keep the current movement intact. Re-time only the pending dwell and next transition.
  const local=this.elapsed-this.origin,old=this.timeline;
  if(local>=old.hold-160||this.options.freeze&&this.page===this.pages.length-1)return;
  const remaining=Math.max(0,old.hold-Math.max(local,old.arrive));
  const requested=remaining*this.sentenceSpeed/speed;
  const target=Math.max(old.arrive+2380,Math.max(local,old.arrive)+Math.max(280,requested));
  const align=(time,min)=>{
   const {period,cues}=this.score;
   let best=time,distance=420;
   const loop=Math.floor((time+this.origin)/period);
   for(const cycle of [loop-1,loop,loop+1])for(const t of cues||[]){
    const value=cycle*period+t*1000-this.origin,delta=Math.abs(value-time);
    if(value>=min&&delta<distance){best=value;distance=delta;}
   }
   return best;
  };
  old.hold=align(target,Math.max(old.arrive+2380,local+180));
  old.end=this.soft?old.hold+280/speed:align(old.hold+1050/speed,old.hold+710/speed);
  const scatter=old.cues.find(cue=>cue.kind==='scatter');if(scatter)scatter.at=old.hold;
  this.hold=old.hold-this.offset;this.end=old.end-this.offset;this.sentenceSpeed=speed;
 }
 readClock(now){
  const dt=Math.max(0,now-this.lastNow);this.lastNow=now;
  let clock;
  try{clock=this.options.clock?.();}catch{clock=null;}
  const expected=this.elapsed+dt;
  if(!clock?.track||!Number.isFinite(clock.ms)||!Number.isFinite(clock.period)||clock.period<=0){
   this.elapsed=expected;this.track=null;return;
  }
  const {track,ms,period}=clock;
  const newTrack=track!==this.track;
  // The audio element can report playing while its clock is still at zero.
  // Let performance.now() carry the show until successive media samples advance.
  const moved=!newTrack&&ms!==this.lastMedia;
  this.lastMedia=ms;
  if(newTrack||this.score.cues!==clock.cues||Math.abs(period-this.period)>1){
   this.score=clock;this.period=period;this.track=track;
   if(this.elapsed-this.origin<160&&!this.nextCue)this.beginSentence(this.origin);
  }
  if(!moved){this.elapsed=expected;return;}
  const actual=ms+period*Math.max(0,Math.round((expected-ms)/period));
  const delta=actual-expected;
  // A late start, seek or resumed device must not rewind a sentence or replay a cue.
  if(Math.abs(delta)>300){this.origin+=delta;this.elapsed=actual;}
  else this.elapsed=expected+Math.max(-dt*.22,Math.min(dt*.22,delta));
 }
 emitCues(age){
  const events=this.timeline.cues;
  // Schedule just ahead on Web Audio. Discard missed accents after a hidden tab resumes.
  while(this.nextCue<events.length&&events[this.nextCue].at<=age+85){
   const {at,kind,duration}=events[this.nextCue++];
   if(age-at<115)this.options.onCue?.(kind,duration,Math.max(0,at-age)/1000);
  }
 }
 finishIntro(){
  this.introLength=0;this.deck=null;
  this.canvas.setAttribute('aria-label','姓名拼字 · '+this.pages[this.page]);
 }
 step(delta){
  if(this.introLength){
   this.options.onSeek?.();if(delta>0)this.finishIntro();
   this.beginSentence(this.elapsed);return;
  }
  const next=this.page+delta;if(next<0||next>=this.pages.length)return;
  this.options.onSeek?.();this.page=next;this.beginSentence(this.elapsed);this.pendingPage=true;
 }
 atmosphere(t){
  const {c,w,h}=this,beat=this.soft?0:(this.options.pulse?.()||0);
  c.globalAlpha=1;c.drawImage(this.back,0,0,w,h);
  // Gold threads sweep behind the lettering like the hem of a silk curtain.
  c.save();c.lineWidth=Math.max(.8,h/1080);
  for(const side of [1,-1]){
   c.save();if(side<0){c.translate(w,0);c.scale(-1,1);}
   const silk=c.createLinearGradient(0,0,w*.8,0);
   silk.addColorStop(0,'#f58a32');silk.addColorStop(.25,'#ffde86');silk.addColorStop(.72,'#d45226');silk.addColorStop(1,'#d4522600');c.strokeStyle=silk;
   for(let j=0;j<24;j++){
    const y=.55+.057*Math.sin(t*.00083+side+j*.045);
    c.globalAlpha=(j%7===0?.52:.12)+beat*.035;
    c.beginPath();c.moveTo(-.08*w,h*(y+j*.012));
    c.bezierCurveTo(w*.16,h*(1.11-j*.006),w*.4,h*(.63+j*.012),w*.82,h*(.98-j*.004));c.stroke();
   }c.restore();
  }
  c.fillStyle='#ffe19c';
  for(let i=0;i<130;i++){
   const x=w*fraction(i*.618034+.006*Math.sin(i+t*.00048)),y=h*fraction(i*.3577-t*(.000019+i%4*.000005));
   c.globalAlpha=.22+.36*Math.sin(i+t*.001)**2+beat*.13;
   diamond(c,x,y,(i%13===0?5:1+i%3)*Math.max(.65,h/970));
  }
  c.restore();
 }
 fly(age,depart){
  const {c,art}=this,{unit,points}=art;
  const progress=depart?(age-this.hold)/(this.end-this.hold):age/this.arrive;

  for(let i=0;i<points.length;i++){
   const p=points[i];
   const k=depart?1-smooth((progress-p.delay*.67)/.74):smooth((progress-p.delay)/.64);
   if(k<=0)continue;
   const x=p.sx+(p.tx-p.sx)*k,y=p.sy+(p.ty-p.sy)*k+p.bend*4*k*(1-k);
   c.globalAlpha=clamp(k*3);this.card(c,i,x,y,unit*(.96+.85*(1-k)));
  }
  c.globalAlpha=1;
 }
 finale(time){
  const {c,w,h}=this;
  c.save();c.globalCompositeOperation='lighter';
  // Stagger the two bursts and keep them behind the text layer.
  for(const side of [-1,1]){
   const elapsed=time-(side>0?this.timeline.bloomDelay:0);
   if(elapsed<0||elapsed>2600)continue;
   const x=w*(.5+.39*side),y=h*(side<0?.215:.255);
   const radius=Math.min(h*.225,w*.145);
   if(elapsed<580){
    const k=1-(1-elapsed/580)**2;
    const top=y+(h-y)*(1-k);c.fillStyle='#ffc55e';
    for(let j=0;j<15;j++){
     c.globalAlpha=(1-j/15)*.72;diamond(c,x,top+j*radius*.043,4-j*.22);
    }
    continue;
   }
   const t=(elapsed-580)/2020;
   for(let i=0;i<72;i++){
    const theta=i*tau/72,mag=radius*(.51+.49*randomAt(i+7));
    const r=mag*(1-(1-t)**4),tail=Math.max(0,r-mag*.14*(1-t));
    const dx=Math.cos(theta),dy=Math.sin(theta),gravity=radius*t*t*.82;
    const px=x+dx*r,py=y+dy*r+gravity;
    c.globalAlpha=(1-t)**1.4*(.46+.35*randomAt(i));
    c.strokeStyle=i%3?'#ffab38':'#ffdb80';c.lineWidth=1.25;
    c.beginPath();c.moveTo(x+dx*tail,y+dy*tail+gravity*.88);c.lineTo(px,py);c.stroke();
    c.fillStyle='#ffe2a1';diamond(c,px,py,(1-t)*(2+i%4));
   }
  }
  c.restore();
 }
 illuminate(age){
  const {c,w,h,art}=this;
  const time=age-this.arrive,pass=time/this.timeline.glintLength;
  if(pass<1){
   const x=art.x0+art.width*(pass*1.36-.18),span=w*.099;
   c.save();c.globalCompositeOperation='lighter';
   const glow=c.createLinearGradient(x-span,0,x+span,0);
   glow.addColorStop(0,'#fff0ba00');glow.addColorStop(.5,'#fff4ceac');glow.addColorStop(1,'#fff0ba00');
   c.fillStyle=glow;
   for(const p of art.points){if(Math.abs(p.tx-x)<span)c.fillRect(p.tx-art.unit*.47,p.ty-art.unit*.27,art.unit*.94,art.unit*.54);}
   c.restore();
  }
  if(time<1650){
   const k=time/1650;c.save();c.globalAlpha=(1-k)**2;c.fillStyle='#ffedb3';
   for(let i=0;i<96;i++){
    const a=i*2.39996,r=.26+.34*Math.sqrt(k)*randomAt(i);
    diamond(c,w*(.5+Math.cos(a)*r),h*(.48+Math.sin(a)*r+.1*k*k),2+i%6);
   }c.restore();
  }
 }
 frame(now){
  if(!this.active)return;
  try{
   if(this.dirty||(this.failed&&now>=this.retryAt)){
    this.dirty=false;this.resize(this.failed||!this.art);
   }
   this.advance(now);
   if(!this.failed)this.attempts=0;
  }catch(error){
   if(this.active)this.useText(error);
  }finally{
   if(this.active)this.raf=requestAnimationFrame(this.frame);
  }
 }
 advance(now){
  this.readClock(now);
  let local=Math.max(0,this.elapsed-this.origin);
  if(local>=this.timeline.end){
   const last=this.page===this.pages.length-1;
   if(last&&!this.options.freeze){this.options.done();return;}
   if(!last){
    if(this.introLength)this.finishIntro();
    const scheduled=this.origin+this.timeline.end;
    this.page++;this.pendingPage=true;this.beginSentence(this.elapsed-scheduled<180?scheduled:this.elapsed);
    local=Math.max(0,this.elapsed-this.origin);
   }
  }
  if(this.pendingPage){
   this.pendingPage=false;
   if(this.failed)this.updateFallback();else this.compose();
  }
  this.emitCues(local);
  if(this.failed){if(this.introLength&&local>=this.introLength)this.finishIntro();return;}
  const age=local-this.offset;
  if(this.introLength){
   if(local<this.introLength){
    this.atmosphere(now);
    if(age>0)this.fly(age,false);
    this.deck.paint(this,local*SHUFFLE_MS/this.introLength);
    return;
   }
   this.finishIntro();
  }
  const freeze=this.page===this.pages.length-1&&this.options.freeze;
  const leaving=!freeze&&age>=this.hold;
  this.atmosphere(this.soft?0:now);
  if(!this.soft&&this.options.ending)this.finale(age-this.arrive+580);
  if(this.soft||(!leaving&&age>=this.arrive)){
   this.c.globalAlpha=this.soft?(leaving?1-smooth((age-this.hold)/(this.end-this.hold)):smooth(age/this.arrive)):1;
   this.c.drawImage(this.settled,0,0,this.w,this.h);this.c.globalAlpha=1;
   if(!this.soft)this.illuminate(age);
  }else{
   this.fly(age,leaving);
   const opacity=leaving?1-smooth((age-this.hold)/250):smooth((age-this.arrive+380)/380);
   if(opacity>0){this.c.globalAlpha=opacity;this.c.drawImage(this.settled,0,0,this.w,this.h);this.c.globalAlpha=1;}
  }
 }
}
root.NameFormation=NameFormation;
})(globalThis);
