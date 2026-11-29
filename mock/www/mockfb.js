(function(){
const api=b=>fetch('/__db',{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());
let pushN=0;const uid='u'+Math.random().toString(36).slice(2,8);
const snap=(key,v)=>({key,val:()=>v===undefined?null:JSON.parse(JSON.stringify(v)),exists:()=>v!=null,forEach(f){if(v&&typeof v==='object')Object.keys(v).forEach(k=>f(snap(k,v[k])))}});
const resolve=v=>{if(v&&typeof v==='object'){if(v['.sv']==='timestamp')return Date.now();const o=Array.isArray(v)?[]:{};for(const k in v)o[k]=resolve(v[k]);return o}return v};
function ref(path){path=path||'';const key=path.split('/').filter(Boolean).pop()||null;let listeners=[];let q=null;
const r={key,
child:p=>ref(path+'/'+p),
set:v=>api({op:'set',p:path,v:resolve(v)}).then(()=>{}),
update:v=>api({op:'update',p:path,v:resolve(v)}).then(()=>{}),
remove:()=>api({op:'set',p:path,v:null}).then(()=>{}),
push(){return ref(path+'/m'+Date.now()+(pushN++)+uid)},
orderByChild(c){q={c};return r},limitToLast(n){q=Object.assign(q||{},{n});return r},
on(ev,f){if(path==='.info/serverTimeOffset'){f(snap(null,0));return}if(path==='.info/connected'){f(snap(null,true));return}
let last='__';const poll=()=>api({op:'get',p:path}).then(o=>{const s=JSON.stringify(o.v);if(s!==last){last=s;f(snap(key,o.v))}});poll();const iv=setInterval(poll,120);listeners.push(iv)},
off(){listeners.forEach(clearInterval);listeners=[]},
async transaction(fn){for(let k=0;k<20;k++){const o=await api({op:'get',p:path});const cur=o.v===undefined?null:o.v;const nv=fn(cur===null?null:JSON.parse(JSON.stringify(cur)));
if(nv===undefined)return {committed:false,snapshot:snap(key,cur)};const res=await api({op:'cas',p:path,old:cur,v:resolve(nv)});if(res.ok)return {committed:true,snapshot:snap(key,nv)}}return {committed:false,snapshot:snap(key,null)}},
once:(ev)=>api({op:'get',p:path}).then(o=>snap(key,o.v)),onDisconnect:()=>({set(){},remove(){},cancel(){}})};return r}
window.firebase={initializeApp:()=>({}),database:Object.assign(()=>({ref}),{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}),
auth:()=>({onAuthStateChanged:f=>setTimeout(()=>f({uid}),50),signInAnonymously:()=>Promise.resolve()})};
})();
