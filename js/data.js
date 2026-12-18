import {sylls,fromNum,searchKey,plain} from './pinyin.js';import {makeSegmenter} from './segment.js';
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error('Không tải được '+u);return r.json()});
export const D={};
export async function load(){const [l,w,c,a,s]=await Promise.all(['lessons','words','chars','audio','strokes-1'].map(n=>get(`data/${n}.json`)));
  D.days=l.days;D.lex=l.lex;D.words=w;D.hsk=new Map(w.map(x=>[x[0],x]));D.chars=c.c;D.rad=c.r;D.audio=a;D.strokes=s}
let dp;export const dict=()=>dp||(dp=get('data/dict.json').then(a=>{const m=new Map();for(const x of a){const p=x[2].split(' ').map(fromNum).join(' ');const e={h:x[0],t:x[1],p,vi:x[3]};m.has(x[0])?m.get(x[0]).push(e):m.set(x[0],[e])}return D.dict=m}).catch(e=>{dp=null;throw e}));
let sp;export async function stroke(c){if(D.strokes[c])return D.strokes[c];sp||(sp=get('data/strokes-2.json').catch(e=>{sp=null;throw e}));return (await sp)[c]}
// thông tin một từ: ưu tiên bài học, rồi HSK, rồi thẻ tự tạo, rồi từ điển
export function info(h,card){const L=D.lex[h];if(L)return {h,p:L.p,vi:L.vi,hv:L.hv,day:L.d,lv:D.hsk.get(h)?.[4]};
  const w=D.hsk.get(h);if(w)return {h,p:w[1],vi:card?.vi||w[2],hv:w[3],lv:w[4]};
  const e=D.dict?.get(h)?.[0];if(e||card?.p)return {h,p:card?.p||e.p,vi:card?.vi||e.vi,hv:hv(h),t:e?.t};
  if([...h].length===1&&D.chars[h]){const c=D.chars[h];return {h,p:c[0],vi:c[1],hv:c[2]}}
  return null}
export const hv=h=>{const r=[...h].map(c=>D.chars[c]?.[2]||'');return r.every(Boolean)?r.join(' '):''};
// đổi phồn thể sang giản thể, chỉ với chữ không tồn tại ở dạng giản thể
export function simp(t){if(!D.t2s){D.t2s=new Map();for(const a of D.dict.values())for(const e of a)if(e.t&&[...e.t].length===1&&!D.dict.has(e.t)&&!D.t2s.has(e.t))D.t2s.set(e.t,e.h)}return [...t].map(c=>D.t2s.get(c)||c).join('')}
export const segment=t=>(D.seg||(D.seg=makeSegmenter(h=>!!D.lex[h]||D.hsk.has(h)||D.dict?.has(h),h=>D.lex[h]?(D.hsk.get(h)?.[4]||1):D.hsk.get(h)?.[4])))(t);
export function toWords(tokens){return tokens.map(h=>{const i=/[㐀-鿿]/.test(h)?info(h):null;return i?{h,p:sylls(i.p)}:{h}})}
const fold=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
export async function search(q){await dict();q=q.trim();if(!q)return [];const out=new Map(),add=(e,s)=>{const k=e.h+e.p;if(!out.has(k)||out.get(k)[1]>s)out.set(k,[e,s])};
  const all=function*(){for(const w of D.words)yield [{h:w[0],p:w[1],vi:w[2]},w[4]];for(const a of D.dict.values())for(const e of a)if(!D.hsk.has(e.h))yield [e,9]};
  if(/[㐀-鿿]/.test(q)){for(const [e,l] of all())if(e.h.includes(q)||e.t===q)add(e,(e.h===q||e.t===q?0:e.h.startsWith(q)?20:40)+l+e.h.length)}
  else{const k=searchKey(q),f=fold(q),lq=q.toLowerCase(),hasMark=f!==lq;
    for(const [e,l] of all()){const pk=searchKey(e.p);if(!hasMark||plain(q)!==lq){if(pk===k)add(e,l+(e.p.toLowerCase().replace(/\s/g,'')===lq.replace(/\s/g,'')?-5:0));else if(k.length>2&&pk.startsWith(k))add(e,30+l+pk.length-k.length)}
      const parts=e.vi.toLowerCase().split(/[;,]\s*/);for(let i=0;i<parts.length;i++){const v=hasMark?parts[i]:fold(parts[i]),n=hasMark?lq:f;if(v===n)add(e,2+i+l);else if(n.length>2&&new RegExp('(^|\\s|\\()'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|\\s|\\))').test(v))add(e,22+i+l+v.length/10)}}}
  return [...out.values()].sort((a,b)=>a[1]-b[1]).slice(0,60).map(x=>x[0])}
