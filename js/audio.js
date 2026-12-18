import {D} from './data.js';import {toNum,sylls} from './pinyin.js';import {contour} from './pitch.js';import {S} from './store.js';
const packs={};let ctx;
const pack=n=>packs[n]||(packs[n]=fetch(`data/${n}.pack`).then(r=>{if(!r.ok)throw Error('pack');return r.arrayBuffer()}).catch(e=>{delete packs[n];throw e}));
const ORDER=['core','hsk2','hsk3','hsk4','hsk5','hsk6','syll'];
// khóa bản thu của một từ: từ ghép theo chữ, chữ đơn theo âm tiết (để không đọc nhầm chữ đa âm)
export function keyOf(h,p){const one=[...h].length===1&&p,ks=one?[toNum(p),h]:[h];for(const k of ks)for(const n of ORDER)if(D.audio[n][k]&&!(one&&k===h&&!toNum(p).endsWith('5')))return [n,k];return null}
export const hasRec=(h,p)=>!!keyOf(h,p);
async function bytes([n,k]){const [o,l]=D.audio[n][k];return (await pack(n)).slice(o,o+l)}
let el,url;export function stop(){if(el){el.pause();el.onended=null}speechSynthesis?.cancel?.()}
function playBlob(b,rate=1){stop();el=el||new Audio();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);el.src=url;el.preservesPitch=el.webkitPreservesPitch=true;el.playbackRate=rate;
  return new Promise((ok,no)=>{el.onended=ok;el.onerror=no;el.play().catch(no)})}
export async function playKey(k,rate){return playBlob(new Blob([await bytes(k)],{type:'audio/mpeg'}),rate)}
export const syllKey=s=>{for(const n of ['core','syll'])if(D.audio[n][s])return [n,s];return null};
export function voices(){const v=(window.speechSynthesis?.getVoices()||[]).filter(v=>/^(zh|cmn)/i.test(v.lang)&&/CN|Hans/i.test(v.lang));return v.sort((a,b)=>score(b)-score(a))}
const score=v=>(/premium|enhanced|natural/i.test(v.name)?4:0)+(/ting|li-?mu|yu-?shu|xiaoxiao|普通话|google/i.test(v.name)?2:0)-(/eddy|flo|grand|reed|rocko|sandy|shelley/i.test(v.name)?3:0);
export function speak(text,rate=1){stop();return new Promise((ok,no)=>{const v=voices();if(!window.speechSynthesis||!v.length)return no(Error('novoice'));
  const u=new SpeechSynthesisUtterance(text);u.voice=v.find(x=>x.voiceURI===S.set.voice)||v[0];u.lang='zh-CN';u.rate=rate;u.onend=ok;u.onerror=e=>/cancel|interrupt/.test(e.error)?ok():no(e);speechSynthesis.speak(u)})}
export async function say(h,p,slow){const k=p?keyOf(h,p):null;if(k)try{return await playKey(k,slow?.65:1)}catch(e){if(e?.name==='AbortError')return;/* mất mạng: dùng giọng máy */}return speak(h,slow?.55:S.set.rate)}
export async function refContour(k){return contour(...await pcm(await bytes(k)))}
async function pcm(buf){ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();const a=await new Promise((ok,no)=>{const r=ctx.decodeAudioData(buf,ok,no);r?.catch?.(no)});return [a.getChannelData(0),a.sampleRate]}
// thu âm: chỉ giữ trong bộ nhớ, không lưu, không gửi đi
let cur;export const recording=()=>!!cur;
export async function record(max=5000){stop();if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('nomic');
  const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}});
  const mr=new MediaRecorder(st),ch=[];cur=mr;mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
  return new Promise((ok,no)=>{const t=setTimeout(stopRec,max);mr.onstop=()=>{clearTimeout(t);st.getTracks().forEach(x=>x.stop());cur=null;ok(new Blob(ch,{type:mr.mimeType}))};mr.onerror=e=>{cur=null;st.getTracks().forEach(x=>x.stop());no(e)};mr.start()})}
export function stopRec(){if(cur&&cur.state!=='inactive')cur.stop()}
export const playRec=b=>playBlob(b);
export async function recContour(b){return contour(...await pcm(await b.arrayBuffer()))}
export const refKey=(h,p)=>keyOf(h,p);
// cao độ nền của hai người đọc mẫu (nửa cung so với 100 Hz), đo từ toàn bộ bản thu
export const refBase=([n,k])=>/^[a-zü]+\d$/.test(k)?16.2:17.1;
export const userBase=()=>{const m=[...S.meds].sort((a,b)=>a-b);return m.length>=6?m[m.length>>1]:null};
