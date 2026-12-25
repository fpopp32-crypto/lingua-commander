// Verbindung zum Handy: Spracherkennung, Zurück-Taste, Ton aus beim Verlassen
{let cur=null;const M=window.LinguaMic;
if(M){window.SpeechRecognition=window.webkitSpeechRecognition=class{
  start(){cur=this;M.start(this.lang||'en-US')}
  stop(){if(cur===this)M.stop()}
  abort(){if(cur===this){cur=null;M.abort()}}};
window.LinguaEar=(kind,text,last)=>{const r=cur;if(!r)return;if(kind=='ready')return;
  if(kind=='error'){cur=null;r.onerror?.({error:text});r.onend?.();return}
  if(text)r.onresult?.({results:[Object.assign([{transcript:text}],{isFinal:last})]});
  if(last){cur=null;r.onend?.()}}}
window.LinguaPause=()=>window.dispatchEvent(new Event('lingua-pause'));
window.LinguaBack=()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}
  const q=document.querySelector('#quit,#done,[data-dz=quit]');if(q){q.click();return true}
  if(location.hash.length>1&&location.hash!='#heute'){location.hash='heute';return true}return false}}
