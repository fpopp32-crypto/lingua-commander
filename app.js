{
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dlg'),DAY=864e5,KEY='mare-v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
const nav0=()=>{const l=(navigator.language||'de').slice(0,2);return UT[l]?l:'en'},other=u=>u=='pt'?'en':'pt';
const MODES=['mix','sH','sR','sW','sS','sT'];
const blank=()=>({u:0,rst:0,ui:nav0(),lang:other(nav0()),topic:0,mode:'mix',skin:'gold',cards:{},days:{},notes:[],pass:{},ex:null,set:{cap:3,night:22,slow:false,auto:true,calm:false}});
const fix=o=>{const b=blank();o=o&&typeof o=='object'?o:{};const ui=UT[o.ui]?o.ui:o.lang?'de':b.ui,lang=LANGS[o.lang]&&o.lang!=ui?o.lang:other(ui);return{...b,...o,ui,lang,mode:MODES.includes(o.mode)?o.mode:'mix',topic:TOPICS[o.topic]&&(o.topic<16||lang=='pt')?o.topic:0,cards:{...o.cards},days:{...o.days},pass:{...o.pass},ex:o.ex?.exam&&o.ex.st?.[o.ex.n]&&LANGS[o.ex.lang]?o.ex:null,notes:Array.isArray(o.notes)?o.notes:[],set:{...b.set,...o.set}}};
let S=blank();
const T=(k,n)=>(UT[S.ui][k]||UT.en[k]).replace('{n}',n),TP=i=>TT[S.ui][i],LD=l=>TT[S.ui][33+l],LK=l=>TT[S.ui][39+l];
const M=i=>i<96?LANGS[S.ui].p[i].x:S.ui=='de'?DE[i]:EXEN[i-96]; // Bedeutung in der Menüsprache
const lname=(k,u=S.ui)=>{let x;try{x=new Intl.DisplayNames([u],{type:'language'}).of(k)}catch{}x=x||LANGS[k].o;return x[0].toLocaleUpperCase(u)+x.slice(1)};
const cname=c=>{try{return new Intl.DisplayNames([S.ui],{type:'region'}).of(c)}catch{return c}};
let tide=1,run=null,view='heute',draft='',saved='';
try{S=fix(JSON.parse(localStorage.getItem(KEY)))}catch{}

/* ---- Speichern: sofort im Gerät, dazu privat im eigenen Konto ---- */
let ref=null,ready=false,timer=0,busy=false,again=false;
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
function save(){S.u=Date.now();local();clearTimeout(timer);timer=setTimeout(push,1200)}
async function push(){if(!ref||!ready)return;if(busy){again=true;return}busy=true;
  try{await ref.set({json:JSON.stringify(S)});saved='saveA'}catch{saved='saveL'}
  busy=false;status();if(again){again=false;push()}}
const status=()=>{const e=$('#sync');if(e)e.textContent=T(saved||'saveL')};
function merge(a,b){const n=a.u>=b.u?a:b,o=n===a?b:a,r=fix(n);r.rst=Math.max(a.rst,b.rst);r.cards={};
  for(const src of[o,n])for(const k in src.cards){const c=src.cards[k];if(c.t>r.rst&&(!r.cards[k]||c.t>=r.cards[k].t))r.cards[k]=c}
  r.pass={};for(const src of[o,n])for(const k in src.pass){const c=src.pass[k];if(c.t>r.rst&&!(r.pass[k]?.p>c.p))r.pass[k]=c}
  for(const d in o.days)r.days[d]=Math.max(+r.days[d]||0,+o.days[d]||0);return r}
(async()=>{try{
  const[db,user]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user')]);const id=await user?.id();if(!db||!id)return;
  ref=db.doc('data/users/'+id+'/mare');
  ref.onSnapshot(s=>{if(s.metadata?.fromCache)return;
    if(!s.exists){if(!ready){ready=true;if(S.u)push()}return}
    let r;try{r=fix(JSON.parse(s.data().json))}catch{ready=true;return}
    const first=!ready;ready=true;if(first||r.u>S.u){const mine=S.u;S=merge(S,r);local();look();if(!run&&!duel&&!dlg.open&&document.activeElement?.tagName!='INPUT')draw();if(first&&mine>r.u)push()}
    saved='saveA';status()},()=>{})
}catch{}})();

/* ---- Stimme: feste Aufnahmen aus ton/<sprache>-<a|b|c|d>.json (a=A1, b=A2+B1, c=B2 bis C2, d=Gespräche) ({Satznummer: MP3 als Base64}) ---- */
const player=new Audio(),packs={};let playing=null,turn=0;
const tk=i=>(''+i)[0]=='d'?'d':'abbccc'[LV[i]],idn=v=>v[0]=='d'?v:+v;
const pack=(l,t)=>packs[l+t]=packs[l+t]??fetch(`ton/${l}-${t}.json`).then(r=>r.ok?r.json():Promise.reject(r.status)).catch(e=>{delete packs[l+t];throw e});
const preload=ids=>new Set(ids.map(tk)).forEach(t=>pack(S.lang,t).catch(()=>{}));
const mark=()=>document.querySelectorAll('[data-say],[data-slow]').forEach(b=>b.classList.toggle('on',playing!==null&&(b.dataset.say??b.dataset.slow)==playing.i&&(b.dataset.slow!==undefined)==playing.slow));
const hush=()=>{turn++;player.pause();playing=null;mark()};
const noSound=()=>{const m=$('#vmsg');if(m)m.textContent=T('novoice')};
player.onended=()=>{playing=null;mark()};
// iPhone: Der Ton muss direkt beim ersten Tippen freigeschaltet werden, sonst bleibt er nach dem Laden stumm.
const SIL='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
document.addEventListener('click',()=>{if(!player.src){player.src=SIL;player.play().catch(()=>{})}},{capture:true,once:true});
async function say(i,slow=false,l=S.lang){const my=++turn,m=$('#vmsg');if(m)m.textContent='';player.pause();playing={i,slow};queueMicrotask(mark);
  try{const p=await pack(l,tk(i));if(my!=turn)return;const b=p[(''+i).replace('d','')];if(!b)throw 0;player.src='data:audio/mpeg;base64,'+b;player.preservesPitch=true;player.defaultPlaybackRate=player.playbackRate=slow||S.set.slow?.7:1;await player.play()}
  catch(e){if(my!=turn)return;playing=null;mark();if(e?.name!='AbortError')noSound()}}

/* ---- Aussprache: Diktat von claude.ai, sonst Spracherkennung des Browsers, sonst Tastatur-Mikrofon ---- */
let ear=null;const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
// Nur Erkennung, die fest auf die Lernsprache eingestellt ist. Kein Diktieren, das die Sprache rät
addEventListener('lingua-pause',()=>{hush();if(ear)earCancel()});
const heardNow=()=>{const m=$('#live');if(m&&!window.LinguaOhr)m.textContent=(ear.buf+ear.part).trim();clearTimeout(ear.t);if((ear.buf+ear.part).trim())ear.t=setTimeout(earStop,1800)};
const earMsg=(e,k)=>{if(ear!==e)return;clearTimeout(e.t);clearTimeout(e.max);ear=null;const s=run?.st[run.n];if(s?.k!='echo')return;s.msg=k?T(k):'';redraw()};
// Die Claude-App auf dem Handy gibt Seiten kein Mikrofon: dort kurz mit der Kamera aufnehmen, geprüft wird nur der Ton
const UA=navigator.userAgent,inClaude=!!window.claude&&/iPhone|iPad|Android/.test(UA)&&(/ Claude\//.test(UA)||/; wv\)/.test(UA)||/iPhone|iPad/.test(UA)&&!/Safari\//.test(UA));let micZu=!!window.LinguaOhr&&inClaude;
const camBox=()=>micZu?`<div class="note"><p>${T(inClaude?'camhow':'nomic')}</p></div>`:'';
const micBtn=(c,again)=>micZu?(inClaude?`<button class="${c}" id="cplink">${T('cplink')}</button>`:`<button class="${c}" id="mic">${T('mic')}</button>`)+`<label class="go2 cam">${T('cam')}<input type="file" id="camf" accept="video/*" capture="user"></label>`:`<button class="${c}" id="mic">${T(again?'again':'mic')}</button>`;
function listen(file){const s=run.st[run.n],e=ear={k:'rec',buf:'',part:'',on:false,end:false};hush();s.msg='';
  {const r=e.r=file?new window.LinguaOhr.Ohr():new Rec();r.lang=LANGS[S.lang].v;r.ziel=s.i;r.pause=tol(s.i)[2];r.interimResults=true;r.onspeechend=()=>{e.zu=true;e.end=true;clearTimeout(e.max);e.max=setTimeout(()=>earHang(e),25000);const l=$('.lis span');if(l&&window.LinguaWarm)l.textContent=T('check')+' …'};
    r.onresult=v=>{if(ear!==e)return;e.buf=e.part='';e.wert=v.wert;for(const x of v.results)x.isFinal?e.buf+=' '+x[0].transcript:e.part+=' '+x[0].transcript;heardNow()};
    r.onerror=v=>{if(['not-allowed','audio-capture'].includes(v.error)){micZu=!!window.LinguaOhr;earMsg(e,micZu?'':'nomic')}else earMsg(e,v.error=='no-speech'?'nohear':'micre')};
    r.onend=()=>{if(ear===e)earEnd()};try{if(file){redraw();r.datei(file)}else r.start();e.on=true}catch{return earMsg(e,'nomic')}}
  if(file)return;e.max=setTimeout(earStop,22000);redraw()}
function earStop(){const e=ear;if(!e||e.end)return;e.end=true;clearTimeout(e.t);clearTimeout(e.max);e.max=setTimeout(()=>earHang(e),window.LinguaOhr?25000:3500);try{e.r.stop()}catch{earHang(e)}}
// Mikrofon antwortet nicht mehr: nie warten lassen; beim zweiten Mal den nächsten Weg nehmen
function earHang(e){if(ear!==e)return;if((e.buf+e.part).trim())return earEnd();try{e.r.abort()}catch{}earMsg(e,'micre')}
function earCancel(){const e=ear;if(!e)return;ear=null;clearTimeout(e.t);clearTimeout(e.max);try{e.r.abort()}catch{}const s=run?.st[run.n];if(s?.k=='echo')redraw()}
function earEnd(){const e=ear,t=(e.buf+' '+e.part).trim();clearTimeout(e.t);clearTimeout(e.max);ear=null;const s=run?.st[run.n];if(s?.k!='echo')return;if(!t){s.msg=T('nohear');return redraw()}judge(t,e.wert)}
// Wort für Wort vergleichen; erkannte Ziffern („30“) gelten für das Zahlwort an derselben Stelle
function match(t,i,sp=S.lang){const p=LANGS[sp].p[i];
  if(sp=='ja'){const h=plain(t);return[...p.x].map(c=>!plain(c)||h.includes(plain(c))||!!p.h&&dist(plain(p.h),h)<=1)}
  const A=p.x.split(' '),a=A.map(plain),b=t.split(/\s+/).map(plain).filter(Boolean);if(a.join('')==b.join(''))return a.map(()=>true);
  const eq=(x,y)=>x==y||x.length>6&&dist(x,y)<=1,L=[...Array(a.length+1)].map(()=>Array(b.length+1).fill(0));
  for(let x=a.length-1;x>=0;x--)for(let y=b.length-1;y>=0;y--)L[x][y]=eq(a[x],b[y])?L[x+1][y+1]+1:Math.max(L[x+1][y],L[x][y+1]);
  const r=a.map(w=>!w),g=[];let x=0,y=0,xs=[],ys=[];const shut=()=>{if(xs.length&&ys.some(w=>/\d/.test(w))||xs.length&&xs.map(n=>a[n]).join('')==ys.join(''))xs.forEach(n=>r[n]=true);xs=[];ys=[]};
  while(x<a.length||y<b.length){if(x<a.length&&y<b.length&&eq(a[x],b[y])&&L[x][y]==L[x+1][y+1]+1){shut();r[x]=true;x++;y++}else if(y>=b.length||x<a.length&&L[x+1][y]>=L[x][y+1])xs.push(x++);else ys.push(y<b.length?b[y]:''),y++}
  shut();return r}
// Spielraum je Stufe A1 bis C2: Anteil der Wörter, der reicht | Nachsicht je Wort | Sprechpause in Sekunden | ab hier lohnt ein Tipp
const TOL=[[.6,1.5,3.2,1.1],[.6,1.2,3,.9],[.7,.8,2.6,.6],[.75,.5,2.3,.4],[.8,.25,2,.2],[.8,.1,2,0]],tol=i=>TOL[LV[i]]||TOL[0];
function judge(t,wert){const s=run.st[run.n],[teil,nach,,tipp]=tol(s.i);s.said=t;s.res=wert?wert.map(v=>v==null||v>-nach):match(t,s.i);const w=s.res.filter((_,n)=>!wert||wert[n]!=null),v=wert?wert.filter(x=>x!=null):[],m=v.length;
  // Satzende gesprochen und insgesamt klar nach diesem Satz geklungen? Sonst reicht der Spielraum nicht
  const echt=!m||!(m>=3&&Math.max(...v.slice(-2))<=-1.5||m>=5&&v[m-1]<=-2.5||v.reduce((q,x)=>q+Math.max(-5,Math.min(2,x)),0)/m<=0),part=(echt?1:.4)*w.filter(Boolean).length/(w.length||1);
  if(run.exam){s.best=Math.max(s.best||0,part);s.msg='';return redraw()}
  s.ok=part>=teil;s.open=true;if(!s.ok){if(wert&&s.res.every(Boolean))s.res[wert.indexOf(Math.min(...v))]=false;s.miss=true;s.msg=T('badp');return redraw()}
  // bestanden: höchstens ein Tipp, und nur zum schwächsten Wort
  let n=-1;const x=LANGS[S.lang].p[s.i].x,lang=k=>S.lang=='ja'||(x.split(' ')[k]||'').replace(/[^\p{L}]/gu,'').length>3;if(wert)wert.forEach((v,k)=>{if(v!=null&&v<-tipp&&lang(k)&&(n<0||v<wert[n]))n=k});else n=s.res.indexOf(false);
  s.res=s.res.map((_,k)=>k!=n);s.msg=n<0?wert&&v.some(x=>x<-tipp)?T('tipw','').match(/^.*?[!！]/)[0]:T('okp'):T('tipw','„'+(S.lang=='ja'?[...x].slice(Math.max(0,n-1),n+2).join(''):x.split(' ')[n]).replace(/[.,!?;:…。、！？]/g,'')+'“');grade(s.i,!s.miss);redraw()}
const sndTip=i=>{if(S.lang!='pt')return'';const s=run.st[run.n],o=[];LANGS.pt.p[i].x.split(' ').forEach((w,n)=>{const v=w.toLowerCase().replace(/[^\p{L}-]/gu,''),h=!s.res[n]&&SND.find(x=>x[0].test(v));if(h&&o.length<2)o.push(`<li><b lang="pt">${esc(v)}</b>: ${h[S.ui=='de'?1:2]}</li>`)});return o.length?`<ul class="stips">${o.join('')}</ul>`:''};
const Pm=s=>{const x=LANGS[S.lang].p[s.i].x;return`<strong lang="${LANGS[S.lang].v}">${(S.lang=='ja'?[...x]:x.split(' ')).map((w,n)=>`<span class="${s.res[n]?'wok':'wno'}">${esc(w)}</span>`).join(S.lang=='ja'?'':' ')}</strong>`};

window.LinguaLaden=v=>{if(duel?.r)dLaden(v);const e=ear;if(!e?.end&&!e?.r?.fertig&&!e?.zu)return;const l=$('.lis span');if(l&&v<1)l.textContent=T('check')+' … '+Math.round(v*100)+' %';if(e.end){clearTimeout(e.max);e.max=setTimeout(()=>earHang(e),25000)}};
/* ---- Lernlogik: wachsende Abstände, nie ein Rückstand ---- */
const GAP=[0,1,3,7,16,35,70],key=i=>S.lang+':'+i,card=i=>S.cards[key(i)];
const lvl=()=>TLV[S.topic],lvOf=i=>LEVELS[LV[i]],ixs=(l,g=S.lang)=>LANGS[g].p.map((_,i)=>i).filter(i=>LV[i]==l);
const tops=l=>[...new Set(ixs(l).map(i=>TI[i]))],code=i=>lvOf(i).n+'-'+String(ixs(LV[i]).indexOf(i)+1).padStart(2,'0');
const setLang=g=>{const l=lvl();S.lang=g;if(!tops(l).includes(S.topic))S.topic=tops(l)[0]},setUi=u=>{const old=S.ui;S.ui=u;if(S.lang==u)setLang(old)},tip=t=>S.lang=='pt'?S.ui=='de'?TIPS.pt[t]:TIPEN[t]:'';
const seen=()=>LANGS[S.lang].p.map((_,i)=>i).filter(card);
const rounds=()=>+S.days[today()]||0;
const late=()=>{const h=new Date().getHours(),n=+S.set.night;return n<24&&(h>=n||h<5)};
const quiet=()=>late()||rounds()>=S.set.cap;
function grade(i,ok){const c=card(i),t=Date.now();if(!c)S.cards[key(i)]={b:1,d:t+DAY,t,f:t};
  else if(run?.done[i]===undefined&&c.d<=t){const b=ok?Math.min(6,c.b+1):1;S.cards[key(i)]={...c,b,d:t+GAP[b]*DAY,t}}
  if(run)run.done[i]=ok;save()}
function choose(nNew,nOld){const L=lvl(),all=LANGS[S.lang].p.map((_,i)=>i).filter(i=>LV[i]<=L),t=Date.now();
  const due=all.filter(i=>card(i)&&card(i).d<=t).sort((a,b)=>card(a).d-card(b).d).slice(0,nOld);
  const inT=i=>TI[i]==S.topic,neu=all.filter(i=>!card(i)&&LV[i]==L),fresh=[...neu.filter(inT),...neu.filter(i=>!inT(i))].slice(0,nNew+nOld-due.length);
  const rest=shuffle(all.filter(i=>card(i)&&!due.includes(i))).slice(0,nNew+nOld-due.length-fresh.length);
  return{old:[...due,...rest],fresh}}
const words=i=>{const p=LANGS[S.lang].p[i],w=(S.lang=='ja'?p.h:p.x).replace(/[.,:!?¿¡]/g,'').split(/\s+/).filter(Boolean),n=Math.min(7,w.length);return Array.from({length:n},(_,k)=>w.slice(Math.round(k*w.length/n),Math.round((k+1)*w.length/n)).join(' '))};
// Gespräche: passende zur Stufe, das gewählte Thema zuerst
const talks=()=>{const a=shuffle(TALK.map((_,n)=>n).filter(n=>(n<32||S.lang=='pt')&&TLV[TALK[n][0]]<=lvl()));return[...a.filter(n=>TALK[n][0]==S.topic),...a.filter(n=>TALK[n][0]!=S.topic&&TLV[TALK[n][0]]==lvl()),...a.filter(n=>TLV[TALK[n][0]]<lvl())]};
const said=n=>SAY[S.lang][n],saidM=n=>SAY[S.ui][n]||SAY[S.ui=='de'?'de':'en'][n];
const CHECK={mix:['ear','pick'],sH:['ear'],sR:['pick'],sW:['build'],sS:['echo']},DEEP={mix:['write','echo','build'],sH:['ear'],sR:['pick'],sW:['write','build'],sS:['echo']};
function start(lv){const m=S.mode;let{old,fresh}=choose(lv==0?1:lv==1?2:3,lv==0?2:lv==1?2:3),st=[],a=0,b=0;
  const L=i=>LANGS[S.lang].p[i].x.length,fit=(k,i)=>k=='build'&&words(i).length<3?'write':k=='write'&&L(i)>48?'build':k;
  const chk=i=>({k:fit(CHECK[m][a++%CHECK[m].length],i),i}),deep=i=>({k:fit(DEEP[m][b++%DEEP[m].length],i),i}),talk=n=>({k:'talk',t:n,i:TALK[n][1]});
  if(lv==0)for(const i of shuffle([...old,...fresh]))st.push({k:'hear',i});
  else if(m=='sT'){fresh=[];for(const n of talks().slice(0,lv==1?3:5)){const t=talk(n);if(!card(t.i)){st.push({k:'hear',i:t.i});fresh.push(t.i)}st.push(t)}}
  else{if(old.length)st.push(deep(old[0]));
    for(const i of fresh)st.push({k:'hear',i},chk(i));
    for(const i of old.slice(1))st.push(a<=b?chk(i):deep(i));
    if(m=='mix')st.push(...talks().slice(0,lv).map(talk));
    if(lv==2&&(m=='mix'||m=='sR'))st.push({k:'pairs',ids:[...old,...fresh].slice(0,4)});
    for(const i of fresh.slice(0,2))st.push(deep(i))}
  const nt=fresh[0]!==undefined&&TI[fresh[0]];if(lv&&nt!==false&&tip(nt)&&!seen().some(i=>TI[i]==nt))st.splice(st.findIndex(x=>x.k=='hear'),0,{k:'tip',t:nt});
  preload(st.flatMap(x=>x.k=='talk'?[x.i,'d0']:x.k=='pairs'?x.ids:x.i!==undefined?[x.i]:[]));
  run={st,n:0,lv,done:{},got:[...new Set(fresh)]};prep();draw();speakStep()}
// Schreiben: Groß/klein, Akzente und Satzzeichen zählen nicht; bei langen Sätzen ist ein Tippfehler erlaubt
const plain=x=>{x=x.toLowerCase().replace(/ß/g,'ss').replace(/ı/g,'i').replace(/ł/g,'l').replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');return S.lang=='de'?x.replace(/([aou])e/g,'$1'):x};
const dist=(a,b)=>{let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(r[j]+1,q[j-1]+1,r[j-1]+(a[i-1]!=b[j-1]));r=q}return r[b.length]};
const right=(v,i)=>{const p=LANGS[S.lang].p[i];return[p.x,S.lang=='ja'&&p.h].filter(Boolean).some(x=>{const g=plain(x),t=plain(v);return t&&dist(g,t)<=Math.floor(g.length/12)})};
const gaps=(v,i)=>{const p=LANGS[S.lang].p[i],h=v.split(/\s+/).map(plain);return(S.lang=='ja'?p.h:p.x).split(' ').map(w=>h.includes(plain(w))?w:'_'.repeat(Math.max(2,[...w.replace(/[.,!?]/g,'')].length))).join(' ')};
function writeCheck(){const s=run.st[run.n],v=$('#wv').value;if(!v.trim())return;s.v=v;
  if(right(v,s.i)){s.ok=true;s.msg=T(s.miss?'got':'exact');grade(s.i,!s.miss);say(s.i)}else if(!s.miss){s.miss=true;s.gap=gaps(v,s.i)}else{s.ok=true;s.msg=T('right');grade(s.i,false);say(s.i)}redraw()}
function test(){run={st:LEVELS.flatMap((_,l)=>shuffle(ixs(l).filter(i=>words(i).length>2)).slice(0,3).map(i=>({k:'pick',i}))),n:0,lv:0,done:{},got:[],test:true,miss:0,res:LEVELS.length-1};prep();draw();speakStep()}
function answer(ok){const l=run.n/3|0;if(!ok)run.miss++;if(run.miss>1){run.res=l;return endTest()}run.n++;if(run.n%3==0)run.miss=0;if(run.n>=run.st.length)return endTest();prep();draw();speakStep()}
function endTest(){run.over=true;S.topic=tops(run.res)[0];save();hush();draw()}
function prep(){const s=run.st[run.n];if(!s)return;
  if(s.k=='talk'){s.o=shuffle(TALK[s.t].slice(1));s.no=[]}
  if(s.k=='pick'||s.k=='ear'){const o=shuffle(ixs(LV[s.i]).filter(i=>i!=s.i)).slice(0,run.exam?3:2);s.o=shuffle([s.i,...o]);s.no=[];}
  if(s.k=='build'){s.w=words(s.i);s.m=s.w.map((_,i)=>i);for(let n=0;n<9&&s.m.every((v,i)=>v==i);n++)s.m=shuffle(s.m);s.a=[]}
  if(s.k=='pairs'){s.l=shuffle(s.ids);s.r=shuffle(s.ids);s.ok=[];s.sel=null}}
const speakStep=()=>{const s=run?.st[run.n];if(!s||run.over||!S.set.auto)return;if(s.k=='talk')say('d'+s.t);else if((['hear','ear','write'].includes(s.k)||run.exam&&s.k=='build')||(s.k=='pick'&&run.test))say(s.i)};
/* ---- Abschlusstest: 20 Aufgaben aus der Stufe, eine Antwort je Aufgabe, Ergebnis erst am Ende ---- */
const PARTS=['sH','sR','sT','sW','sS'],PK={ear:0,pick:1,talk:2,write:3,build:3,echo:4},passed=(l,g=S.lang)=>S.pass[g+':'+l];
const myEx=()=>S.ex&&S.ex.lang==S.lang&&S.ex.L==lvl()?S.ex:null;
function exam(){const l=lvl();if(myEx())run=S.ex;else{const p=shuffle(ixs(l)),w=S.lang=='ja'?'build':'write',c=p.filter(i=>w!='build'||words(i).length>2);
  const wr=c.slice(0,4),o=p.filter(i=>!wr.includes(i)),t=shuffle(TALK.map((_,n)=>n).filter(n=>(n<32||S.lang=='pt')&&TLV[TALK[n][0]]==l)).slice(0,4),e=o.slice(0,5),r=[...o.slice(8),...e].slice(0,4);
  run={exam:true,lang:S.lang,L:l,n:0,lv:0,done:{},got:[],st:[...e.map(i=>({k:'ear',i})),...r.map(i=>({k:'pick',i})),...t.map(t=>({k:'talk',t,i:TALK[t][1]})),...wr.map(i=>({k:w,i})),...o.slice(5,8).map(i=>({k:'echo',i}))]};S.ex=run;prep();save()}
  preload([run.st[0].i,...run.st.some(x=>x.k=='talk')?['d0']:[]]);draw();scrollTo(0,0);speakStep()}
const point=s=>s.k=='write'?+right(s.v||'',s.i):s.k=='build'?+(s.a.map(w=>s.w[w]).join(' ')==s.w.join(' ')):s.k=='echo'?+(s.best>=tol(s.i)[0]):+(s.c==s.i);
function examNext(){const s=run.st[run.n];clearTimeout(ear?.t);if(ear)earCancel();hush();delete s.msg;run.n++;if(run.n<run.st.length){prep();save();draw();scrollTo(0,0);return speakStep()}
  const sec=PARTS.map(()=>[0,0]);for(const x of run.st){if(x.skip)continue;const v=point(x),q=sec[PK[x.k]];q[0]+=v;q[1]++;if(!v){run.bad=[...run.bad||[],x.i];const t=Date.now(),c=card(x.i);S.cards[key(x.i)]={...c,b:1,d:t,t,f:c?.f||t}}}
  const sum=sec.reduce((a,q)=>[a[0]+q[0],a[1]+q[1]],[0,0]);run.sec=sec;run.p=Math.round(100*sum[0]/sum[1]);run.win=run.p>=70&&sec.every(q=>q[0]*2>=q[1]);S.ex=null;
  if(run.win&&!(passed(run.L)?.p>run.p))S.pass[run.lang+':'+run.L]={p:run.p,t:Date.now(),sec};
  finish()}
const secs=x=>`<div class="exs">${x.map((q,n)=>`<div><b>${T(PARTS[n])}</b><span><i style="width:${q[1]?100*q[0]/q[1]:0}%"></i></span><em>${q[1]?q[0]+' / '+q[1]:T('exskip')}</em></div>`).join('')}</div>`;
const when=t=>new Date(t).toLocaleDateString(S.ui=='pt'?'pt-BR':S.ui,{day:'numeric',month:'long',year:'numeric'});
const cert=(l,c)=>`<div class="cert"><p class="skill">Lingua Commander</p><p>${T('ex')} · ${lname(S.lang)}</p><div class="big">${LEVELS[l].n}</div><p class="ok">${T('exyes')} · ${c.p} %</p><p>${when(c.t)}</p>${secs(c.sec)}<p class="mute small">${T('exnote')}</p></div>`;
function examCard(){const l=lvl(),c=passed(l),n=LEVELS[l].n,h=ixs(l).filter(card).length,z=ixs(l).length;return`<div class="note exc${h>=z*.8&&!c?' hot':''}"><h3>${T('ex')} ${n}${c?` <span class="ok">✓ ${T('exyes')}, ${c.p} %</span>`:''}</h3><p class="small">${T('exinfo')}</p><p class="small">${T('exrule')}${c||h>=z*.8?'':' '+T('exbest')+` (${h} / ${z})`}</p><button class="go2" id="exam">${T(myEx()?'exres':c?'exagain':'exgo',n)}</button></div>`}
function examStep(){const s=run.st[run.n];if(s?.k=='echo'&&!run.over)window.LinguaWarm?.();const V=LANGS[S.lang].v,L=LEVELS[run.L].n;let b='',ok=true;
  if(run.over)return`<div class="run-w"><div class="stage end">${run.win?cert(run.L,{p:run.p,t:Date.now(),sec:run.sec}):`<h1>${T('exno')}</h1><div class="big">${run.p} %</div><p class="small">${T('exrule')}</p>${secs(run.sec)}`}${run.bad?`<p>${T('exweak')}</p><ul>${[...new Set(run.bad)].slice(0,6).map(i=>`<li><b lang="${V}">${esc(LANGS[S.lang].p[i].x)}</b><br><span class="mute">${esc(M(i))}</span></li>`).join('')}</ul>`:''}</div><div class="foot">${run.win&&LEVELS[run.L+1]?`<button class="go" id="exup">${T('exup',LEVELS[run.L+1].n)}</button>`:''}${run.win?'':`<button class="go" id="exam">${T('exagain')}</button>`}<button class="go2" id="done">${T('today')}</button></div></div>`;
  const opts=(f,l)=>{ok=s.c!==undefined;return`<div class="opts" role="group">${s.o.map(i=>`<button data-pick="${i}" ${l?`lang="${V}"`:''} aria-pressed="${s.c==i}">${esc(f(i))}</button>`).join('')}</div>`},X=i=>LANGS[S.lang].p[i].x;
  if(s.k=='ear')b=`<h2>${T('earq')}</h2>${plays(s.i)}${opts(X,1)}`;
  if(s.k=='pick')b=`<h2>${T('what')}</h2><div class="phrase"><strong lang="${V}">${esc(X(s.i))}</strong></div>${opts(M)}`;
  if(s.k=='talk')b=`<h2>${T('replyq')}</h2><div class="phrase they"><strong lang="${V}">${esc(said(s.t))}</strong>${plays('d'+s.t)}</div>${opts(X,1)}`;
  if(s.k=='write')b=`<h2>${T('exdict')}</h2>${plays(s.i)}<form id="wf"><input type="text" id="wv" lang="${V}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" aria-label="${T('exdict')}" placeholder="${T('ph')}" value="${esc(s.v||'')}"></form>`;
  if(s.k=='build'){ok=s.a.length==s.w.length;b=`<h2>${T('exord')}</h2>${plays(s.i)}<div class="slot" aria-label="${T('exord')}">${s.a.map((w,n)=>`<button class="tile" data-back="${n}">${esc(s.w[w])}</button>`).join('')}</div><div class="tiles">${s.m.map(w=>`<button class="tile" data-w="${w}" ${s.a.includes(w)?'disabled':''}>${esc(s.w[w])}</button>`).join('')}</div>`}
  if(s.k=='echo'){ok=s.best!==undefined;b=`<h2>${T('exread')}</h2><div class="phrase"><strong lang="${V}">${esc(X(s.i))}</strong>${S.lang=='ja'?`<span class="hint">${esc(LANGS.ja.p[s.i].h)}</span>`:''}</div>${ear?LIS(V):''}${ear?'':(ok?mine():'')+camBox()}`;
    b+=ear?`<button class="go2" id="micstop">${T('micdone')}</button>`:micBtn('go2',ok);if(!ok)b+=`<button class="lnk" id="exskip">${T('skipm')}</button>`}
  return`<div class="run-w"><div class="bar"><button class="chip" id="quit">${T('exstop')}</button><div role="progressbar" aria-label="${T('ex')}" aria-valuemin="0" aria-valuemax="${run.st.length}" aria-valuenow="${run.n}"><i style="width:${100*(run.n+.15)/run.st.length}%"></i></div><span class="cnt">${run.n+1} / ${run.st.length}</span></div><div class="stage"><p class="skill">${T('ex')} ${L} · ${T(PARTS[PK[s.k]])}</p>${b}<p class="fb" role="status">${esc(s.msg||'')}</p></div><div class="foot"><button class="go" id="exnx" ${ok&&!ear?'':'disabled'}>${T('next')}</button></div></div>`}
function next(){hush();run.n++;if(run.n>=run.st.length)finish();else{prep();draw();speakStep()}}
function finish(){run.over=true;S.days[today()]=rounds()+1;for(const d of Object.keys(S.days).sort().slice(0,-40))delete S.days[d];save();hush();draw()}

/* ---- Bilder ---- */
const LIT=[3,7,10];
const pt=(a,r)=>{a=(a-90)*Math.PI/180;return(200+r*Math.cos(a)).toFixed(1)+' '+(160+r*Math.sin(a)).toFixed(1)};
const arc=(a,b,r)=>`M${pt(a,r)}A${r} ${r} 0 0 1 ${pt(b,r)}`;
const DEFS=`<defs><radialGradient id="gGlow"><stop stop-color="var(--sea)" stop-opacity=".55"/><stop offset=".55" stop-color="var(--sea)" stop-opacity=".14"/><stop offset="1" stop-color="var(--sea)" stop-opacity="0"/></radialGradient></defs>`;
// Zeichen: kantige Sprechblase mit Schallwelle im Energiering
const WAVE=[14,30,52,34,66,44,58,26,12];
const reactor=(e,mid)=>`<g id="rx" data-e="${e}"><circle class="glow" cx="200" cy="160" r="156" fill="url(#gGlow)"/>
<circle cx="200" cy="160" r="150" fill="none" stroke="var(--line)"/><circle class="spin" cx="200" cy="160" r="116" fill="none" stroke="var(--sea)" stroke-width="2" stroke-dasharray="3 9.147" opacity=".65"/>
${Array.from({length:10},(_,i)=>`<path class="coil" data-n="${i}" d="${arc(i*36+2.5,i*36+33.5,135)}"/>`).join('')}
<path d="M138 104H246L266 124V194L246 214H190L160 240V214H138L118 194V124z" transform="translate(8 -2)" fill="var(--card)" stroke="var(--ink)" stroke-width="5" stroke-linejoin="miter"/>
<g class="core wave" stroke="var(--sea)" stroke-width="7" stroke-linecap="round">${WAVE.map((h,n)=>`<path style="animation-delay:${-n*.23}s" d="M${148+n*13} ${157-h/2}v${h}"/>`).join('')}</g>${mid}</g>`;
function scene(){const n=rounds(),c=S.set.cap;
return`<svg viewBox="0 0 400 330" role="img" aria-label="${T('reactor')}. ${T('today')} ${n}/${c}">${DEFS}${reactor(tide,`<path d="M136 290H264V318L254 328H126V300z" fill="var(--bg)" stroke="var(--line)" stroke-width="1.500"/><text x="195" y="316" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ink)">${n}/${c} <tspan class="rj" font-size="17" font-weight="700">${T('rounds')}</tspan></text>`)}</svg>`}
const cells=i=>{const b=card(i)?.b||0;return`<span class="cells" role="img" aria-label="${T('strength')} ${b}/6">${Array.from({length:6},(_,n)=>`<i class="${n<b?'on':''}"></i>`).join('')}</span>`};
const lbar=()=>`<div class="lbar">${LEVELS.map((l,k)=>{const h=seen().filter(i=>LV[i]==k).length,z=ixs(k).length;return`<div class="${k==lvl()?'cur':''}"><b>${l.n}</b><span><i style="width:${100*h/z}%"></i></span><em>${h} / ${z}</em></div>`}).join('')}</div>`;
const PLAY='<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M5 3v14l12-7z"/></svg>';
const plays=i=>`<div class="plays"><button class="play" data-say="${i}">${PLAY}${T('listen')}</button><button class="chip" data-slow="${i}">${T('slow')}</button></div><p id="vmsg" class="small mute" role="status"></p>`;
const P=i=>{const p=LANGS[S.lang].p[i];return`<strong lang="${LANGS[S.lang].v}">${esc(p.x)}</strong>${p.h&&(S.ui=='de'||S.lang=='ja')?`<span class="hint">${S.lang=='ja'||S.ui!='de'?'':'Aussprache etwa: '}${esc(p.h)}</span>`:''}`};

/* ---- Ansichten ---- */
const TD=i=>[T('e'+i),T('f'+i),T('g'+i),T('min',[1,3,5][i])];
function home(){preload([ixs(lvl())[0]]);const n=seen().length,q=quiet(),last=Math.max(0,...Object.values(S.cards).map(c=>c.t)),gap=last&&Date.now()-last>3*DAY;
return`<div class="home"><div class="pic">${scene()}</div><div class="wrap"><div><h1>${T(gap?'hi':'ask')}</h1><p class="mute">${gap?T('gap'):n?T('inst',n):T('pickE')}</p></div>
<div class="tide" role="group" aria-label="${T('ask')}">${[0,1,2].map(TD).map((t,i)=>`<button data-tide="${i}" aria-pressed="${tide==i}"><b>${t[0]}</b><span>${t[1]}</span></button>`).join('')}</div>
<p id="tdesc" ${q?"hidden":""}>${TD(tide)[2]}</p>
${q?`<div class="note"><b>${T(late()?'late':'enough')}</b><p class="small">${T('quietp')}</p></div><button class="go2" id="go" data-lv="0">${T('quietb')}, ${T('min',1)}</button>`:`<button class="go" id="go" data-lv="${tide}">${T('start')}, ${TD(tide)[3]}</button>`}
<div><h3>${T('mode')}</h3><div class="modes" role="group" aria-label="${T('mode')}">${MODES.map(k=>`<button data-skill="${k}" aria-pressed="${S.mode==k}">${T(k)}</button>`).join('')}</div></div>
<div class="note duo"><div><b>${T('duel')}</b><p class="small mute">${T('dinfo')}</p></div><button class="go2" data-dz="open">${T('dtug')} / ${T('dtalk')}</button></div>
<div><div class="lh"><h3>${T('level')}</h3><button class="lnk" id="lvinfo">${T('which')}</button></div><div class="seg" role="group" aria-label="${T('level')}">${LEVELS.map((l,i)=>`<button data-level="${i}" aria-pressed="${lvl()==i}" ${passed(i)?`class="won" aria-label="${l.n}, ${T('exyes')}"`:''}>${l.n}</button>`).join('')}</div><p class="mute small">${LD(lvl())}</p></div>${examCard()}<div><h3>${T('topic')}</h3><div class="topics"><button id="luck">${T('luck')}</button>${tops(lvl()).map(i=>`<button data-topic="${i}" aria-pressed="${S.topic==i}">${TP(i)}</button>`).join('')}</div>${tip(S.topic)?`<details><summary>${T('gram')}</summary><p>${tip(S.topic)}</p></details>`:''}${S.lang=='pt'&&S.ui!='de'&&S.ui!='en'?`<p class="mute small">${T('enNote')}</p>`:''}</div></div></div>`}
function beach(){const f=seen();return`<div class="wrap"><div><h1>${T('store')}</h1><p class="mute">${f.length?`${lname(S.lang)}: ${f.length} / ${LANGS[S.lang].p.length}. ${T('storep')}`:T('empty')}</p></div>${lbar()}${LEVELS.map((_,l)=>passed(l)?cert(l,passed(l)):'').join('')}<p id="vmsg" class="small" role="status"></p>
${f.length?'':`<button class="go" id="go" data-lv="0">${T('first')}</button>`}
${TOPICS.map((t,k)=>{const a=f.filter(i=>TI[i]==k);return a.length?`<section class="set"><h2>${TP(k)} <span class="mute">${LEVELS[TLV[k]].n}</span></h2><div class="finds">${a.map(i=>`<button data-say="${i}"><code>${code(i)}</code><div><b lang="${LANGS[S.lang].v}">${esc(LANGS[S.lang].p[i].x)}</b><span>${esc(M(i))}</span></div>${cells(i)}</button>`).join('')}</div></section>`:''}).join('')}</div>`}
function more(){const s=S.set,opt=(a,v)=>a.map(([x,t])=>`<option value="${x}" ${x==v?'selected':''}>${t}</option>`).join('');
const sec=(h,x)=>`<section class="set"><h2>${T(h)}</h2>${x}</section>`,codes=[...new Set([...(HELPBY[S.ui]||[]),'BR'])];
return`<div class="wrap"><h1>${T('more')}</h1><div class="setg">
${sec('menu',`<select id="uisel" aria-label="${T('menu')}">${opt(Object.keys(UT).map(k=>[k,lname(k,k)]),S.ui)}</select>`)}
${sec('parked',`<p class="mute small">${T('parkp')}</p><form id="nf" class="row"><input type="text" id="note" maxlength="300" aria-label="${T('thought')}" placeholder="${T('thought')}" value="${esc(draft)}"><button class="go2" style="flex:0 1 130px">${T('parkb')}</button></form>${S.notes.map(n=>`<div class="nt"><span>${esc(n.x)}</span><button class="chip" data-del="${esc(n.id)}">${T('doneb')}</button></div>`).join('')}`)}
${sec('limits',`<label for="cap">${T('cap')}</label><select id="cap" data-set="cap">${opt([1,2,3,4,5,6].map(n=>[n,n]),s.cap)}</select><label for="night">${T('night')}</label><select id="night" data-set="night">${opt([...[20,21,22,23].map(n=>[n,n+':00']),[24,T('never')]],s.night)}</select>`)}
${sec('senses',[['auto','auto'],['slow','sslow'],['calm','calm']].map(([k,t])=>`<label class="ck"><input type="checkbox" id="s-${k}" data-set="${k}" ${s[k]?'checked':''}>${T(t)}</label>`).join('')+`<div class="plays" style="justify-content:start"><button class="play" data-say="${LANGS[S.lang].p.findIndex((_,i)=>TI[i]==S.topic)}">${PLAY}${T('listen')}</button></div><p id="vmsg" class="small" role="status"></p><p class="mute small">${T('nospeak')}</p>`)}
${sec('why',[1,2,3,4].map(n=>`<p><b>${T('w'+n)}</b> ${T('v'+n)}</p>`).join(''))}
${sec('much',`<p>${T('muchp')}</p><p>${codes.map(c=>`${cname(c)}: <a href="tel:${HELP[c].replace(/ /g,'')}">${HELP[c]}</a>`).join('<br>')}</p><p>${T('danger')}: 112 (EU, TR), 192 (BR), 911 (US), 119 (JP)</p>`)}
${sec('yours',`<p id="sync" class="mute" role="status"></p><div class="row"><button class="go2" id="copy">${T('copy')}</button><button class="go2" id="imp">${T('paste')}</button><button class="go2" id="rst">${T('del')}</button></div>`)}</div></div>`}
const mine=()=>window.LinguaAufnahme?`<button class="chip" id="mine">${T('mine')}</button>`:'',LIS=V=>`<div class="lis" role="status"><i></i><i></i><i></i><span>${T('lis')}</span></div><p class="live" id="live" lang="${V}"></p>`;
const tag=k=>`<p class="skill">${T(k)}</p>`;
function step(){if(run.exam)return examStep();const s=run.st[run.n];if(s?.k=='echo'&&!run.over)window.LinguaWarm?.();
if(run.over&&run.test){const l=LEVELS[run.res];return`<div class="run-w"><div class="stage end"><p>${T('tstart')}</p><div class="big">${l.n}</div><p>${LK(run.res)}</p><p class="mute small">${T('tnote')}</p></div><div class="foot"><button class="go" id="done">${T('start')}: ${l.n}</button></div></div>`}
if(run.over){const got=run.got,q=quiet();return`<div class="run-w"><div class="stage end"><div class="phrase"><svg class="mini" viewBox="40 0 320 320" aria-hidden="true">${DEFS}${reactor(2,'')}</svg><h1>${T('ok')}</h1><p>${got.length?T('newst',got.length):T('firmer')}</p><ul>${(got.length?got:Object.keys(run.done).map(Number)).slice(0,5).map(i=>`<li><code>${code(i)}</code> ${esc(LANGS[S.lang].p[i].x)}</li>`).join('')}</ul>${lbar()}</div>${run.parked?`<div class="note">${T('wherep')}</div>`:''}<p style="text-align:center">${T(q?late()?'lateend':'capend':'okend')}</p></div><div class="foot"><button class="go" id="done">${T('fin')}</button>${q?'':`<button class="go2" id="more1">${T('again')}</button>`}</div></div>`}
let b='',f='';
if(s.k=='tip'){b=`<h2>${T('short')}</h2><div class="phrase tip"><p>${tip(s.t)}</p></div>`;f=`<button class="go" id="nx">${T('next')}</button>`}
if(s.k=='hear'){b=`${tag('sH')}<div class="phrase">${P(s.i)}<span class="de">${esc(M(s.i))}</span>${plays(s.i)}</div>`;f=`<button class="go" id="nx">${T('next')}</button>`}
if(s.k=='pick'){b=`${tag('sR')}<h2>${T('what')}</h2><div class="phrase">${P(s.i)}${plays(s.i)}</div><div class="opts">${s.o.map(i=>`<button data-pick="${i}" class="${s.no.includes(i)?'no':s.ok&&i==s.i?'yes':''}" ${s.ok||s.no.includes(i)?'disabled':''}>${esc(M(i))}</button>`).join('')}</div>`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:run.test?`<button class="go2" id="dunno">${T('dunno')}</button>`:''}
if(s.k=='build'){b=`${tag('sW')}<h2>${T('build')}</h2><p class="de" style="font-size:20px">${esc(M(s.i))}</p><div class="slot" aria-label="${T('build')}">${s.a.map((w,n)=>`<button class="tile" data-back="${n}" ${s.ok?'disabled style="visibility:visible"':''}>${esc(s.w[w])}</button>`).join('')}</div><div class="tiles">${s.ok?'':s.m.map(w=>`<button class="tile" data-w="${w}" ${s.a.includes(w)?'disabled':''}>${esc(s.w[w])}</button>`).join('')}</div>${s.ok?plays(s.i):''}`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:`<button class="go2" id="help">${T('show')}</button>`}
if(s.k=='ear'){const V=LANGS[S.lang].v;b=`${tag('sH')}<h2>${T('earq')}</h2><div class="phrase">${s.ok?`<span class="de">${esc(M(s.i))}</span>`:''}${plays(s.i)}</div><div class="opts">${s.o.map(i=>`<button data-pick="${i}" lang="${V}" class="${s.no.includes(i)?'no':s.ok&&i==s.i?'yes':''}" ${s.ok||s.no.includes(i)?'disabled':''}>${esc(LANGS[S.lang].p[i].x)}</button>`).join('')}</div>`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:''}
if(s.k=='write'){b=`${tag('sW')}<h2>${T('writeq')}</h2><div class="phrase"><span class="de">${esc(M(s.i))}</span>${s.ok?P(s.i):s.gap?`<strong class="gap">${esc(s.gap)}</strong>`:''}${plays(s.i)}</div><form id="wf"><input type="text" id="wv" lang="${LANGS[S.lang].v}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" aria-label="${T('writeq')}" placeholder="${T('ph')}" value="${esc(s.v||'')}" ${s.ok?'readonly':''}><p class="mute small">${T('accents')}</p></form>`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:`<button class="go" id="check">${T('check')}</button><button class="go2" id="help">${T('show')}</button>`}
if(s.k=='talk'){const V=LANGS[S.lang].v;b=`${tag('sT')}<h2>${T('replyq')}</h2><div class="phrase they"><strong lang="${V}">${esc(said(s.t))}</strong><span class="de">${esc(saidM(s.t))}</span>${plays('d'+s.t)}</div><div class="opts me">${s.o.map(i=>`<button data-pick="${i}" lang="${V}" class="${s.no.includes(i)?'no':s.ok&&i==s.i?'yes':''}" ${s.ok||s.no.includes(i)?'disabled':''}>${esc(LANGS[S.lang].p[i].x)}${s.ok||s.no.includes(i)?`<span lang="${S.ui}">${esc(M(i))}</span>`:''}</button>`).join('')}</div>`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:''}
if(s.k=='echo'){const V=LANGS[S.lang].v;if(LV[s.i]<2)s.open=true;b=`${tag('sS')}<h2>${T('aloud').replace('{l}',lname(S.lang))}</h2><div class="phrase"><span class="de" style="font-size:22px">${esc(M(s.i))}</span>${!s.open?`<p class="hint">${T('whisper')}</p>`:(s.res?Pm(s)+(ear?'':mine())+sndTip(s.i):P(s.i))+plays(s.i)}</div>${s.ok?'':ear?LIS(V):micZu?camBox():`<p class="mute small">${T('priv')}</p>`}`;
const sk=`<button class="go2" data-echo="0">${T('skipm')}</button>`;f=s.ok?`<button class="go" id="nx">${T('next')}</button>`:ear?`<button class="go" id="micstop">${T('micdone')}</button>${sk}`:micBtn('go',s.res)+(s.open?sk:`<button class="go2" id="open">${T('solve')}</button>`)}
if(s.k=='pairs'){const B=(i,d,t)=>`<button data-pair="${d}${i}" aria-pressed="${s.sel==d+i}" class="${s.ok.includes(i)?'yes':''}" ${s.ok.includes(i)?'disabled':''}>${esc(t)}</button>`;b=`${tag('sR')}<h2>${T('pairs')}</h2><div class="pairs">${s.l.map((l,n)=>B(l,'a',LANGS[S.lang].p[l].x)+B(s.r[n],'b',M(s.r[n]))).join('')}</div>`;f=s.ok.length==s.ids.length?`<button class="go" id="nx">${T('next')}</button>`:''}
return`<div class="run-w"><div class="bar"><button class="chip" id="quit">${T('quit')}</button><div role="progressbar" aria-label="${T('rounds')}" aria-valuemin="0" aria-valuemax="${run.st.length}" aria-valuenow="${run.n}"><i style="width:${100*(run.n+.15)/run.st.length}%"></i></div><button class="chip" id="park">${T('thought')}</button></div><div class="stage">${b}<p class="fb" role="status">${esc(s.msg||'')}</p></div><div class="foot">${f}</div></div>`}
function look(){const r=document.documentElement;r.dataset.look=S.skin;S.set.calm?r.dataset.calm='':delete r.dataset.calm}
function draw(){document.body.classList.toggle('run',!!(run||duel));$('#langBtn').textContent=lname(S.lang);$('#uiBtn').textContent=S.ui.toUpperCase();$('#uiBtn').ariaLabel=T('menu')+': '+lname(S.ui);$('#look').ariaLabel=T('colors');document.documentElement.lang=S.ui;['today','store','more'].forEach((k,i)=>$('#nav').children[i].textContent=T(k));
  app.innerHTML=run?step():duel?duelView():view=='lager'?beach():view=='einstellungen'?more():home();status();
  for(const a of $('#nav').children)a.hash=='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}
const redraw=()=>{const a=document.activeElement,s=a?.id?'#'+a.id:['pick','w','pair','tide','topic','level','skill'].map(k=>a?.dataset?.[k]!==undefined&&`[data-${k}="${a.dataset[k]}"]`).find(Boolean);const x=$('.topics')?.scrollLeft;draw();if(x)$('.topics').scrollLeft=x;
  const e=s&&$(s);(e&&!e.disabled?e:run?$('#nx,#exnx:not(:disabled)')||$('.stage button:not(:disabled)'):null)?.focus({preventScroll:true})};

/* ---- Duell zu zweit an einem Handy: Tauziehen (gleichzeitig) und Sprechduell (abwechselnd) ---- */
let duel=null;const DKEY='lingua-duell',STK=[[0,1],[45,0],[50,0],[1,1],[69,0]]; // Satz zum Einsatz | wer ihn sagt: 1 Sieger, 0 Verlierer
const tu=(u,k,n)=>(UT[u][k]||UT.en[k]).replace('{n}',()=>n);
const dLoad=()=>{let o=null;try{o=JSON.parse(localStorage.getItem(DKEY))}catch{}const ok=p=>p&&UT[p.u]&&LANGS[p.g]&&p.u!=p.g&&LEVELS[p.l];
  return o&&Array.isArray(o.p)&&o.p.length==2&&o.p.every(ok)?{p:o.p.map(p=>({n:String(p.n||'').slice(0,14),u:p.u,g:p.g,l:p.l})),stake:STK[o.stake]?o.stake:0,w:[+o.w?.[0]||0,+o.w?.[1]||0]}:{p:[{n:'',u:S.ui,g:S.lang,l:lvl()},{n:'',u:S.lang,g:S.ui,l:0}],stake:0,w:[0,0]}};
const dSave=()=>{try{localStorage.setItem(DKEY,JSON.stringify({p:duel.p,stake:duel.stake,w:duel.w}))}catch{}};
const dn=k=>duel.p[k].n.trim()||T('dper',k+1),MU=(i,u)=>LANGS[u].p[i]?.x??(u=='de'?DE[i]:EXEN[i-96]);
const dPool=(p,max)=>{const a=LANGS[p.g].p.map((_,i)=>i).filter(i=>LV[i]==p.l&&(i<96||p.u=='de'||p.u=='en'||LANGS[p.u].p[i])),k=a.filter(i=>LANGS[p.g].p[i].x.length<=max);return k.length>=8?k:a};
function dStop(){if(!duel)return;clearTimeout(duel.t);clearTimeout(duel.max);duel.s?.forEach(s=>clearTimeout(s.t));const r=duel.r;duel.r=null;try{r?.abort()}catch{}hush()}
addEventListener('lingua-pause',()=>{if(duel?.r){dStop();duel.m='micre';draw()}});
function dNext(k){const d=duel,p=d.p[k],s=d.s[k];if(!s.q.length)s.q=shuffle(dPool(p,46)).filter(i=>i!=s.i);s.i=s.q.shift();
  const m=MU(s.i,p.u),o=[];for(const i of shuffle(dPool(p,46)))if(o.length<2&&i!=s.i&&MU(i,p.u)!=m&&!o.some(x=>MU(x,p.u)==MU(i,p.u)))o.push(i);s.o=shuffle([s.i,...o]);s.c=null}
const dSide=k=>{const d=duel,p=d.p[k],s=d.s[k],x=LANGS[p.g].p[s.i].x,l=x.length;return`<p class="small dnm"><b>${esc(dn(k))}</b> <span>${s.c!=null&&s.c!=s.i?tu(p.u,'dwait'):tu(p.u,'dhow')}</span></p><strong lang="${LANGS[p.g].v}" class="${l>34?'lang2':l>20?'lang1':''}">${esc(x)}</strong><div class="dopt" lang="${p.u}">${s.o.map(i=>`<button data-dt="${k}:${i}" class="${s.c==null?'':i==s.i?'yes':i==s.c?'no':''}">${esc(MU(i,p.u))}</button>`).join('')}</div>`};
const dField=()=>{const e=$('.tug');if(e)e.style.setProperty('--pos',duel.pos)};
function tugTap(b){const d=duel;if(d?.v!='tug')return;const[k,i]=b.dataset.dt.split(':').map(Number),s=d.s[k];if(s.c!=null)return;s.c=i;const ok=i==s.i;
  if(ok){d.pos+=k?-1:1;dField()}else s.q.splice(2,0,s.i);$('#dp'+k).innerHTML=dSide(k);
  if(Math.abs(d.pos)>=5||d.late&&d.pos)return dEnd(d.pos>0?0:1);
  s.t=setTimeout(()=>{if(duel!=d||d.v!='tug')return;dNext(k);$('#dp'+k).innerHTML=dSide(k)},ok?420:2300)}
document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-dt]');if(b){e.preventDefault();tugTap(b)}});
function dStart(){const d=duel;dSave();d.pos=0;d.late=false;d.m='';d.win=null;
  if(d.game=='tug'){d.s=[{q:[],i:-1},{q:[],i:-1}];dNext(0);dNext(1);d.v='count';d.n=3;const go=()=>{if(duel!=d||d.v!='count')return;if(--d.n){draw();d.t=setTimeout(go,900)}else{d.v='tug';draw();d.t=setTimeout(()=>{if(d.v!='tug')return;d.late=true;$('.tug')?.classList.add('late');if(d.pos)dEnd(d.pos>0?0:1)},90000)}};d.t=setTimeout(go,900)}
  else{d.v='pass';d.n=0;d.pt=[[],[]];d.q=d.p.map(p=>shuffle(dPool(p,40)).slice(0,3));window.LinguaWarm?.()}
  draw()}
function dEnd(w){const d=duel;dStop();d.win=w;if(w!=null)d.w[w]++;dSave();const v=d.v;d.v='end';if(v!='tug')return draw();d.t=setTimeout(()=>{if(duel==d)draw()},600)}
/* Sprechduell: Punkte aus der Erkennung, mit dem Spielraum der jeweiligen Stufe */
const dMsg=k=>{if(!duel)return;clearTimeout(duel.max);duel.r=null;duel.m=k;draw()};
const dHang=()=>{const r=duel?.r;if(!r)return;duel.r=null;try{r.abort()}catch{}dMsg('micre')};
function dLaden(v){const l=$('.lis span'),d=duel;if(!d.zu)return;clearTimeout(d.max);d.max=setTimeout(dHang,25000);if(l&&v<1)l.textContent=tu(d.p[d.n%2].u,'check')+' … '+Math.round(v*100)+' %'}
function dListen(){const d=duel,k=d.n%2,p=d.p[k],i=d.q[k][d.n>>1],r=d.r=new Rec();hush();d.m='';d.zu=false;let t='',w=null;r.lang=LANGS[p.g].v;r.ziel=i;r.pause=TOL[p.l][2];r.interimResults=true;
  const zu=()=>{d.zu=true;clearTimeout(d.max);d.max=setTimeout(dHang,25000);const l=$('.lis span');if(l)l.textContent=tu(p.u,'check')+' …'};
  r.onspeechend=()=>{if(d.r==r)zu()};r.onresult=v=>{if(d.r!=r)return;t='';w=v.wert;for(const x of v.results)t+=' '+x[0].transcript};
  r.onerror=v=>{if(d.r==r)dMsg(['not-allowed','audio-capture'].includes(v.error)?'nomic':v.error=='no-speech'?'nohear':'micre')};
  r.onend=()=>{if(d.r!=r)return;if(!t.trim())return dMsg('nohear');clearTimeout(d.max);d.r=null;dScore(k,i,t,w)};
  d.stop=()=>{if(d.zu)return;zu();try{r.stop()}catch{dHang()}};d.max=setTimeout(d.stop,22000);
  try{r.start()}catch{return dMsg('nomic')}draw()}
function dScore(k,i,t,wert){const d=duel,p=d.p[k],nach=TOL[p.l][1];let q;
  if(wert){const v=wert.filter(x=>x!=null),m=v.length;d.res=wert.map(x=>x==null||x>-nach);
    const echt=!(m>=3&&Math.max(...v.slice(-2))<=-1.5||m>=5&&v[m-1]<=-2.5||v.reduce((s,x)=>s+Math.max(-5,Math.min(2,x)),0)/(m||1)<=0);
    q=m?v.reduce((s,x)=>s+Math.max(0,Math.min(1,1+x/(nach+2.5))),0)/m*(echt?1:.35):.6}
  else{d.res=match(t,i,p.g);q=d.res.filter(Boolean).length/(d.res.length||1)}
  const n=Math.round(q*10);d.pt[k].push(n);d.v='pts';draw()}
const dSum=k=>d0(duel.pt?.[k]),d0=a=>(a||[]).reduce((x,y)=>x+y,0);
const dBar=()=>`<div class="bar"><button class="chip" data-dz="quit">${T('quit')}</button><p class="dsc">${esc(dn(0))} <b>${dSum(0)}</b> : <b>${dSum(1)}</b> ${esc(dn(1))}</p></div>`;
function duelView(){const d=duel;
if(d.v=='set'){const sel=(k,f,v,o)=>`<select data-ds="${k}:${f}" aria-label="${esc(dn(k))}: ${T(f=='u'?'dspk':f=='g'?'dlrn':'level')}">${o.map(([a,t])=>`<option value="${a}" ${a==v?'selected':''}>${t}</option>`).join('')}</select>`,L=Object.keys(LANGS).map(g=>[g,lname(g)]);
return`<div class="run-w"><div class="bar"><button class="chip" data-dz="quit">${T('back')}</button><h2>${T('duel')}</h2></div>
${d.p.map((p,k)=>`<section class="dpl p${k}"><input type="text" data-dn="${k}" maxlength="14" autocomplete="off" aria-label="${T('dname')} ${k+1}" placeholder="${T('dname')} ${k+1}" value="${esc(p.n)}"><div class="dgr"><label><span>${T('dspk')}</span>${sel(k,'u',p.u,L)}</label><label><span>${T('dlrn')}</span>${sel(k,'g',p.g,L)}</label><label><span>${T('level')}</span>${sel(k,'l',p.l,LEVELS.map((l,i)=>[i,l.n]))}</label></div></section>`).join('')}
<div class="tabs" role="group">${['tug','talk'].map(g=>`<button data-dz="g-${g}" aria-pressed="${d.game==g}">${T('d'+g)}</button>`).join('')}</div><p>${T('d'+d.game+'p')}</p>${d.game=='talk'&&inClaude?`<div class="note"><p>${T('camhow')}</p></div>`:''}
<div><h3>${T('dstake')}</h3><div class="topics wrapd">${STK.map((_,n)=>`<button data-dz="s-${n}" aria-pressed="${d.stake==n}">${T('st'+n)}</button>`).join('')}</div></div>
<div class="foot"><button class="go" data-dz="start" ${d.game=='talk'&&inClaude?'disabled':''}>${T('dgo')}</button></div></div>`}
if(d.v=='count')return`<div class="dcount" role="status">${[1,0].map(k=>`<div class="p${k}"><b>${esc(dn(k))}</b><span class="big">${d.n}</span></div>`).join('')}</div>`;
if(d.v=='tug')return`<div class="tug" style="--pos:${d.pos}"><i class="fld"></i><section id="dp1" class="p1">${dSide(1)}</section><div class="dmid"><button class="chip" data-dz="quit">${T('quit')}</button></div><section id="dp0" class="p0">${dSide(0)}</section></div>`;
const k=d.n%2,p=d.p[k],U=(x,n)=>tu(p.u,x,n);
if(d.v=='pass')return`<div class="run-w">${dBar()}<div class="stage"><div class="phrase dpl p${k}" lang="${p.u}"><h1>${esc(U('dturn',dn(k)))}</h1><p>${U('dtake')}</p><p class="mute">${(d.n>>1)+1} / 3</p></div></div><div class="foot"><button class="go" data-dz="turn">${U('dgo')}</button></div></div>`;
if(d.v=='say'||d.v=='pts'){const i=d.q[k][d.n>>1],x=LANGS[p.g].p[i],ja=p.g=='ja',pt=d.v=='pts'?d.pt[k][d.pt[k].length-1]:0,W=ja?[...x.x]:x.x.split(' ');
return`<div class="run-w" lang="${p.u}">${dBar()}<div class="stage"><h2>${esc(U('aloud').replace('{l}',lname(p.g,p.u)))}</h2><div class="phrase dpl p${k}"><span class="de">${esc(MU(i,p.u))}</span><strong lang="${LANGS[p.g].v}">${d.v=='pts'?W.map((w,n)=>`<span class="${d.res[n]?'wok':'wno'}">${esc(w)}</span>`).join(ja?'':' '):esc(x.x)}</strong>${ja?`<span class="hint">${esc(x.h)}</span>`:''}${d.r?'':`<div class="plays"><button class="play" data-dz="hear">${PLAY}${U('listen')}</button><button class="chip" data-dz="slow">${U('slow')}</button></div><p id="vmsg" class="small mute" role="status"></p>`}</div>
${d.r?`<div class="lis" role="status"><i></i><i></i><i></i><span>${U('lis')}</span></div>`:d.v=='pts'?`<div class="dpts" role="status"><div class="dots">${Array.from({length:10},(_,n)=>`<i class="${n<pt?'on':''}"></i>`).join('')}</div><b>${U('dpts',pt)}</b><p>${U('r'+(pt>8?3:pt>5?2:pt>2?1:0))}</p></div>`:`<p class="fb" role="status">${d.m?U(d.m):''}</p>`}</div>
<div class="foot">${d.r?`<button class="go" data-dz="stop">${U('micdone')}</button>`:d.v=='pts'?`<button class="go" data-dz="next">${U('next')}</button>`:`<button class="go" data-dz="mic">${U('mic')}</button>${d.m?`<button class="go2" data-dz="skip">${U('dskip')}</button>`:''}`}</div></div>`}
// Ende: Einsatz und passender Satz in der Lernsprache
const w=d.win,[i,who]=STK[d.stake],l=w==null?0:1-w,sp=w==null?0:who?w:l,q=d.p[sp];
return`<div class="run-w">${w==null?'':`<div class="konf" aria-hidden="true">${Array.from({length:26},(_,n)=>`<i style="--x:${(n*37)%100}%;--d:${(n%9)*.17}s;--r:${(n*71)%360}deg"></i>`).join('')}</div>`}<div class="stage end"><div class="phrase dpl p${w??0}"><h1>${w==null?T('dtie'):esc(tu(S.ui,'dwin',dn(w)))}</h1>${d.game=='talk'?`<p>${esc(dn(0))} ${dSum(0)} : ${dSum(1)} ${esc(dn(1))}</p>`:''}<p class="dtot"><span class="small mute">${T('dtot')}</span><br>${esc(dn(0))} <b>${d.w[0]}</b> : <b>${d.w[1]}</b> ${esc(dn(1))}</p></div>
${w==null?'':`<div class="note dtask">${d.stake<4?`<p>${esc(tu(S.ui,'dtask',dn(l)))}</p><h2>${T('st'+d.stake)}</h2>`:''}<p>${esc(tu(S.ui,'dsays',dn(sp)))}</p><strong lang="${LANGS[q.g].v}">${esc(LANGS[q.g].p[i].x)}</strong><p class="mute">${esc(MU(i,q.u))}</p><div class="plays"><button class="play" data-dz="fin">${PLAY}${T('listen')}</button></div><p id="vmsg" class="small mute" role="status"></p></div>`}</div>
<div class="foot"><button class="go" data-dz="start">${T('dagain')}</button><button class="go2" data-dz="quit">${T('fin')}</button></div></div>`}
function duelTap(b){const z=b.dataset.dz,d=duel;if(z=='open'){hush();duel={...dLoad(),v:'set',game:'tug'};draw();return scrollTo(0,0)}if(!d)return;
  if(z=='quit'){dStop();if(d.v=='set'||d.v=='end'){duel=null;view='heute'}else d.v='set';draw();return scrollTo(0,0)}
  if(z[1]=='-'){if(z[0]=='g')d.game=z.slice(2);else d.stake=+z.slice(2);dSave();return redraw()}
  const k=d.n%2,i=d.q?.[k]?.[d.n>>1];
  switch(z){case'start':dStop();dStart();return scrollTo(0,0);case'turn':d.v='say';d.m='';return draw();case'hear':return say(i,false,d.p[k].g);case'slow':return say(i,true,d.p[k].g);
    case'mic':return dListen();case'stop':return d.stop();case'skip':d.pt[k].push(0);
    case'next':hush();if(++d.n>5){const a=dSum(0),c=dSum(1);return dEnd(a==c?null:a>c?0:1)}d.v='pass';d.m='';return draw();
    case'fin':{const[n,who]=STK[d.stake];return say(n,false,d.p[who?d.win:1-d.win].g)}}}
document.addEventListener('input',e=>{const k=e.target.dataset?.dn;if(k&&duel){duel.p[k].n=e.target.value;dSave()}});
document.addEventListener('change',e=>{const f=e.target.dataset?.ds;if(!f||!duel)return;const[k,a]=f.split(':'),p=duel.p[k],o={...p};p[a]=a=='l'?+e.target.value:e.target.value;if(p.u==p.g){if(a=='u')p.g=o.u;else p.u=o.g}dSave();draw();$(`[data-ds="${f}"]`)?.focus()});

/* ---- Dialoge ---- */
const open=h=>{dlg.innerHTML=`<div class="dl">${h}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
let mode='learn';
function langs(m){mode=m;open(`<div class="tabs" role="group">${['learn','menu'].map(k=>`<button data-mode="${k}" aria-pressed="${k==m}">${T(k)}</button>`).join('')}</div><input type="search" id="lq" placeholder="${T('search')}" aria-label="${T('search')}"><div class="langs"></div><button class="go2" data-close>${T('close')}</button>`);listLangs('')}
function listLangs(q){q=q.toLowerCase();const ui=mode=='menu';$('.langs').innerHTML=['de','pt',...Object.keys(LANGS).filter(k=>k!='de'&&k!='pt')].filter(k=>(ui||k!=S.ui)&&(lname(k)+LANGS[k].o+lname(k,'en')).toLowerCase().includes(q)).map(k=>{const n=LANGS[k].p.filter((_,i)=>S.cards[k+':'+i]).length;return`<button data-${ui?'ui':'lang'}="${k}" aria-pressed="${k==(ui?S.ui:S.lang)}"><div>${ui?lname(k,k):lname(k)}<br><span>${ui?lname(k):LANGS[k].o}</span></div><span>${!ui&&n?n+' / '+LANGS[k].p.length:''}</span></button>`}).join('')||`<p class="mute">${T('none')}</p>`}
const levelInfo=()=>open(`<h2>${T('lvq')}</h2><p class="mute small">${T('lvp')}</p><div class="lvl">${LEVELS.map((l,k)=>[l.n,LK(k),lname(S.lang)+': '+ixs(k).length]).map(x=>`<div><b>${x[0]}</b><p>${x[1]}<br><span class="mute small">${x[2]}</span></p></div>`).join('')}</div><p class="small mute">${T('lvn')}</p><button class="go" id="test">${T('test')}</button><button class="go2" data-close>${T('close')}</button>`);
const addNote=x=>{x=x.trim();if(!x)return;S.notes.unshift({id:Date.now().toString(36),x:x.slice(0,300)});S.notes.length=Math.min(S.notes.length,60);save()};

/* ---- Bedienung ---- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(ear&&b.id!='micstop')earCancel();const d=b.dataset,s=run?.st[run.n];if(d.dz)return duelTap(b);if(d.dt)return e.detail?0:tugTap(b);
  if(d.say!==undefined)return say(idn(d.say));if(d.slow!==undefined)return say(idn(d.slow),true);
  if(d.tide!==undefined){tide=+d.tide;$('#rx').dataset.e=tide;
    document.querySelectorAll('[data-tide]').forEach(x=>x.setAttribute('aria-pressed',x==b));$('#tdesc').textContent=TD(tide)[2];if(!quiet()){$('#go').dataset.lv=tide;$('#go').textContent=T('start')+', '+TD(tide)[3]}return}
  if(d.topic!==undefined){S.topic=+d.topic;save();return redraw()}
  if(d.level!==undefined){S.topic=tops(+d.level)[0];save();return redraw()}
  if(d.skill){S.mode=d.skill;save();return redraw()}
  if(d.mode)return langs(d.mode);
  if(d.ui){setUi(d.ui);save();dlg.close();return draw()}
  if(d.lang){setLang(d.lang);save();dlg.close();return draw()}
  if(d.close!==undefined)return dlg.close();
  if(d.del){S.notes=S.notes.filter(n=>n.id!=d.del);save();return draw()}
  if(d.pick!==undefined){const i=+d.pick;if(run.exam){s.c=i;return redraw()}if(run.test)return answer(i==s.i);if(i==s.i){grade(i,!s.no.length);s.ok=true;s.msg=T(s.no.length?'got':'exact');say(i)}else{s.no.push(i);s.msg=T(s.k=='talk'?'nofit':'other');if(s.k=='ear')say(s.i)}return redraw()}
  if(d.w!==undefined){s.a.push(+d.w);s.msg='';if(run.exam)return redraw();if(s.a.length==s.w.length){if(s.a.map(w=>s.w[w]).join(' ')==s.w.join(' ')){s.ok=true;s.msg=T(s.miss?'got':'exact');grade(s.i,!s.miss);say(s.i)}else{s.miss=true;s.msg=T('almost')}}return redraw()}
  if(d.back!==undefined){s.a.splice(+d.back,1);s.msg='';return redraw()}
  if(d.echo!==undefined){grade(s.i,d.echo=='1');return next()}
  if(d.pair){const o=s.sel;if(!o||o[0]==d.pair[0])s.sel=d.pair;else{if(o.slice(1)==d.pair.slice(1)){s.ok.push(+o.slice(1));s.msg=''}else s.msg=T('nopair');s.sel=null}if(d.pair[0]=='a')say(+d.pair.slice(1));return redraw()}
  switch(b.id){
    case'langBtn':return langs('learn');case'uiBtn':return langs('menu');
    case'look':{const o=['gold','titan','hell'];S.skin=o[(o.indexOf(S.skin)+1)%3];save();return look()}
    case'go':return start(+d.lv);case'luck':S.topic=shuffle(tops(lvl()))[0];save();return start(quiet()?0:tide);
    case'nx':if(s.k=='hear'&&!card(s.i))grade(s.i,true);return next();
    case'open':s.open=true;say(s.i);return redraw();
    case'check':return writeCheck();case'mic':return listen();case'cplink':{const u=location.href.split('#')[0];navigator.clipboard.writeText(u).then(()=>{b.textContent=T('copied')},()=>open(`<h2>${T('cplink')}</h2><textarea rows="3" readonly>${u}</textarea><button class="go2" data-close>${T('close')}</button>`));return}case'micstop':return earStop();case'mine':{hush();const a=window.LinguaAufnahme;if(a)a.spiel();return}
    case'help':s.miss=true;s.ok=true;if(s.k=='build')s.a=s.w.map((_,i)=>i);s.msg=T(s.k=='write'?'right':'sounds');grade(s.i,false);say(s.i);return redraw();
    case'dunno':return answer(false);case'test':dlg.close();return test();case'lvinfo':return levelInfo();case'exam':if(run)run=null;return exam();case'exnx':if(s.k=='write'){s.v=$('#wv').value;if(!s.v.trim())return $('#wv').focus()}return examNext();case'exskip':s.skip=true;return examNext();case'exup':run=null;S.topic=tops(lvl()+1)[0];save();return draw();
    case'quit':if(run.exam){S.ex=run;save();run=null;hush();return draw()}if(run.test){run=null;hush();return draw()}run.got=run.got.filter(i=>card(i));hush();if(Object.keys(run.done).length)return finish();run=null;return draw();
    case'done':run=null;view='heute';return draw();case'more1':return start(quiet()?0:tide);
    case'park':return open(`<form id="pf" class="dl"><h2>${T('thought')}</h2><p class="mute">${T('keep')}</p><input type="text" id="pn" maxlength="300" aria-label="${T('thought')}"><button class="go">${T('parkb')}</button></form><button class="go2" data-close>${T('back')}</button>`);
    case'copy':navigator.clipboard.writeText(JSON.stringify(S)).then(()=>{b.textContent=T('copied')},()=>open(`<h2>${T('copy')}</h2><p>${T('mark')}</p><textarea rows="6" readonly>${esc(JSON.stringify(S))}</textarea><button class="go2" data-close>${T('close')}</button>`));return;
    case'imp':return open(`<form id="if" class="dl"><h2>${T('paste')}</h2><textarea id="it" rows="6" aria-label="${T('paste')}"></textarea><p id="ie" role="status"></p><button class="go">${T('apply')}</button></form><button class="go2" data-close>${T('back')}</button>`);
    case'rst':return open(`<h2>${T('delq')}</h2><p>${T('delp')}</p><button class="go2" id="rstok">${T('delok')}</button><button class="go" data-close>${T('keepb')}</button>`);
    case'rstok':{const{lang,ui}=S;S=blank();S.lang=lang;S.ui=ui;S.rst=Date.now();try{localStorage.removeItem('lingua-duell')}catch{}save();look();dlg.close();return draw()}}
});
document.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id=='nf'){addNote($('#note').value);draft='';draw();$('#note').focus()}
  if(e.target.id=='wf'&&run.exam)return $('#exnx').click();if(e.target.id=='wf'&&!run.st[run.n].ok)writeCheck();
  if(e.target.id=='pf'){if($('#pn').value.trim())run.parked=true;addNote($('#pn').value);dlg.close()}
  if(e.target.id=='if'){try{const o=JSON.parse($('#it').value);if(!o||!o.cards)throw 0;S=fix(o);save();look();dlg.close();draw()}catch{$('#ie').textContent=T('bad')}}});
document.addEventListener('input',e=>{if(e.target.id=='lq')listLangs(e.target.value);if(e.target.id=='note')draft=e.target.value;if(e.target.id=='wv')run.st[run.n].v=e.target.value});
document.addEventListener('change',e=>{if(e.target.id=='camf'){const f=e.target.files[0];if(f&&!ear)listen(f);return}if(e.target.id=='uisel'){setUi(e.target.value);save();draw();return $('#uisel').focus()}const k=e.target.dataset.set;if(!k)return;S.set[k]=e.target.type=='checkbox'?e.target.checked:+e.target.value;save();look()});
dlg.addEventListener('click',e=>{if(e.target==dlg)dlg.close()});
const route=()=>{const h=location.hash.slice(1).replace('strand','lager');view=['lager','einstellungen'].includes(h)?h:'heute';if(!run)draw();scrollTo(0,0)};
addEventListener('hashchange',route);
const hot=window.claude?.hot;hot?.snapshot?.(()=>({run,tide,draft}));
const boot=d=>{if(d?.run?.st){run=d.run}if(d){tide=d.tide??1;draft=d.draft||''}look();route()};
boot(hot?.data);if(hot?.ready&&!hot.data)hot.ready(d=>{if(d)boot(d)});
}
