const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');
const people = [{id:'1',name:'同名',dept:'甲'},{id:'2',name:'同名',dept:'乙'},{id:'3',name:'丙',dept:'甲'}];
test('未设份数不能抽奖',()=>{const s=C.create(people);assert.throws(()=>C.draw(s,'p4',1),/名额/)});
test('拒绝超出名额和非整数人数',()=>{const s=C.create(people);s.prizes[0].total=1;assert.throws(()=>C.draw(s,'p4',2),/剩余/);assert.throws(()=>C.draw(s,'p4',0),/人数/)});
test('同名独立且所有奖项不重复',()=>{let s=C.create(people);s.prizes[0].total=2;s=C.draw(s,'p4',2,()=>0);assert.equal(new Set(s.rounds[0].people.map(p=>p.id)).size,2);s.prizes[1].total=1;s=C.draw(s,'p3',1,()=>0);assert.equal(new Set(s.rounds.flatMap(r=>r.people.map(p=>p.id))).size,3);assert.equal(C.eligible(s).length,0);});
test('抽奖不修改输入状态，结果可以恢复',()=>{const s=C.create(people);s.prizes[0].total=1;const next=C.draw(s,'p4',1,()=>0);assert.equal(s.rounds.length,0);assert.deepEqual(C.validate(JSON.parse(JSON.stringify(next))),next)});
test('损坏或重复中奖备份被拒绝',()=>{const s=C.create(people);s.prizes[0].total=2;const next=C.draw(s,'p4',1,()=>0);next.rounds.push({...next.rounds[0],id:'other'});assert.throws(()=>C.validate(next));assert.throws(()=>C.validate({}));});
