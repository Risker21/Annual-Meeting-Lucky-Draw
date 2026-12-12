(function(root){
'use strict';
const Base=root.Sound;
// Small local sound palette. Noise is reused; the envelopes run on the audio clock.
class Accents {
 constructor(ctx,out){
  this.ctx=ctx;this.out=out;
  this.noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2.5),ctx.sampleRate);
  const samples=this.noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  this.reset();
 }
 reset(){
  const t=this.ctx.currentTime;
  if(this.bus){
   const previous=this.bus;previous.gain.setTargetAtTime(0,t,.023);
   setTimeout(()=>previous.disconnect(),180);
  }
  this.bus=this.ctx.createGain();this.bus.connect(this.out);
 }
 voice(t,length,from,to,level,attack=0.006,pan=0,noise=false){
  const ctx=this.ctx,gain=ctx.createGain(),p=ctx.createStereoPanner();
  const source=noise?ctx.createBufferSource():ctx.createOscillator();
  let pitch;
  if(noise){
   source.buffer=this.noise;source.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.82;
   source.connect(filter);filter.connect(gain);pitch=filter.frequency;
  }else{source.connect(gain);pitch=source.frequency;}
  pitch.setValueAtTime(from,t);pitch.exponentialRampToValueAtTime(to,t+length*.8);
  p.pan.setValueAtTime(pan,t);p.pan.linearRampToValueAtTime(pan*.35,t+length);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  gain.connect(p);p.connect(this.bus);source.start(t);source.stop(t+length+.02);
 }
 hit(t,v){
  this.voice(t,.54,132,46,.42*v);
  this.voice(t,.32,218,99,.18*v,.004);
  this.voice(t,.14,1120,340,.21*v,.003,0,true);
 }
 bell(t,hz,v,pan=0){
  for(const [harmonic,amp,decay] of [[1,1,1.42],[2.01,.34,.79],[3.04,.13,.36],[4.16,.055,.18]]){
   this.voice(t,decay,hz*harmonic,hz*harmonic*.999,v*amp,.009,pan);
  }
 }
 play(kind,duration=1.5,delay=.009){
  const t=this.ctx.currentTime+Math.max(0,delay);
  switch(kind){
   case 'deal':
    this.voice(t,.19,1950,470,.16,.039,-.42,true);
    this.voice(t+.073,.15,2400,570,.11,.022,.42,true);break;
   case 'gather':
    this.voice(t,.53,490,1420,.19,.12,-.58,true);
    this.voice(t+.052,.48,640,1980,.16,.13,.58,true);break;
   case 'sweep':
    this.voice(t,duration,330,2870,.24,duration*.76,0,true);break;
   case 'seal':
    this.hit(t,.65);this.bell(t,660,.13,-.12);this.bell(t+.065,990,.085,.18);break;
   case 'glint':
    this.bell(t,1320,.055,-.29);this.bell(t+.076,1760,.043,.32);break;
   case 'scatter':
    this.voice(t,.54,2300,410,.18,.046,.48,true);
    this.voice(t+.07,.58,1580,360,.145,.052,-.48,true);break;
   case 'leftBloom':case 'rightBloom':{
    const pan=kind==='leftBloom'?-.52:.52;
    this.voice(t,.85,2050,390,.23,.01,pan,true);
    this.voice(t,.61,116,49,.20,.007,pan);
    for(let j=0;j<6;j++)this.voice(t+.09+j*.076,.10,3800,1380,.09,.002,pan,true);
    break;
   }
   case 'gold':this.bell(t,880,.086,-.24);this.bell(t+.105,1320,.054,.29);break;
   case 'launch':this.hit(t,1);this.voice(t,.54,340,2400,.19,.18,0,true);break;
   case 'beat':this.hit(t,.34);break;
   case 'roll':{
    const count=Math.max(4,Math.round(duration*8));
    this.voice(t,duration,240,3300,.22,duration*.81,0,true);
    for(let i=0;i<count;i++){
     const k=i/count,at=t+duration*.88*(1-(1-k)**1.6);
     this.voice(at,.16,200,116,.078+.12*k,.003,i%2?.22:-.22);
     this.voice(at,.075,2100,630,.066+.064*k,.002,i%2?.26:-.26,true);
    }
    break;
   }
   case 'reveal':
    this.hit(t,1.16);this.voice(t,1.45,5200,680,.25,.022,0,true);
    [660,880,1320,1760].forEach((hz,i)=>this.bell(t+i*.079,hz,.092-i*.011,i*.22-.32));break;
  }
 }
}
root.GalaAccents=Accents;
// Layer soft passes of air and paper. Each pass tapers to silence, including across the loop seam.
class CardSpin {
 constructor(ctx,output){
  this.ctx=ctx;this.level=ctx.createGain();this.level.connect(output);
  this.style='silk';this.buffers=new Map();this.source=null;
 }
 texture(style){
  if(this.buffers.has(style))return this.buffers.get(style);
  const paper=style==='paper',rate=24000,n=rate*8;
  const loop=this.ctx.createBuffer(2,n,rate),left=loop.getChannelData(0),right=loop.getChannelData(1);
  // Stable timbre on every machine and each replay. This generator is local to the sound.
  let seed=45971;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const coeff=hz=>1-Math.exp(-2*Math.PI*hz/rate);
  function pass(start,length,lowHz,highHz,amp,pan,drift,attack){
   const frames=Math.round(length*rate),first=Math.round(start*rate);
   let a=0,b=0,c=0,d=0;
   const lo=coeff(lowHz),hi=coeff(highHz);
   for(let k=0;k<frames;k++){
    const u=k/frames,i=(first+k+n)%n;
    const x=random()+random()-1;
    const cut=hi*(1.12-.4*u);
    a+=cut*(x-a);b+=cut*(a-b);c+=lo*(b-c);d+=lo*(c-d);
    const phase=u<attack?u/attack:(1-u)/(1-attack);
    const envelope=phase*phase*(3-2*phase);
    const v=(b-d)*envelope*amp,p=pan+drift*(u-.5);
    left[i]+=v*(1-p);right[i]+=v*(1+p);
   }
  }
  for(let j=0;j<16;j++){
   const dir=j%2?1:-1,at=j*.5+random()*.064;
   const weight=(.83+.28*random())*(j%4===0?1.18:1);
   pass(at-.17,.66+random()*.18,150,615+random()*200,weight*(paper?.33:.53),dir*.08,dir*.65,.44);
   pass(at+.045,.30+random()*.09,470,1380+random()*300,weight*.24,-dir*.13,-dir*.55,.32);
   const count=paper?4:2;
   for(let k=0;k<count;k++){
    const delay=paper?[0,.093,.171,.307][k]:[0,.125][k];
    const strength=(k===0?1:.48+random()*.23)*(paper?.55:.26);
    pass(at+.109+delay+random()*.012,paper?.104:.152,680,1850+random()*1000,weight*strength,dir*(.27-.13*k),dir*.21,paper?.19:.3);
   }
  }
  // Match perceived levels when switching sounds, with extra headroom for the drum roll.
  let sum=0,peak=0;
  for(let i=0;i<n;i++){
   sum+=left[i]**2+right[i]**2;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  }
  const scale=Math.min(.48/peak,(paper?.043:.039)/Math.sqrt(sum/(2*n)));
  for(let i=0;i<n;i++){left[i]*=scale;right[i]*=scale;}
  this.buffers.set(style,loop);return loop;
 }
 speed(ratio){
  if(!this.source)return;
  const t=this.ctx.currentTime,r=Math.max(0,Math.min(1,ratio));
  if(Math.abs(this.ratio-r)<.002)return;
  this.ratio=r;
  this.source.playbackRate.setTargetAtTime(.48+.52*r,t,.06);
  this.envelope.gain.setTargetAtTime(.15+.85*r,t,.072);
 }
 start(ratio){
  if(this.source)return;
  const source=this.ctx.createBufferSource(),env=this.ctx.createGain();
  source.buffer=this.texture(this.style);source.loop=true;source.playbackRate.value=.48+.52*ratio;
  env.gain.value=0;source.connect(env);env.connect(this.level);
  this.source=source;this.envelope=env;this.ratio=-1;source.start();this.speed(ratio);
 }
 stop(brake=false){
  if(!this.source)return;
  const t=this.ctx.currentTime,d=brake?.51:.075;
  const source=this.source,env=this.envelope;
  for(const param of [source.playbackRate,env.gain]){
   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
   else{const v=param.value;param.cancelScheduledValues(t);param.setValueAtTime(v,t);}
  }
  if(brake){
   source.playbackRate.exponentialRampToValueAtTime(.46,t+d);
   env.gain.setTargetAtTime(0,t,.115);
  }else env.gain.linearRampToValueAtTime(0,t+d);
  source.stop(t+d+.01);source.onended=()=>env.disconnect();this.source=null;
 }
}
root.GalaCardSpin=CardSpin;
// Find strong transients locally, using short low-rate energy windows and a refractory gap.
async function localCues(blob){
 const decoder=new OfflineAudioContext(1,1,11025);
 const buffer=await decoder.decodeAudioData(await blob.arrayBuffer());
 const hop=Math.round(buffer.sampleRate*.02),channel=buffer.getChannelData(0);
 let base=0,previous=0,last=0;const peaks=[];
 for(let i=0;i+hop<channel.length;i+=hop){
  let power=0;
  for(let j=i;j<i+hop;j++){
   const x=channel[j];power+=x*x+1.6*(x-last)**2;last=x;
  }
  const energy=Math.sqrt(power/hop),rise=(energy-previous*.58-base*.42)/(base+.023);
  base+=.085*(energy-base);previous=energy;
  if(rise<.19||energy<.016)continue;
  const at=i/buffer.sampleRate,prev=peaks[peaks.length-1];
  if(!prev||at-prev.at>=.31)peaks.push({at,rise});
  else if(rise>prev.rise){prev.at=at;prev.rise=rise;}
 }
 return peaks.map(p=>p.at);
}
class ShowSound extends Base{
 constructor(){
  super();this.spinStyle='silk';this.spinVolume=.78;this.token=0;this.lastTime=-1;this.pulse=0;this.pendingReveal=null;
  this.mix=new Map();this.tick=this.tick.bind(this);requestAnimationFrame(this.tick);
 }
 init(){if(this.ctx)return;super.init();this.accents=new Accents(this.ctx,this.effect);
  this.spin=new CardSpin(this.ctx,this.master);this.spin.style=this.spinStyle;this.spin.level.gain.value=this.spinVolume;
 }
 setSpinStyle(value){
  this.spinStyle=value==='paper'?'paper':'silk';
  if(!this.spin||this.spin.style===this.spinStyle)return;
  this.spin.style=this.spinStyle;
  if(this.previewing){
   this.spin.stop();
   if(this.previewStart!==null)this.beginPreview();
  }
 }
 setSpinVolume(value){
  this.spinVolume=value;
  if(this.spin)this.spin.level.gain.setTargetAtTime(value,this.ctx.currentTime,.025);
 }
 stopPreview(){
  if(!this.previewing)return;
  this.previewing=false;clearTimeout(this.previewTimer);this.spin.stop();
  if(this.soloTrack)this.soloTrack.muted=this.wasMuted;
  this.soloTrack=null;this.onPreview?.(false);
 }
 async previewSpin(){
  if(this.previewing){this.stopPreview();return;}
  this.init();this.previewing=true;this.previewStart=null;this.onPreview?.(true);
  this.soloTrack=this.audio||this.sceneAudio;
  if(this.soloTrack){this.wasMuted=this.soloTrack.muted;this.soloTrack.muted=true;}
  try{await this.ctx.resume();}catch(e){this.stopPreview();throw e;}
  if(!this.previewing)return;
  this.beginPreview();
 }
 beginPreview(){
  clearTimeout(this.previewTimer);
  this.previewStart=this.ctx.currentTime;this.spin.start(.06);
  this.previewTimer=setTimeout(()=>{
   this.spin.stop(true);this.previewTimer=setTimeout(()=>this.stopPreview(),620);
  },3900);
 }
 updateSpin(){
  if(!this.spin||this.ctx.state!=='running')return;
  if(this.previewing){if(this.previewStart===null)return;this.spin.speed(1-.94*Math.exp(-4.5*(this.ctx.currentTime-this.previewStart)));return;}
  if(!this.running||!this.enabled||!this.spinVolume){this.spin.stop();return;}
  const speed=this.spinSpeed?.()??1;
  if(!this.spin.source)this.spin.start(speed);
  this.spin.speed(speed);
 }
 initScenes(){if(this.sceneTracks)return;super.initScenes();for(const a of Object.values(this.sceneTracks))a.load();}
 accent(kind,duration,delay){
  if(this.enabled&&this.ctx?.state==='running'&&this.fxVolume>0)this.accents.play(kind,duration,delay);
 }
 formationClock(){
  const track=this.audio||this.sceneAudio;
  const cues=this.audio?this.customCues:root.MUSIC_CUES?.[this.scene];
  const playing=this.enabled&&track&&!track.paused&&!track.seeking&&track.readyState>=2;
  return {track:playing?track:null,ms:playing?track.currentTime*1000:0,
   period:Number.isFinite(track?.duration)&&track.duration>0?track.duration*1000:30000,cues};
 }
 async startShow(scene,position=0){
  // Resume and play within the original user gesture, including when autoplay was denied.
  this.init();this.stopPreview();this.accents.reset();this.scene=scene;
  this.enabled=true;this.next=this.ctx.currentTime+.08;
  const activation=this.ctx.resume();activation.catch(()=>{});
  const audio=this.audio;
  if(audio){audio.currentTime=position;await audio.play();}
  else await this.playScene(scene,true,position);
 }
 cancelShow(){this.accents?.reset();}

 stopScenes(){
  this.token++;this.mix.clear();
  if(this.sceneTracks)for(const a of Object.values(this.sceneTracks))a.pause();
  this.sceneAudio=null;
 }
 async playScene(name,restart=false,position=0){
  if(!this.enabled||this.audio)return;
  this.initScenes();const next=this.sceneTracks[name]||this.sceneTracks.idle;
  if(!restart&&this.sceneAudio===next&&!next.paused)return;
  const token=++this.token;this.sceneAudio=next;this.lastTime=-1;
  next.currentTime=position;next.volume=0;
  try{await next.play();}
  catch(e){if(token!==this.token)return;this.stopScenes();throw e;}
  if(token!==this.token){if(this.sceneAudio!==next&&!this.mix.has(next))next.pause();return;}
  const start=performance.now(),duration=name==='revealed'?260:480;
  for(const [track,m] of this.mix)if(track!==next)this.mix.set(track,{start,duration,from:m.level,level:m.level,out:true});
  this.mix.set(next,{start,duration,level:0,out:false});
 }
 updateMix(now){
  for(const [track,m] of this.mix){
   const k=Math.max(0,Math.min(1,(now-m.start)/m.duration));
   if(k===1&&m.out){track.pause();this.mix.delete(track);continue;}
   m.level=m.out?m.from*Math.cos(k*Math.PI*.5):Math.sin(k*Math.PI*.5);
   const gain=this.scene==='running'&&this.spinVolume>0 ? .77 : 1;
   const duck=this.pendingReveal?.78:1;
   track.volume=Math.min(1,this.musicVolume*m.level*gain*duck);
  }
 }
 async enable(value){
  this.init();this.stopPreview();this.enabled=value;
  if(!value){this.spin.stop();this.audio?.pause();this.stopScenes();this.accents.reset();await this.ctx.suspend();return;}
  await this.ctx.resume();if(!this.enabled)return;
  this.next=this.ctx.currentTime+.08;
  if(this.audio)await this.audio.play();else await this.playScene(this.scene);
  if(this.running)this.accent('launch');
 }
 schedule(){if(!this.enabled||this.ctx.state!=='running'||this.sceneAudio||this.audio)return;super.schedule();}
 tick(now){
  this.updateMix(now);this.updateSpin();
  if(this.audio)this.audio.volume=this.musicVolume*(this.running&&this.spinVolume>0 ? .77 : 1);
  let beat=false;const a=this.audio||this.sceneAudio;
  if(this.enabled&&a&&!a.paused){
   const time=a.currentTime,previous=time<this.lastTime?-1:this.lastTime;
   const points=(this.audio?this.customCues:root.MUSIC_CUES?.[this.scene])||[];
   if(time<this.lastTime||this.lastTime<0)this.nextPulse=0;
   while(this.nextPulse<points.length&&points[this.nextPulse]<=time){
    if(points[this.nextPulse]>previous&&time-points[this.nextPulse]<.13)beat=true;
    this.nextPulse++;
   }
   this.lastTime=time;
  }
  const elapsed=Math.max(0,now-(this.lastFrame||now));this.lastFrame=now;
  this.pulse=beat?1:this.pulse*Math.exp(-elapsed/119);
  const value=document.body.classList.contains('soft')?'0':this.pulse.toFixed(3);
  if(value!==this.previousPulse){document.documentElement.style.setProperty('--music-pulse',value);this.previousPulse=value;}
  if(beat){if(this.scene==='running')this.accent('beat');this.onBeat?.(this.scene);}
  if(this.pendingReveal){
   const p=this.pendingReveal,heard=this.enabled&&!this.audio&&a===this.sceneTracks?.revealed&&!a.paused;
   const due=heard?a.currentTime>=p.at:performance.now()-p.start>=1500;
   if(due||performance.now()-p.start>4500){this.pendingReveal=null;p.done();}
  }
  requestAnimationFrame(this.tick);
 }
 cueReveal(done,soft){
  this.pendingReveal=null;this.spin?.stop(!soft);this.accents?.reset();
  if(soft){this.setScene('revealed').catch(()=>{});setTimeout(done,250);return;}
  const at=root.MUSIC_CUES?.revealAt||2.26;
  this.pendingReveal={done,start:performance.now(),at};
  this.setScene('revealed').catch(()=>{});this.accent('roll',this.audio?1.5:at);
 }
 async custom(blob){
  await super.custom(blob);this.customCues=null;this.lastTime=-1;
  if(!blob)return;
  this.stopScenes();const current=this.audio;
  // Decoding a long file is optional. Playback and visuals are ready immediately.
  if(current.duration>900)return;
  localCues(blob).then(points=>{
   if(this.audio!==current)return;
   this.customCues=points;this.lastTime=-1;
  }).catch(()=>{});
 }
 celebrate(){this.accents?.reset();this.accent('reveal');}
}
root.Sound=ShowSound;
})(globalThis);
