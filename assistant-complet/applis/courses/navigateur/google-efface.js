// google-efface.js : retire du Chrome « courses » (9334) les cookies Google/YouTube, garde ceux d'Intermarché.
// Échoue franchement (code 1) si Chrome ne répond pas : un silence n'est jamais compté comme « 0 cookie ».
const G=/(^|\.)(google\.[a-z.]+|youtube\.com|gstatic\.com|googleusercontent\.com)$/;
async function efface(){
  const t=(await (await fetch('http://127.0.0.1:9334/json/list',{signal:AbortSignal.timeout(5000)})).json()).find(x=>x.type==='page');
  if(!t)throw Error('aucune page ouverte dans Chrome');
  const ws=new WebSocket(t.webSocketDebuggerUrl),att={};let n=0;
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('Chrome injoignable'));setTimeout(()=>j(Error('Chrome ne répond pas')),5000)});
  ws.onmessage=m=>{const d=JSON.parse(m.data),a=att[d.id];if(!a)return;delete att[d.id];d.error?a.j(Error(d.error.message)):a.r(d.result)};
  const c=(method,params={})=>new Promise((r,j)=>{const id=++n;att[id]={r,j};ws.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(att[id]){delete att[id];j(Error(method+' sans réponse'))}},8000)});
  try{
    const lit=async()=>{const {cookies}=await c('Storage.getCookies');if(!Array.isArray(cookies))throw Error('liste illisible');return cookies};
    const avant=await lit();
    for(const k of avant.filter(k=>G.test(k.domain)))await c('Network.deleteCookies',{name:k.name,domain:k.domain,path:k.path,...(k.partitionKey?{partitionKey:k.partitionKey}:{})});
    const apres=await lit();
    return {avant:avant.filter(k=>G.test(k.domain)).length,reste:apres.filter(k=>G.test(k.domain)).length,autres:apres.length};
  }finally{ws.close()}
}
module.exports={efface};
if(require.main===module)efface().then(r=>{console.log(JSON.stringify(r));process.exit(r.reste?1:0)},e=>{console.error('RATE : '+e.message);process.exit(1)});
