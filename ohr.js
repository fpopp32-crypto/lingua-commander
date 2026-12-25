// Mikrofon der App: nimmt selbst auf und erkennt auf dem Gerät, unabhängig von Tastatur und Systemsprache
// Die Erkennung des Handys nur, wenn die App selbst nicht aufnehmen kann: sie hält sich nicht immer an die Lernsprache
{const Sys=window.LinguaMic&&!navigator.mediaDevices?.getUserMedia?window.SpeechRecognition:null,noSys={},leer={};let werk,nr=0,pech=0;const warte={};
const ruf=(m,tr)=>new Promise((ok,no)=>{if(!werk){werk=new Worker('ohr/werk.js',{type:'module',name:window.claude?'speicher':''});werk.onmessage=({data:d})=>{if(d.laden)return window.LinguaLaden?.(d.laden);const w=warte[d.id];delete warte[d.id];d.error?w?.[1](Error(d.error)):w?.[0](d)};werk.onerror=()=>{for(const k in warte){warte[k][1](Error('werk'));delete warte[k]}werk=null}}
  m.id=++nr;warte[m.id]=[ok,no];werk.postMessage(m,tr||[])});
window.LinguaWarm=()=>{if(!Sys||noSys.alle)ruf({}).catch(()=>{})};
const Ctx=window.AudioContext||window.webkitAudioContext;
class Ohr{
  start(){this.on=true;this.los().catch(e=>this.aus(e?.name=='NotAllowedError'||e?.name=='SecurityError'?'not-allowed':e?.name=='NotFoundError'?'audio-capture':'network'))}
  async los(){const c=this.c=new Ctx();c.resume?.();LinguaWarm();ruf({}).catch(()=>{});
    try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch{}
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'NotFoundError'});
    const st=this.st=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(!this.on)return this.zu();await c.resume();
    const q=c.createMediaStreamSource(st),p=this.p=c.createScriptProcessor(4096,1,1),teile=this.teile=[],r=c.sampleRate;let boden=.01,sprach=0,still=0,ges=0,mxs=0;
    p.onaudioprocess=e=>{if(!this.on||this.fertig)return;const x=new Float32Array(e.inputBuffer.getChannelData(0));teile.push(x);const d=x.length/r;let s=0;for(const v of x)s+=v*v;s=Math.sqrt(s/x.length);ges+=d;
      if(ges<.35)boden=Math.min(.004,Math.max(.001,s));mxs=Math.max(mxs,s);const laut=s>Math.max(.004,boden*2.2,mxs*.08);if(laut){sprach+=d;still=0}else{still+=d;boden=Math.min(.02,boden*.95+s*.05)}this.sprach=sprach;
      if(sprach>.25&&still>(this.pause||2.2)||sprach<=.25&&ges>10||ges>20)this.stop()};
    q.connect(p);p.connect(c.destination)}
  zu(){this.p?.disconnect();if(this.p)this.p.onaudioprocess=null;this.st?.getTracks().forEach(t=>t.stop());this.c?.close?.().catch?.(()=>{});try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}}
  aus(err){if(!this.on)return;this.on=false;this.zu();if(err)this.onerror?.({error:err});this.onend?.()}
  stop(){if(!this.on||this.fertig)return;this.fertig=true;if(!this.teile?.length)return this.aus('aborted');const r=this.c.sampleRate,n=this.teile.reduce((a,x)=>a+x.length,0);this.zu();
    if(!(this.sprach>.12))return this.aus('no-speech');const a=new Float32Array(n);let o=0;for(const x of this.teile){a.set(x,o);o+=x.length}this.pruef(a,r)}
  pruef(a,r){this.onspeechend?.();(async()=>{
      const b=await runter(a,r);let mx=0;for(const v of b)mx=Math.max(mx,Math.abs(v));if(mx>0&&mx<.5)for(let i=0;i<b.length;i++)b[i]*=.5/mx;
      {const w=b.slice();window.LinguaAufnahme={w,spiel(){const h=new DataView(new ArrayBuffer(44+w.length*2)),t=(o,s)=>[...s].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');h.setUint32(4,36+w.length*2,true);t(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,16000,true);h.setUint32(28,32000,true);h.setUint16(32,2,true);h.setUint16(34,16,true);t(36,'data');h.setUint32(40,w.length*2,true);w.forEach((v,i)=>h.setInt16(44+i*2,Math.max(-1,Math.min(1,v))*32767,true));const u=URL.createObjectURL(new Blob([h.buffer],{type:'audio/wav'})),a=new Audio(u);a.onended=()=>URL.revokeObjectURL(u);a.play().catch(()=>{})}}}
      const d=await ruf({audio:b,lang:this.lang.slice(0,2),ziel:this.ziel},[b.buffer]);pech=0;if(!this.on)return;if(!d.text)return this.aus('no-speech');this.onresult?.({wert:d.wert,results:[Object.assign([{transcript:d.text}],{isFinal:true})]});this.aus()})().catch(()=>this.aus(++pech>1?'service-not-allowed':'network'))}
  // Aufnahme aus einer Datei (Kameravideo), wenn die Seite selbst kein Mikrofon benutzen darf
  datei(f){this.on=this.fertig=true;this.onspeechend?.();LinguaWarm();(async()=>{let a=await tonAus(f);if(!this.on)return;
      // Stille vorn und hinten weg
      const n=800,e=[];for(let i=0;i+n<=a.length;i+=n){let s=0;for(let k=i;k<i+n;k++)s+=a[k]*a[k];e.push(Math.sqrt(s/n))}const mx=Math.max(0,...e),l=e.map(v=>v>Math.max(.002,mx*.08)),x=l.indexOf(true),y=l.lastIndexOf(true);
      if(mx<.002||y-x<2)return this.aus('no-speech');a=a.slice(Math.max(0,(x-5)*n),(y+7)*n).slice(0,20*16000);this.pruef(a,16000)})().catch(()=>this.aus('network'))}
  abort(){this.on=false;this.zu()}}
async function tonAus(f){try{const c=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,16000,16000),b=await new Promise((ok,no)=>f.arrayBuffer().then(u=>{const p=c.decodeAudioData(u,ok,no);p?.then?.(ok,no)},no)),a=new Float32Array(b.length);for(let k=0;k<b.numberOfChannels;k++){const d=b.getChannelData(k);for(let i=0;i<a.length;i++)a[i]+=d[i]/b.numberOfChannels}return runter(a,b.sampleRate)}
  catch{// Format nicht direkt lesbar: einmal unhörbar abspielen und mitschneiden
    const v=document.createElement('video'),u=URL.createObjectURL(f),c=new Ctx(),t=[];v.playsInline=true;v.src=u;try{await c.resume();const q=c.createMediaElementSource(v),p=c.createScriptProcessor(4096,1,1);p.onaudioprocess=e=>t.push(new Float32Array(e.inputBuffer.getChannelData(0)));q.connect(p);p.connect(c.destination);
      await new Promise((ok,no)=>{v.onended=ok;v.onerror=no;setTimeout(ok,20000);v.play().catch(no)});const n=t.reduce((s,x)=>s+x.length,0),a=new Float32Array(n);let o=0;for(const x of t){a.set(x,o);o+=x.length}return await runter(a,c.sampleRate)}finally{v.pause();URL.revokeObjectURL(u);c.close().catch(()=>{})}}}
// auf 16 kHz umrechnen (Mittelwert über das Fenster, gegen Störtöne)
async function runter(a,r){if(r==16000)return a;const n=Math.floor(a.length*16000/r);try{const o=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,n,16000),b=o.createBuffer(1,a.length,r),s=o.createBufferSource();b.copyToChannel(a,0);s.buffer=b;s.connect(o.destination);s.start();return new Float32Array((await o.startRendering()).getChannelData(0))}
  catch{const q=r/16000,b=new Float32Array(n);for(let i=0;i<n;i++){let s=0,k=0;for(let j=Math.floor(i*q);j<(i+1)*q&&j<a.length;j++){s+=a[j];k++}b[i]=s/(k||1)}return b}}
// Android: zuerst die Erkennung des Handys, bei Problemen sofort die eigene
window.SpeechRecognition=window.webkitSpeechRecognition=!Sys?Ohr:class{
  start(){if(noSys[this.lang]||noSys.alle)return this.ohr();const s=this.x=new Sys();s.lang=this.lang;s.interimResults=true;let da=false,weg=false;s.onresult=e=>{da=true;leer[this.lang]=0;this.onresult?.(e)};
    s.onerror=e=>{if(e.error=='no-speech'&&(leer[this.lang]=(leer[this.lang]||0)+1)>1)noSys[this.lang]=1;if(!da&&['language-not-supported','service-not-allowed','network'].includes(e.error)){weg=true;if(e.error=='service-not-allowed')noSys.alle=1;else noSys[this.lang]=1;this.ohr()}else this.onerror?.(e)};s.onend=()=>{if(!weg)this.onend?.()};s.start()}
  ohr(){const o=this.x=new Ohr();o.lang=this.lang;o.ziel=this.ziel;for(const k of['onresult','onerror','onend','onspeechend'])o[k]=e=>this[k]?.(e);o.start()}
  stop(){this.x?.stop()}abort(){this.x?.abort()}};
window.LinguaOhr={ruf,runter,Ohr};
}
