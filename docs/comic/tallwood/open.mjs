// Opens the game in a browser nobody sees
import fs from 'node:fs';
import { createRequire } from 'node:module';
const R=new URL('../../../',import.meta.url).pathname,req=createRequire(R+'package.json');
const { chromium } = await import(R+'node_modules/playwright/index.mjs');
const { serve } = await import(R+'tools/serve.mjs');
const { noMouse } = await import(R+'tools/no-mouse.mjs');
const libs={'three.module.min.js':'three/build/three.module.min.js','rapier.mjs':'@dimforge/rapier3d-compat/rapier.mjs','three-pinata.es.js':'@dgreenheck/three-pinata/build/three-pinata.es.js'};
export const OUT=R+'tests/shots/comic/';
export const start=async()=>{
 const server=await serve(0), browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--ignore-gpu-blocklist','--use-angle=metal']});
 const errors=[];
 const open=async(place,{size=[1200,750],saved,init}={})=>{
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]}}), page=await ctx.newPage();
  page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message,(e.stack||'').slice(0,300))});
  page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|404/.test(m.text()))console.log('CONSOLE',m.text().slice(0,300))});
  await page.addInitScript(noMouse);
  await page.addInitScript(()=>Object.assign(window,{__stop:true,__seed:1}));
  if(saved)await page.addInitScript(d=>localStorage.getItem('sumi-mech-campaign')||localStorage.setItem('sumi-mech-campaign',d),saved);
  await page.route(u=>/^http/.test(u.protocol)&&u.hostname!=='127.0.0.1',r=>{const l=Object.keys(libs).find(k=>r.request().url().endsWith('/'+k));return l?r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(R+'node_modules/'+libs[l])}):r.abort()});
  await page.goto(`http://127.0.0.1:${server.address().port}/#${place}`,{timeout:90000});
  await page.waitForFunction('window.__ready',null,{timeout:15000});
  return page;
 };
 const shot=async(page,name)=>{await page.evaluate(()=>__g.draw());await page.screenshot({path:OUT+name+'.png'});};
 const stop=async()=>{await browser.close();server.close();};
 return {open,shot,stop,errors};
};
