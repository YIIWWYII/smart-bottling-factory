import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createDeviceMechanics} from './src/deviceMechanics.js';

test('wash asset effects follow flow, stage and pause without adding per-frame objects',async()=>{
 const bytes=fs.readFileSync('public/models/factory-realistic/wash.glb');
 const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const mechanics=createDeviceMechanics(asset.scene,{stage:'wash'});
 const values={'PT-WASH-01:washFlow':6,'PT-AIR-01:airFlow':80,__washPhase:'rinse'};
 const count=()=>{let n=0;mechanics.group.traverse(()=>n++);return n;};
 const before=count();
 const first=mechanics.update(.1,values);
 assert.equal(first.rinseActive,true);assert.equal(first.airActive,false);
 const spray=mechanics.group.getObjectByName('WaterSprayAssembly');
 const drops=spray.children.find(o=>o.isInstancedMesh);
 const initial=Array.from(drops.instanceMatrix.array);
 const faster=mechanics.update(.1,{...values,'PT-WASH-01:washFlow':20});
 assert.ok(faster.rinseParticleSpeed>first.rinseParticleSpeed);
 assert.notDeepEqual(Array.from(drops.instanceMatrix.array),initial);
 const air=mechanics.update(.1,{...values,__washPhase:'air'});
 assert.equal(air.rinseActive,false);assert.equal(air.airActive,true);
 const off=mechanics.update(.1,{...values,'PT-WASH-01:washFlow':0});
 assert.equal(off.rinseActive,false);
 const paused=mechanics.update(.1,values,()=>false);
 assert.equal(paused.rinseActive,false);assert.equal(paused.airActive,false);
 const stopped=mechanics.update(.1,{...values,'PT-WASH-01:runState':'PAUSED'});
 assert.equal(stopped.rinseActive,false);
 assert.equal(count(),before);mechanics.dispose();assert.equal(mechanics.group.parent,null);
});

test('all six filling streams follow the 75 mm carriage stroke and stop on pause',async()=>{
 const bytes=fs.readFileSync('public/models/factory-realistic/filler.glb');
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const mechanics=createDeviceMechanics(scene,{stage:'filler'}),carriage=scene.getObjectByName('Motion_filler');
 const jets=carriage.children.filter(o=>o.name==='FillingJetCarrier');assert.equal(jets.length,6);
 mechanics.update(.05,{});const streams=jets.map(j=>j.children[0]);assert.ok(streams.every(s=>s.visible));
 const oldY=streams.map(s=>s.getWorldPosition(new Vector3()).y);carriage.position.y-=.075;
 for(const [i,s] of streams.entries())assert.ok(Math.abs(s.getWorldPosition(new Vector3()).y-oldY[i]+.075)<1e-6);
 mechanics.update(.05,{},()=>false);assert.ok(jets.every(j=>j.children.every(m=>!m.visible)));
 mechanics.dispose();assert.ok(jets.every(j=>!j.parent));
});
