// connexion.js : page temporaire pour que la personne se connecte ELLE-MÊME à Intermarché dans le Chrome « courses » (9334).
// Écoute en local, ouverte par « tailscale serve » (réseau privé, JAMAIS funnel). Rien de ce qui est tapé n'est écrit ni affiché.
// Fermeture : bouton « J'ai fini », 20 min après la première ouverture, ou 14 h après le lancement.
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const CDP='http://127.0.0.1:9334',PORT=8811,HTTPS=8450,L=400,H=620;
const jeton=crypto.randomBytes(16).toString('hex');
const CONF=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'../config.json'),'utf8'))}catch{return {}}})(),TS=CONF.tailscale||path.join(__dirname,'../../../outils/acces/ts');
const ETAT=path.join(__dirname,'connexion.etat');
const dors=ms=>new Promise(r=>setTimeout(r,ms));
let ws,cible,n=0,att={},premier=0,fini=false;
async function attache(){
  const t=(await (await fetch(CDP+'/json/list')).json()).find(x=>x.type==='page');
  if(!t)throw Error('aucune page');
  if(ws&&ws.readyState===1&&cible===t.id)return;
  try{ws?.close()}catch{}
  att={};ws=new WebSocket(t.webSocketDebuggerUrl);cible=t.id;
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&att[d.id]){att[d.id](d.result||{});delete att[d.id]}};
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('chrome injoignable'))});
  await c('Emulation.setDeviceMetricsOverride',{width:L,height:H,deviceScaleFactor:2,mobile:false});
}
const c=(method,params={})=>new Promise(r=>{const id=++n;att[id]=r;ws.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(att[id]){delete att[id];r({})}},8000)});
const touche=async(key,code)=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,text:type==='keyDown'&&key==='Enter'?'\r':undefined})};
async function geste(g){
  await attache();
  const x=Math.max(0,Math.min(L,+g.x||0)),y=Math.max(0,Math.min(H,+g.y||0));
  if(g.t==='clic')for(const type of ['mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  else if(g.t==='defile')await c('Input.dispatchMouseEvent',{type:'mouseWheel',x,y,deltaX:0,deltaY:Math.max(-900,Math.min(900,+g.d||0))});
  else if(g.t==='texte')await c('Input.insertText',{text:String(g.v||'').slice(0,300)});
  else if(g.t==='entree')await touche('Enter',13);
  else if(g.t==='efface')await touche('Backspace',8);
  else if(g.t==='retour')await c('Runtime.evaluate',{expression:'history.back()'});
  else if(g.t==='debut')await c('Page.navigate',{url:'https://www.intermarche.com/accueil?overlayConnection=social-login'});
}
async function ferme(raison){
  if(fini)return;fini=true;
  try{ // la session Google de la personne ne reste pas sur le serveur ; celle d'Intermarché, si
    const {reste}=await require('./google-efface.js').efface();
    fs.writeFileSync(ETAT,`ferme ${raison} ${new Date().toISOString()} cookies Google restants : ${reste}\n`);
  }catch(e){fs.writeFileSync(ETAT,`ferme ${raison}, nettoyage Google RATE : ${e.message}\n`)}
  try{await attache();await c('Emulation.clearDeviceMetricsOverride')}catch{}
  try{execFileSync(TS,['serve','--https='+HTTPS,'off'],{stdio:'ignore',timeout:15000})}catch{}
  await dors(500);process.exit(0);
}
const PAGE=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connexion Intermarché</title>
<style>body{margin:0;font:16px system-ui;background:#f4f4f2;color:#1b1b1b}main{max-width:460px;margin:auto;padding:10px}p{margin:4px 0 8px;font-size:14px;line-height:1.4}
#e{width:100%;aspect-ratio:${L}/${H};display:block;border-radius:10px;background:#ddd;touch-action:none;box-shadow:0 1px 6px #0003}
form,.r{display:flex;gap:8px;margin-top:8px}input{flex:1;min-width:0;font-size:16px;padding:12px;border:1px solid #888;border-radius:10px}
button{font:inherit;min-height:46px;padding:0 12px;border:1px solid #888;border-radius:10px;background:#fff;color:#1b1b1b}.r button{flex:1}.ok{background:#1b6b3a;color:#fff;border:0;width:100%;margin-top:12px;font-weight:600}</style>
<main><p>Touche l'image comme un écran. Pour écrire : touche la case dans l'image, tape en dessous, puis « Écrire ».</p>
<img id="e" alt="Écran du navigateur du serveur" draggable="false">
<form id="f" autocomplete="off"><input id="v" type="password" aria-label="Texte à écrire" placeholder="Texte à écrire" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" id="o">Voir</button><button>Écrire</button></form>
<div class="r"><button data-g="entree">Entrée</button><button data-g="efface">Effacer</button><button data-g="retour">Retour</button><button data-g="debut">Début</button></div>
<button class="ok" id="fin">J'ai fini, je suis connecté</button><p id="m" role="status"></p></main>
<script>
const e=document.getElementById('e'),v=document.getElementById('v'),m=document.getElementById('m');let stop=false,dep;
const g=o=>fetch('geste',{method:'POST',body:JSON.stringify(o)}).then(r=>{if(!r.ok)throw 0}).catch(()=>{m.textContent='Le geste n\\'est pas passé, réessaie.'});
async function vue(){if(stop)return;try{const r=await fetch('ecran',{cache:'no-store'});if(r.ok){const u=URL.createObjectURL(await r.blob()),a=e.src;e.src=u;if(a)setTimeout(()=>URL.revokeObjectURL(a),500);m.textContent=''}else m.textContent='Image indisponible, je réessaie.'}catch{m.textContent='Connexion au serveur perdue.'}setTimeout(vue,600)}
const pos=t=>{const b=e.getBoundingClientRect();return{x:(t.clientX-b.left)*${L}/b.width,y:(t.clientY-b.top)*${H}/b.height}};
e.onpointerdown=t=>{dep=pos(t);e.setPointerCapture(t.pointerId)};
e.onpointerup=t=>{if(!dep)return;const p=pos(t),d=dep.y-p.y;g(Math.abs(d)>12?{t:'defile',...dep,d:d*1.6}:{t:'clic',...p});dep=null};
document.getElementById('f').onsubmit=t=>{t.preventDefault();if(v.value)g({t:'texte',v:v.value});v.value=''};
document.getElementById('o').onclick=t=>{const c=v.type==='password';v.type=c?'text':'password';t.target.textContent=c?'Cacher':'Voir'};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>g({t:b.dataset.g}));
document.getElementById('fin').onclick=async()=>{stop=true;await fetch('fin',{method:'POST'}).catch(()=>{});document.querySelector('main').innerHTML='<p>C\\'est fermé. Tu peux revenir à la conversation.</p>'};
vue();</script></html>`;
const srv=http.createServer(async(q,r)=>{
  const fin=(k,t='',type='text/plain')=>{r.writeHead(k,{'content-type':type+'; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer','x-frame-options':'DENY'});r.end(t)};
  // une requête venue du Funnel public est refusée, même avec la bonne adresse
  if(q.headers['tailscale-funnel-request']||!q.url.startsWith('/'+jeton+'/'))return fin(404);
  const u=q.url.slice(jeton.length+2);
  try{
    if(q.method==='GET'&&u===''){if(!premier){premier=Date.now();setTimeout(()=>ferme('delai'),20*60e3);await geste({t:'debut'})}return fin(200,PAGE,'text/html')}
    if(q.method==='GET'&&u==='ecran'){await attache();const p=await c('Page.captureScreenshot',{format:'jpeg',quality:65});if(!p.data)return fin(503);r.writeHead(200,{'content-type':'image/jpeg','cache-control':'no-store'});return r.end(Buffer.from(p.data,'base64'))}
    if(q.method==='POST'&&u==='geste'){let b='';for await(const x of q){b+=x;if(b.length>4000)return fin(413)}await geste(JSON.parse(b));return fin(204)}
    if(q.method==='POST'&&u==='fin'){fin(204);return ferme('bouton')}
    fin(404);
  }catch{fin(500)}
});
srv.listen(PORT,'127.0.0.1',()=>{
  const url=`http://127.0.0.1:${PORT}/${jeton}/`;
  if(process.argv[2]==='--local')return console.log(url);
  execFileSync(TS,['serve','--bg','--https='+HTTPS,`http://127.0.0.1:${PORT}`],{stdio:'ignore',timeout:20000});
  console.log(`https://${CONF.machine||'<machine>.<réseau>.ts.net'}:${HTTPS}/${jeton}/`);
});
setTimeout(()=>ferme('lancement trop ancien'),14*3600e3);
for(const s of ['SIGTERM','SIGINT'])process.on(s,()=>ferme('arret'));
