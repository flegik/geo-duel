/** Playwright against an isolated production build and the actual duel SQL in PGlite. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createServer, type IncomingMessage} from 'node:http';
import path from 'node:path';
import {WebSocketServer} from 'ws';
import {colorFlags, colorSoloKey} from '../src/colorFlagGame';
import {editableFlagPaint, replaceFlagPaint} from '../src/colorFlagSvg';
import type {HexColor} from '../src/colorScoring';
import {createColorDuelTestDb, localDuelRequest} from './color-flag-sql-fixture';

const {chromium,devices,webkit}=await import(process.env.GEODUEL_PLAYWRIGHT_MODULE??'playwright');
const db=await createColorDuelTestDb();
const dist=path.resolve(process.env.GEODUEL_BROWSER_DIST??'dist-browser');
const origin='http://127.0.0.1:4141';
const colors=['BA','GB','DE','CY','NP'];
const mime:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css',
 '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const startById=new Map(colorFlags.map(flag=>[flag.id,flag.starts[0]]));
const fixtureSvg=colorFlags.map(flag=>{
 const svg=readFileSync('public'+flag.asset,'utf8');
 return {id:flag.id,hex:flag.starts[0],editable:replaceFlagPaint(svg,flag,editableFlagPaint),
  literal:replaceFlagPaint(svg,flag,flag.starts[0])};
});
const messages: {action:string;payload:Record<string,unknown>}[]=[];
const tokens=new Map<string,string>();
const subscribers=new Set<{socket:any;topic:string;id:number;roomId:string}>();
const broadcast=(roomId:string,version:number)=>{
 for(const {socket,topic,id,roomId:subscribedRoom} of subscribers){
  if(subscribedRoom!==roomId||socket.readyState!==1)continue;
  socket.send(JSON.stringify({topic,event:'postgres_changes',payload:{ids:[id],data:{schema:'public',table:'duel_events',
   type:'UPDATE',commit_timestamp:new Date().toISOString(),record:{room_id:roomId,version},
   old_record:{room_id:roomId},columns:[{name:'room_id',type:'uuid'},{name:'version',type:'int8'}]}}}));
 }
};
const json=async(req:IncomingMessage)=>{
 const buffers=[];
 for await(const chunk of req)buffers.push(chunk);
 return JSON.parse(Buffer.concat(buffers).toString('utf8')||'{}');
};
const send=(res:any,value:unknown)=>{res.setHeader('content-type','application/json');res.end(JSON.stringify(value));};
const inspectRoom=(data:any)=>{
 if(data?.id&&typeof data.revision==='number')broadcast(data.id,data.revision);
};
const server=createServer((req,res)=>void (async()=>{
 const url=new URL(req.url!,origin);
 if(url.pathname==='/_vectors'){send(res,fixtureSvg);return;}
 if(url.pathname==='/auth/v1/signup'){
  await json(req);
  const id=randomUUID(), exp=Math.floor(Date.now()/1000)+3600;
  const encode=(o:object)=>Buffer.from(JSON.stringify(o)).toString('base64url');
  const token=encode({alg:'HS256'})+'.'+encode({sub:id,exp,role:'authenticated'})+'.fixture';
  tokens.set(token,id);
  send(res,{access_token:token,refresh_token:randomUUID(),token_type:'bearer',expires_in:3600,expires_at:exp,
   user:{id,aud:'authenticated',role:'authenticated',is_anonymous:true,user_metadata:{},app_metadata:{},created_at:new Date().toISOString()}});
  return;
 }
 if(url.pathname==='/rest/v1/rpc/geoduel'||url.pathname==='/functions/v1/game'){
  const user=tokens.get(req.headers.authorization?.replace(/^Bearer /,'')??'');
  if(!user){res.statusCode=401;send(res,{error:'Test session missing'});return;}
  const {action,payload}=await json(req);
  messages.push({action,payload});
  const data=await localDuelRequest(db,user,action,payload,{gateway:url.pathname==='/functions/v1/game'});
  send(res,data);
  if(!['profile','active','stats','snapshot'].includes(action))inspectRoom(data);
  if(action==='rematch'&&data?.id&&payload.roomId){
   const old=await localDuelRequest(db,user,'snapshot',payload);
   inspectRoom(old);
  }
  return;
 }
 const file=path.resolve(dist,url.pathname==='/'?'index.html':'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(dist+path.sep)){res.statusCode=404;res.end();return;}
 res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');
 try{res.end(readFileSync(file));}catch{res.statusCode=404;res.end();}
})().catch(error=>{console.error(error);res.statusCode=500;send(res,{error:'Isolated test backend error'});}));
const realTime=new WebSocketServer({server,path:'/realtime/v1/websocket'});
let nextSubscription=0;
let rejectedSubscriptions=0;
realTime.on('connection',socket=>{
 socket.on('message', buffer=>{
  const message=JSON.parse(buffer.toString('utf8'));
  const {topic,event,payload,ref,join_ref}=message;
  let response={};
  if(event==='phx_join'){
   if(!tokens.has(payload.access_token)){
    rejectedSubscriptions++;
    socket.send(JSON.stringify({topic,event:'phx_reply',payload:{status:'error',response:{reason:'Missing guest token'}},ref,join_ref}));
    return;
   }
   const changes=payload.config?.postgres_changes??[];
   response={postgres_changes:changes.map((change:any)=>{
    const id=++nextSubscription;
    subscribers.add({socket,topic,id,roomId:String(change.filter).split('=eq.').at(-1)!});
    return {...change,id};
   })};
  }
  if(event==='phx_leave')for(const s of subscribers)if(s.socket===socket&&s.topic===topic)subscribers.delete(s);
  socket.send(JSON.stringify({topic,event:'phx_reply',payload:{status:'ok',response},ref,join_ref}));
 });
 socket.on('close',()=>{for(const s of subscribers)if(s.socket===socket)subscribers.delete(s);});
});
await new Promise<void>((resolve,reject)=>server.once('error',reject).listen(4141,'127.0.0.1',resolve));

async function openSolo(page:any) {
 await page.getByRole('navigation').getByRole('button',{name:'Singleplayer'}).click();
 await page.getByRole('button',{name:/Color the Flag/}).click();
}
const nextName=/Nächste Flagge|Spiel abschließen/;
const ready=(page:any)=>page.getByRole('button',{name:'Farbe bestätigen'});
const seed={puzzles:colors.map(id=>({id,start:startById.get(id)!})),guesses:[],cursor:0};
const minCount=async(page:any)=>{const less=page.getByRole('button',{name:'Eine Flagge weniger'});while(await less.isEnabled())await less.click();};

async function checkBrowser(browser:any, device:any, label:string, offline:boolean){
 const context=await browser.newContext(device);
 const page=await context.newPage();
 page.setDefaultTimeout(16000);
 try{
  await page.goto(origin);
  const manifest=await page.evaluate(async()=>{
   const href=document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href;
   return (await fetch(href)).json();
  });
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.start_url,'/');
  await openSolo(page);
  await minCount(page);
  await page.getByRole('button',{name:'Farbspiel starten'}).click();
  await page.getByText('Flagge 1 / 5',{exact:true}).waitFor();
  await page.waitForFunction(()=>!document.querySelector<HTMLButtonElement>('.cf-picker .button')?.disabled);
  await page.evaluate(([key,game])=>localStorage.setItem(key as string,JSON.stringify(game)),[colorSoloKey,seed]);
  await page.reload();
  await openSolo(page);
  await page.getByRole('heading',{name:'Bosnien und Herzegowina'}).waitFor();
  await page.waitForFunction(()=>!document.querySelector<HTMLButtonElement>('.cf-picker .button')?.disabled);
  assert.equal(await page.getByRole('img',{name:/Bearbeitete Flagge/}).count(),1);
  assert.equal(await page.getByRole('img',{name:/Original/}).count(),0);
  const swatch=page.locator('.cf-picker output');
  const fill=()=>page.locator('.cf-vector').evaluate((host:Element)=>
   getComputedStyle(host.shadowRoot!.querySelector('path')!).fill);
  const before=await fill();
  const priorHex=await swatch.innerText();
  const hue=page.getByRole('slider',{name:'Farbton'});
  const rect=await hue.boundingBox();
  await page.touchscreen.tap((rect.x+rect.width*.12)|0,(rect.y+rect.height*.5)|0);
  if(await swatch.innerText()===priorHex)await hue.fill('130');
  assert.notEqual(await swatch.innerText(),priorHex);
  assert.notEqual(await fill(),before);
  await page.getByRole('slider',{name:'Sättigung'}).fill('0');
  await page.getByRole('slider',{name:'Helligkeit'}).fill('0');
  assert.equal(await swatch.innerText(),'#000000');
  assert.equal(await fill(),'rgb(0, 0, 0)');
  await page.reload();await openSolo(page);
  assert.equal(await swatch.innerText(),'#000000');

  if(offline){
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await context.setOffline(true);
   await page.reload();await openSolo(page);
   assert.equal(await swatch.innerText(),'#000000');
  }
  for(let i=0;i<5;i++){
   await page.getByText('Flagge '+(i+1)+' / 5',{exact:true}).waitFor();
   await page.waitForFunction(()=>!document.querySelector<HTMLButtonElement>('.cf-picker .button')?.disabled);
   await ready(page).click();
   await page.getByRole('img',{name:/Original – Flagge/}).waitFor();
   assert.equal(await page.getByRole('slider').count(),0);
   await page.getByRole('button',{name:nextName}).click();
  }
  await page.getByRole('heading',{name:'Dein Farbergebnis'}).waitFor();
  await page.getByText('Bosnien und Herzegowina',{exact:true}).click();
  await page.getByText('#002395',{exact:true}).waitFor();
  assert.equal(await page.locator('.cf-review-turn').count(),5);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Eine Flagge mehr'}).click();
  await page.getByRole('button',{name:'Neue Runde'}).click();
  await page.getByText('Flagge 1 / 6',{exact:true}).waitFor();
  if(offline)await context.setOffline(false);

  const anomalies=await page.evaluate(async()=>{
   const specs=await (await fetch('/_vectors')).json();
   const [render]=[(source:string)=>new Promise<Uint8ClampedArray>((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
    const image=new Image();
    image.onload=()=>{
     const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
     const ctx=canvas.getContext('2d')!;
     const scale=Math.min(96/image.width,96/image.height);
     ctx.drawImage(image,0,0,image.width*scale,image.height*scale);
     URL.revokeObjectURL(url);
     resolve(ctx.getImageData(0,0,96,96).data);
    };
    image.onerror=()=>{URL.revokeObjectURL(url);reject(Error('SVG decode'));};
    image.src=url;
   })];
   const failures:string[]=[];
   for(const flag of specs){
    const vector=flag.editable.replace(/(<svg\b[^>]*>)/i,'$1<style>svg{--flag-paint:'+flag.hex+'}</style>');
    const [a,b]=await Promise.all([render(vector),render(flag.literal)]);
    if(a.some((value,i)=>value!==b[i]))failures.push(flag.id);
   }
   return failures;
  });
  assert.deepEqual(anomalies,[],label+' dynamic SVG mismatch');
  console.log('PASS: '+label+' renders 195/195 dynamic SVGs, completes Solo, preserves a draft, reviews and replays'+(offline?' offline from the production worker':'')+'.');
 }finally{await context.close();}
}

async function checkDuel(browser:any){
 const contexts=await Promise.all([browser.newContext(),browser.newContext(devices['Pixel 7'])]);
 const [a,b]=await Promise.all(contexts.map((context:any)=>context.newPage()));
 const goDuel=async(page:any)=>page.getByRole('navigation').getByRole('button',{name:'Duell',exact:true}).click();
 const confirmed=async(page:any,position:number)=>{
  await page.getByText('Flagge '+(position+1)+' / 5',{exact:true}).waitFor();
  await page.waitForFunction(()=>!document.querySelector<HTMLButtonElement>('.cf-picker .button')?.disabled);
  await ready(page).click();
  await page.getByRole('img',{name:/Original – Flagge/}).waitFor();
 };
 const next=async(page:any)=>page.getByRole('button',{name:nextName}).click();
 try{
  await Promise.all([a.goto(origin),b.goto(origin)]);
  await goDuel(a);
  await a.getByLabel('Wie sollen wir dich nennen?').fill('Nora');
  await a.getByRole('button',{name:'Color the Flag'}).click();
  await minCount(a);
  await a.getByRole('button',{name:'Raum erstellen'}).click();
  const code=(await a.locator('.lobby-code > strong').innerText()).trim();
  assert.match(code,/^[0-9]{4}$/);
  await b.goto(origin+'/?join='+code);
  await goDuel(b);
  await b.getByLabel('Wie sollen wir dich nennen?').fill('Idris');
  assert.equal(await b.getByLabel('Raumcode').inputValue(),code);
  await b.getByRole('button',{name:'Beitreten'}).click();
  await b.getByRole('heading',{name:'Color the Flag'}).waitFor();
  await Promise.all([a,b].map(page=>page.getByRole('button',{name:'Ich bin bereit'}).click()));
  await a.getByRole('button',{name:'Duell starten'}).click();
  await b.getByText('Flagge 1 / 5',{exact:true}).waitFor();
  assert.equal(await b.locator('.cf-round h1').innerText(),await a.locator('.cf-round h1').innerText());
  assert.equal(await b.locator('.cf-picker output').innerText(),await a.locator('.cf-picker output').innerText());
  const noRequests=messages.length;
  await a.getByRole('slider',{name:'Farbton'}).fill('162');
  await a.getByRole('slider',{name:'Sättigung'}).fill('89');
  assert(!messages.slice(noRequests).some(m=>m.action==='answer'),'Slider sent an answer');
  await contexts[0].setOffline(true);
  await a.getByText(/Sobald du wieder online bist/).waitFor();
  assert(await ready(a).isDisabled());
  const draft=await a.locator('.cf-picker output').innerText();
  await contexts[0].setOffline(false);
  await a.reload();
  await a.getByRole('button',{name:/Duell fortsetzen/}).click();
  assert.equal(await a.locator('.cf-picker output').innerText(),draft);
  await confirmed(a,0);
  assert.equal(await b.getByRole('img',{name:/Original/}).count(),0);
  await a.reload();
  await a.getByRole('button',{name:/Duell fortsetzen/}).click();
  await a.getByText(draft,{exact:true}).waitFor();
  await next(a);
  for(let i=1;i<5;i++){await confirmed(a,i);await next(a);}
  await a.getByRole('heading',{name:'Deine Farben stehen fest.'}).waitFor();
  assert.equal(await a.getByRole('heading',{name:'Flaggen im Vergleich'}).count(),0);
  for(let i=0;i<5;i++){await confirmed(b,i);await next(b);}
  await Promise.all([a,b].map(page=>page.getByRole('heading',{name:'Flaggen im Vergleich'}).waitFor()));
  assert.equal(await a.locator('.cf-totals > div').count(),2);
  assert.equal(await a.locator('.cf-review-turn').count(),5);
  await a.locator('.cf-review-turn summary').first().click();
  await a.locator('.cf-review-turn .cf-comparison figure').last().waitFor();
  assert.equal(await a.locator('.cf-review-turn .cf-comparison figure').count(),3);
  assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await b.getByRole('button',{name:'Revanche'}).click();
  await a.getByRole('heading',{name:'Duell-Lobby'}).waitFor();
  assert.notEqual((await a.locator('.lobby-code > strong').innerText()).trim(),code);
  await Promise.all([a,b].map(page=>page.getByRole('button',{name:'Ich bin bereit'}).click()));
  await a.getByRole('button',{name:'Duell starten'}).click();
  await b.getByText('Flagge 1 / 5',{exact:true}).waitFor();
  assert(nextSubscription>=4,'Realtime channels were not subscribed');
  assert.equal(rejectedSubscriptions,0,'Realtime subscribed before authenticating the guest');
  console.log('PASS: two-browser guest/code duel, Realtime subscriptions, same puzzles and start, offline/reload, hidden opponent result, review and rematch.');
 }finally{await Promise.all(contexts.map((context:any)=>context.close()));}
}

try{
 const chrome=await chromium.launch(process.env.GEODUEL_CHROMIUM_PATH?{executablePath:process.env.GEODUEL_CHROMIUM_PATH}:{});
 try{await checkBrowser(chrome,devices['Pixel 7'],'Chromium / Android viewport',true);await checkDuel(chrome);}
 finally{await chrome.close();}
 const safari=await webkit.launch();
 try{await checkBrowser(safari,devices['iPhone 13'],'WebKit / iPhone viewport',false);}
 finally{await safari.close();}
}finally{
 for(const socket of realTime.clients)socket.terminate();
 realTime.close();
 await new Promise<void>(resolve=>server.close(()=>resolve()));
 await db.close();
}
