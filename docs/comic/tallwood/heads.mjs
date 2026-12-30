// The faces, drawn from the heads in tools/models/faces. heads.json: name, who, degrees turned, expression
import fs from 'node:fs';
import { createRequire } from 'node:module';
const R=new URL('../../../',import.meta.url).pathname,O=R+'tests/shots/comic/';
fs.mkdirSync(O,{recursive:true});
const { chromium } = await import(R+'node_modules/playwright/index.mjs');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--ignore-gpu-blocklist','--use-angle=metal']});
let gl=fs.readFileSync(R+'node_modules/three/examples/jsm/loaders/GLTFLoader.js','utf8').replace("from '../utils/","from '/nm/three/examples/jsm/utils/");
// expressions come out wrong unless this is off while sparse values go in
gl=gl.replace("				for ( let i = 0, il = sparseIndices.length;","				const keepN = bufferAttribute.normalized; bufferAttribute.normalized = false;\n				for ( let i = 0, il = sparseIndices.length;").replace(/(if \( itemSize >= 5 \) throw new Error\([^\n]*\n\s*\})/,"$1\n bufferAttribute.normalized = keepN;");
if(!gl.includes('normalized = keepN'))throw 'loader';
const type=f=>/\.m?js$/.test(f)?'text/javascript':/html$/.test(f)?'text/html':/png$/.test(f)?'image/png':'application/octet-stream';
export const page=async(who)=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',who,e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
 await p.route('**/*',r=>{const u=new URL(r.request().url()).pathname;
  const f=u=='/'?R+'docs/comic/heads.html':u.startsWith('/nm/')?R+'node_modules/'+u.slice(4):u.startsWith('/f/')?R+'tools/models/faces/'+u.slice(3):null;
  if(u=='/GLTFLoader.js')return r.fulfill({contentType:'text/javascript',body:gl});
  return f&&fs.existsSync(f)?r.fulfill({contentType:type(f),body:fs.readFileSync(f)}):r.fulfill({status:404,body:''})});
 await p.goto('http://comic.test/');await p.waitForFunction('window.ready');return p};
// name, who, yaw, expression, zoom, light from
const L=JSON.parse(fs.readFileSync(new URL('heads.json',import.meta.url)));
const by={};for(const l of L)(by[l[1]]??=[]).push(l);
await Promise.all(Object.entries(by).map(async([w,l])=>{const p=await page(w);await p.evaluate(f=>load(f),w+'.glb');
 for(const [n,,yaw,f,lx=-.9,tilt=0] of l){const d=await p.evaluate(([yaw,f,lx,tilt])=>{U.st.value=1;U.bgOn.value=0;face(f);shot(yaw,'x',1,lx,tilt);shot(yaw,'x',1,lx,tilt);return document.querySelector('canvas').toDataURL('image/png')},[yaw,f,lx,tilt]);
  fs.writeFileSync(O+n+'.png',Buffer.from(d.split(',')[1],'base64'))}}));
await b.close();
