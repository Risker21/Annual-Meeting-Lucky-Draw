(function(root){
'use strict';
const definitions=[['p4','四等奖','金玉满堂奖'],['p3','三等奖','龙腾虎跃奖'],['p2','二等奖','福星高照奖'],['p1','一等奖','锦鲤本鲤奖']];
function create(people){return {version:1,title:'羊年大吉',people:structuredClone(people),prizes:definitions.map(([id,level,name])=>({id,level,name,total:null,batch:1})),rounds:[]};}
function eligible(s){const used=new Set(s.rounds.flatMap(r=>r.people.map(p=>p.id)));return s.people.filter(p=>!used.has(p.id));}
function remaining(s,id){const p=s.prizes.find(p=>p.id===id);return p.total===null?null:p.total-s.rounds.filter(r=>r.prizeId===id).reduce((n,r)=>n+r.people.length,0);}
function check(s,id,count){const p=s.prizes.find(p=>p.id===id);if(!p||!Number.isInteger(p.total)||p.total<1)throw Error('请先在设置中填写该奖项的总名额');if(!Number.isInteger(count)||count<1)throw Error('本轮人数必须为正整数');if(count>remaining(s,id))throw Error('本轮人数超过奖项剩余名额');if(count>eligible(s).length)throw Error('剩余未中奖人数不足');}
function randomInt(max){const limit=Math.floor(4294967296/max)*max;let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0];}while(n>=limit);return n%max;}
function draw(s,id,count,rng=randomInt){check(s,id,count);const next=structuredClone(s),pool=eligible(s),picked=[];for(let i=0;i<count;i++){const index=rng(pool.length);if(!Number.isInteger(index)||index<0||index>=pool.length)throw Error('随机数无效');picked.push(pool.splice(index,1)[0]);}next.rounds.push({id:crypto.randomUUID(),prizeId:id,time:new Date().toISOString(),people:picked});return next;}
function validate(s){
 const fail=()=>{throw Error('备份数据不完整或包含无效记录');};
 if(!s||s.version!==1||typeof s.title!=='string'||s.title.length>60||!Array.isArray(s.people)||s.people.length<1||s.people.length>10000||!Array.isArray(s.prizes)||s.prizes.length!==4||!Array.isArray(s.rounds))fail();
 const ids=new Map();for(const p of s.people){if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||typeof p.dept!=='string'||p.dept.length>150)fail();ids.set(p.id,p);}
 for(let i=0;i<4;i++){const p=s.prizes[i],d=definitions[i];if(p.id!==d[0]||p.level!==d[1]||p.name!==d[2]||!(p.total===null||Number.isInteger(p.total)&&p.total>=0&&p.total<=10000)||!Number.isInteger(p.batch)||p.batch<1||p.batch>10000)fail();}
 const won=new Set(),roundIds=new Set();for(const r of s.rounds){if(typeof r.id!=='string'||roundIds.has(r.id)||!definitions.some(p=>p[0]===r.prizeId)||!Number.isFinite(Date.parse(r.time))||!Array.isArray(r.people)||!r.people.length)fail();roundIds.add(r.id);for(const p of r.people){const original=ids.get(p.id);if(!original||won.has(p.id)||p.name!==original.name||p.dept!==original.dept)fail();won.add(p.id);}}
 for(const p of s.prizes){if(remaining(s,p.id)<0||p.total===null&&s.rounds.some(r=>r.prizeId===p.id))fail();}return s;
}
const api={create,eligible,remaining,check,draw,validate};if(typeof module!=='undefined')module.exports=api;else root.Lottery=api;
})(globalThis);
