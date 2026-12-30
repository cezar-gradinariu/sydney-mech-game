// Lays out the three pages. Needs the pictures of heads.mjs, scenes.mjs and grade.py
import fs from 'node:fs';
const R=new URL('../../../',import.meta.url).pathname,O=R+'tests/shots/comic/';
fs.copyFileSync(new URL('page.html',import.meta.url),O+'page.html');
const { chromium } = await import(R+'node_modules/playwright/index.mjs');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
await Promise.all(['before','won','lost','before.plain','won.plain','lost.plain','before.aussie','won.aussie','lost.aussie'].map(async n=>{const p=await b.newPage({viewport:{width:1200,height:1640},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));await p.goto('file://'+O+'page.html#'+n,{waitUntil:'networkidle'});await p.waitForFunction("document.title==='ok'");await p.waitForLoadState('networkidle');await p.waitForTimeout(400);await p.screenshot({path:O+'page-'+n.replace('.','-')+'.png'})}));await b.close();
