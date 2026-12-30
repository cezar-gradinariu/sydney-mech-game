// The panels without faces, posed in the game itself
import fs from 'node:fs';
import {start} from './open.mjs';
import {player} from '../../../tools/player.mjs';
const R=new URL('../../../',import.meta.url).pathname,O=R+'tests/shots/comic/',{open,stop}=await start();
fs.mkdirSync(O,{recursive:true});
const only=process.argv.slice(2);
// size, weather and time, what to do (h: the hall), then where to look from and at. me: leave your mech in
const J={
 town:{fov:44,do:()=>{},at:[[-66,13,74],[-30,10.5,0]]},
 ridge:{fov:42,do:async h=>{const g=__g;for(let i=0;i<900&&g.mechs.filter(m=>m!==g.me&&m.alive).length<2;i++)g.step(1/30);
  const {U}=await import('/src/ink.js'),s=U.uSun.value,l=Math.hypot(s.x,s.z),d=[s.x/l,s.z/l],n=[-d[1],d[0]];let best=null;
  const T=g.trees.map(t=>[t.x??t[0],t.z??t[1]]).filter(t=>isFinite(t[0]));
  for(let x=-600;x<600;x+=12)for(let z=-600;z<600;z+=12){let c=99;for(const t of T){const u=(t[0]-x)*d[0]+(t[1]-z)*d[1],v=Math.abs((t[0]-x)*n[0]+(t[1]-z)*n[1]);if(u>-6&&u<75)c=Math.min(c,v-u*.28)}
   if(c<0)continue;if(g.sd(x,z)<20)continue;const up=g.terrain(x+d[0]*38,z+d[1]*38)-g.terrain(x,z);const q=up-Math.max(0,up-9)*3-Math.max(0,g.terrain(x+d[0]*120,z+d[1]*120)-g.terrain(x+d[0]*38,z+d[1]*38));if(!best||q>best.q)best={q,x,z,up,c}}
  const {x,z}=best,L=g.mechs.filter(m=>m!==g.me&&m.alive).slice(0,2);
  const a=Math.atan2(d[0],d[1]);L.forEach((m,i)=>{const X=x+d[0]*(34+i*9)+n[0]*(i?9:-7),Z=z+d[1]*(34+i*9)+n[1]*(i?9:-7);m.p.set(X,g.terrain(X,Z)+1,Z);m.yaw=m.ly=a});for(let i=0;i<5;i++)g.step(1/60);
  window.stand0=[[x,g.terrain(x,z)+2.6,z],[x+d[0]*36,g.terrain(x+d[0]*36,z+d[1]*36)+9,z+d[1]*36]];return [best,T.length]},at:[[0,0,0],[1,1,1]]},
 night:{size:[1500,1000],fov:46,time:'night',me:1,do:h=>pose(['me'],[[-28,7]],h,-Math.PI/2),at:[[-58,7,17],[-14,9.5,1]]},
 won:{fov:44,do:h=>{const g=__g;for(let i=0;i<900&&g.mechs.filter(m=>m!==g.me&&m.alive).length<2;i++)g.step(1/30);[[-50,40],[-28,30]].forEach((q,i)=>{const m=g.mechs.filter(m=>m!==g.me&&(m.alive||m.dead))[i];const X=h.x+q[0],Z=h.z+q[1];m.p.set(X,g.terrain(X,Z)+1,Z)});g.step(1/30);for(const m of g.mechs.filter(m=>m!==g.me&&m.alive).slice(0,2))g.hurt(m,'CT',1e6);for(let i=0;i<260;i++)g.step(1/30);return 1},at:[[-66,11,74],[-30,9.5,0]]},
 lost:{fov:46,weather:'rain',do:h=>{const g=__g;for(const s of g.solids.filter(s=>s.kind==='h'&&Math.hypot(s.x-h.x,s.z-h.z)>18))g.kill(s,[.3,.2]);for(let i=0;i<240;i++)g.step(1/30);return 1},at:[[-84,7,45],[-48,6,8]]},
 leak:{size:[1500,1000],fov:50,weather:'rain',time:'night',do:()=>{for(let i=0;i<60;i++)__g.step(1/30)},at:[[-42,6,14],[-4,8.5,0]]},
 door:{do:()=>{},at:[[-44,7,6],[-6,9,-2]]},
};
await Promise.all(Object.entries(J).filter(([k])=>!only.length||only.includes(k)).map(async([n,j])=>{try{
 const page=await open('forest',{size:j.size??[2400,1000]});await page.evaluate(player);
 const r=await page.evaluate(async([j,fn])=>{const g=__g;g.WANT.weather=j.weather??'clear';g.WANT.time=j.time??'day';
  const c=(await import('/src/company.js'));const q=c.shaped;
  playGame({kind:'frilled',squad:0,mission:'c:timber',hand:.4,level:'normal',safe:true,watch:()=>g.S.time>1});
  g.WANT.weather=j.weather??'clear';g.WANT.time=j.time??'day';g.turn(true);g.settle();
  const {hall:h}=await import('/src/hall.js');
  window.pose=(who,at,h,a)=>{const l=who[0]==='me'?[g.me]:g.mechs.filter(m=>m!==g.me&&m.alive).slice(0,at.length);l.forEach((m,i)=>{const x=h.x+at[i][0],z=h.z+at[i][1];m.p.set(x,g.terrain(x,z)+1,z);m.yaw=m.ly=a;if(m===g.me){g.aim.y=a}});for(let i=0;i<4;i++)g.step(1/60);return l.map(m=>[m.kind,m.p.toArray().map(Math.round)])};
  const out=await (0,eval)('('+fn+')')(h);
  if(!j.me){g.me.root.visible=false;if(g.me.disc)g.me.disc.visible=false}else{g.setView();g.step(1/60);g.step(1/60)}
  if(j.fov){g.cam.fov=j.fov;g.cam.updateProjectionMatrix()}
  const [a,b]=j.at,X=p=>[h.x+p[0],g.terrain(h.x+p[0],h.z+p[2])+p[1],h.z+p[2]];
  if(window.stand0){g.cam.position.set(...stand0[0]);g.cam.lookAt(...stand0[1])}else{g.cam.position.set(...X(a));g.cam.lookAt(...X(b))}g.cam.updateMatrixWorld();g.draw();return [out,g.weather?.kind,g.me.p.toArray().map(Math.round)]},[{...j,do:0},j.do.toString()]);
 console.log(n,JSON.stringify(r));
 await page.addStyleTag({content:'body>*:not(canvas){visibility:hidden!important}'});await page.screenshot({path:O+'g-'+n+'.png'});await page.close()}catch(e){console.log(n,e.message.slice(0,400))}}));
await stop();
