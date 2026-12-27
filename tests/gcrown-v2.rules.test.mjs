import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {ref,set,get,update,remove} from 'firebase/database';import fs from 'node:fs';
const e=await initializeTestEnvironment({projectId:'demo-fw-gcrown',database:{host:'127.0.0.1',port:Number(process.env.GCROWN_EMULATOR_PORT||19111),rules:fs.readFileSync(process.env.GCROWN_FULL_RULES||'rules.json','utf8')}});
try{
const h=e.authenticatedContext('host').database(),g=e.authenticatedContext('guest').database(),o=e.authenticatedContext('outside').database(),u=e.unauthenticatedContext().database(),path='gcrown/v2/rooms/1234';
const hp={id:'host',name:'Host',index:0,x:0,y:0,score:0,actions:0,shield:false},gp={id:'guest',name:'Guest',index:1,x:4,y:4,score:0,actions:0,shield:false};
const initial={authVersion:2,slots:{s0:'host'},host:'host',started:false,gameMode:'score',settings:{boardSize:5,maxActions:30},maxActions:30,turn:0,currentPlayer:0,crownX:2,crownY:2,players:{host:hp}};
await assertFails(set(ref(u,path),initial));await assertSucceeds(set(ref(h,path),initial));
await assertSucceeds(get(ref(g,path)));let joined={...initial,slots:{s0:'host',s1:'guest'},players:{host:hp,guest:gp}};
await assertFails(set(ref(g,path),{...joined,players:{host:{...hp,score:999},guest:gp}}));
await assertSucceeds(set(ref(g,path),joined));
// Lobby departure retains the other participant's state and transfers host.
const lobby='gcrown/v2/rooms/4321';await assertSucceeds(set(ref(h,lobby),initial));await assertSucceeds(set(ref(g,lobby),joined));await assertSucceeds(set(ref(h,lobby),{...joined,host:'guest',slots:{s1:'guest'},players:{guest:gp}}));await assertSucceeds(remove(ref(g,lobby)));
await assertFails(set(ref(o,path),{...joined,players:{host:hp}}));
await assertFails(set(ref(g,path),{...joined,started:true}));let started={...joined,started:true,finished:false};
await assertSucceeds(set(ref(h,path),started));await assertFails(get(ref(o,path)));
let moved={...started,turn:1,currentPlayer:1,players:{...started.players,host:{...hp,x:1,actions:1}}};
await assertFails(set(ref(g,path),moved));await assertFails(set(ref(h,path),{...moved,players:{host:moved.players.host}}));
await assertFails(set(ref(h,path),{...moved,players:{...moved.players,guest:{...gp,score:999}}}));await assertSucceeds(set(ref(h,path),moved));
let left={...moved,players:{...moved.players,guest:{...gp,left:true,actions:30}},currentPlayer:0};
await assertSucceeds(set(ref(g,path),left));await assertFails(set(ref(o,'gcrown/rooms/1234'),initial));
console.log('PASS GCrown create/join/host start/turn/leave + deny unauth, outsider, forged player mutation, out-of-turn, roster delete, legacy');
}finally{await e.cleanup()}
