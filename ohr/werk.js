// Spracherkennung auf dem Gerät (Whisper base, OpenAI, Apache 2.0). Kein Ton verlässt das Handy.
import * as ort from './ort.mjs';
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;ort.env.logLevel='error';
const SOT=50258,EOT=50257,L={de:50261,pt:50267,en:50259,es:50262,fr:50265,it:50274,nl:50271,sv:50273,pl:50269,tr:50268,hr:50291,ja:50266};
let bereit;const url=f=>new URL(f,import.meta.url).href;
const laden=()=>bereit??(bereit=(async()=>{const o={executionProviders:['wasm']};const netz=self.name=='speicher',alle=netz?102.6e6:76.9e6;let da=0,letzt=0;const speicher=netz?await caches.open('lingua-ohr-1').catch(()=>null):null;
  const get=async f=>{const gross=f.includes('onnx');let r=gross&&await speicher?.match(url(f)).catch(()=>null)||null;if(r)return r;r=await fetch(url(f));if(!r.ok)throw Error(f+' '+r.status);if(!gross||!r.body)return r;
    const t=[],s=r.body.getReader();for(;;){const{done,value}=await s.read();if(done)break;t.push(value);da+=value.length;if(performance.now()-letzt>200){letzt=performance.now();postMessage({laden:Math.min(.99,da/alle)})}}const b=new Blob(t);try{await speicher?.put(url(f),new Response(b))}catch{}return new Response(b)};
  const w=await(await get('worte.json')).json(),z=await(await get('ziele.json')).json();// Im Internet liegen die Gewichte als JSON-Teile, in den Apps als Dateien
  const teile=async(name,n)=>{const t=[];for(let i=0;i<n;i++){const s=atob((await(await get(name+'.onnx.'+i+'.json')).json()).b64),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);t.push(u)}return new Blob(t).arrayBuffer()};
  const enc=await ort.InferenceSession.create(netz?await teile('enc',2):await(await get('enc.onnx')).arrayBuffer(),o);const dec=await ort.InferenceSession.create(netz?await teile('dec',5):await new Blob(await Promise.all([0,1,2].map(async n=>(await get('dec.onnx.'+n)).blob()))).arrayBuffer(),o);return{w,z,enc,dec}})().catch(e=>{bereit=null;throw e}));
// Byte-Zeichen des Wörterbuchs zurück in Text
const B={};{const b=[];for(let i=33;i<=126;i++)b.push(i);for(let i=161;i<=172;i++)b.push(i);for(let i=174;i<=255;i++)b.push(i);let n=0;for(let i=0;i<256;i++)B[String.fromCharCode(b.includes(i)?i:256+n++)]=i}
const text=(w,t)=>new TextDecoder().decode(new Uint8Array([...t.map(i=>w[i]).join('')].map(c=>B[c]??32))).trim();
// Mel-Spektrogramm wie im Original: 16 kHz, Fenster 400, Schritt 160, 80 Bänder
const N=400,H=160,K=201,cos=new Float32Array(N),sin=new Float32Array(N),win=new Float32Array(N);for(let i=0;i<N;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N);win[i]=.5-.5*cos[i]}
const FB=(()=>{const h2m=f=>f<1000?f*3/200:15+Math.log(f/1000)/(Math.log(6.4)/27),m2h=m=>m<15?m*200/3:1000*Math.exp((m-15)*Math.log(6.4)/27),p=Array.from({length:82},(_,i)=>m2h(h2m(8000)*i/81));
  return Array.from({length:80},(_,b)=>{const r=[];for(let k=0;k<K;k++){const f=k*40,v=Math.max(0,Math.min((f-p[b])/(p[b+1]-p[b]),(p[b+2]-f)/(p[b+2]-p[b+1])))*2/(p[b+2]-p[b]);if(v>0)r.push([k,v])}return r})})();
function mel(a,F){const out=new Float32Array(80*F).fill(-10),last=Math.min(F,Math.ceil(a.length/H)+2),x=new Float32Array(N),pw=new Float32Array(K);let mx=-10;
  for(let t=0;t<last;t++){for(let i=0;i<N;i++){let j=t*H-N/2+i;if(j<0)j=-j;x[i]=(a[j]||0)*win[i]}
    for(let k=0;k<K;k++){let r=0,m=0;for(let i=0,q=0;i<N;i++){r+=x[i]*cos[q];m+=x[i]*sin[q];q+=k;if(q>=N)q-=N}pw[k]=r*r+m*m}
    for(let b=0;b<80;b++){let s=0;for(const[k,v]of FB[b])s+=pw[k]*v;s=Math.log10(Math.max(s,1e-10));out[b*F+t]=s;if(s>mx)mx=s}}
  for(let i=0;i<out.length;i++)out[i]=(Math.max(out[i],mx-8)+4)/4;return out}
// Zielsatz prüfen: Wie gut passt jedes Wort zum Gehörten? Schwellen je Sprache an 192 Aufnahmen eingestellt
const MIN={pt:-3,de:-1.5,en:-1.5,es:-2,fr:-2,it:-3,nl:-2.5,sv:-2,pl:-2.5,tr:-3,hr:-3.5,ja:-2};
async function hoeren(a,lang,ziel){const{w,z,enc,dec}=await laden();const F=Math.min(3000,Math.max(self.minF||1000,Math.ceil(a.length/H/100+3)*100)),h=(await enc.run({input_features:new ort.Tensor('float32',mel(a,F),[1,80,F])})).last_hidden_state;
  const V=dec.inputNames.filter(n=>n.startsWith('past')),leer=()=>new ort.Tensor('float32',new Float32Array(0),[1,8,0,64]);let past={};for(const n of V)past[n]=leer();
  const kopf=[SOT,L[lang],50359,50363],Z=z[lang]?.[ziel];
  if(Z){const I=[...kopf,...Z[0]],f={input_ids:new ort.Tensor('int64',BigInt64Array.from(I.map(BigInt)),[1,I.length]),encoder_hidden_states:h,...past};if(dec.inputNames.includes('use_cache_branch'))f.use_cache_branch=new ort.Tensor('bool',[false],[1]);
    const g=(await dec.run(f)).logits.data,lp=Z[0].map((id,n)=>{const o=(n+3)*51865;let m=-1e9,s=0;for(let i=0;i<EOT;i++)if(g[o+i]>m)m=g[o+i];for(let i=0;i<EOT;i++)s+=Math.exp(g[o+i]-m);return g[o+id]-m-Math.log(s)});
    // je Wort: Abstand zur Grenze der Sprache (über 0 = klar verstanden), null = nicht bewertbar
    return{text:'·',wert:Z[1].map(t=>t.length?t.reduce((s,j)=>s+lp[j],0)/t.length-MIN[lang]:null)}}
  let ids=kopf,out=[],first=true;const max=Math.min(80,12+Math.ceil(a.length/16000*12));
  while(out.length<max){const f={input_ids:new ort.Tensor('int64',BigInt64Array.from(ids.map(BigInt)),[1,ids.length]),encoder_hidden_states:h,...past};if(dec.inputNames.includes('use_cache_branch'))f.use_cache_branch=new ort.Tensor('bool',[!first],[1]);
    const r=await dec.run(f),g=r.logits.data,o=g.length-51865;let best=-1,bv=-1e9;for(let i=0;i<=EOT;i++){if(first&&(i==EOT||i==220))continue;const v=g[o+i];if(v>bv){bv=v;best=i}}
    if(best==EOT)break;out.push(best);const p={};for(const n of V)p[n]=n.includes('encoder')&&!first?past[n]:r[n.replace('past_key_values','present')];past=p;first=false;ids=[best];
    const n=out.length;if(n>=12&&out.slice(-4).join()==out.slice(-8,-4).join()&&out.slice(-4).join()==out.slice(-12,-8).join())break}
  return{text:text(w,out)}}
let kette=Promise.resolve();
onmessage=({data:d})=>{kette=kette.then(async()=>{const t=performance.now();try{if(d.audio)postMessage({id:d.id,...await hoeren(d.audio,d.lang,d.ziel),ms:performance.now()-t});else{await laden();postMessage({id:d.id,ok:true})}}catch(e){postMessage({id:d.id,error:String(e?.message||e)})}})};
