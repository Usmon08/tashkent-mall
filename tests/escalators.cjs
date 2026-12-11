const fs=require('node:fs'),assert=require('node:assert/strict');
fs.mkdirSync('.vercel',{recursive:true});
require('esbuild').buildSync({entryPoints:['src/escalators.ts','src/navigation.ts'],bundle:true,platform:'node',format:'cjs',outdir:'.vercel/unit',outExtension:{'.js':'.cjs'}});
const {boardEscalator,advanceEscalator,escalatorPoint,distanceForZ,escalatorLength,escalator}=require('../.vercel/unit/escalators.cjs');
const {canWalk}=require('../.vercel/unit/navigation.cjs');
for(let floor=0;floor<4;floor++)for(const direction of [1,-1]){
 const from=direction===1?floor:floor+1,x=direction===1?-2.25:1.25,z=direction===1?4.4:13.9;
 let ride=boardEscalator(x,z,from,direction);assert(ride);
 const initial=escalatorPoint(ride.distance);assert(Math.abs(initial.z-z)<1e-9);assert.equal(ride.x,x);
 let previous={x,z,y:from*5},elapsed=0,result;
 for(let step=0;step<2000;step++){
  result=advanceEscalator(ride,1/60);elapsed+=1/60;
  const displacement=Math.hypot(result.z-previous.z,result.y-previous.y);
  assert(displacement<=escalator.beltSpeed/60+1e-8,'passenger teleported');
  assert.equal(result.x,x,'passenger snapped to centre');
  assert(direction*(result.y-previous.y)>=-1e-8,'vertical movement reversed');
  ride=result.ride;previous=result;if(result.done)break;
 }
 assert(result.done);assert(elapsed>14&&elapsed<20,'standing ride speed');
 assert.equal(result.y,ride.targetFloor*5);assert(canWalk(result.x,result.z,ride.targetFloor),'exit blocked');
 assert(!boardEscalator(result.x,result.z,ride.targetFloor,0),'exit reboarded without intent');
}
assert.equal(boardEscalator(-2,4.4,0,0),null);assert.equal(boardEscalator(-2,4.4,0,-1),null);
assert.equal(boardEscalator(-2,4.4,4,1),null);assert.equal(boardEscalator(1,13.8,0,-1),null);
assert.equal(boardEscalator(-3,4.4,0,1),null);assert(!canWalk(0,9,1),'shaft is walkable');
for(const z of [3.9,4.4,5,8,13,13.9,14.1])assert(Math.abs(escalatorPoint(distanceForZ(z)).z-z)<1e-8);
assert.equal(escalatorPoint(escalatorLength).y,5);
for(let floor=1;floor<5;floor++)for(const x of [-4.2,3.4])for(let z=4;z<=14;z+=.1)assert(canWalk(x,z,floor),'landing bypass blocked');
const ride=boardEscalator(-2,4.4,0,1);assert(advanceEscalator(ride,.1,0,1).ride.distance>advanceEscalator(ride,.1).ride.distance);
console.log('PASS all four floor links both ways: no snaps, continuous height, standing transport, real speed, open exits, shaft barriers and directional boarding');
