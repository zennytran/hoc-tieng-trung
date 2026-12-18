import {D,info} from './data.js';import {tone,fromNum,setTone} from './pinyin.js';import {shuffle} from './ui.js';import {hasRec,voices} from './audio.js';
const TIME=new Set(['今天','明天','昨天','现在','每天','星期天','晚上','中午','下午','早上','上午']);
const isZ=t=>/[㐀-鿿]/.test(t);
const pick=(a,n)=>shuffle(a).slice(0,n);
export const upto=n=>D.days.filter(d=>d.n<=n).flatMap(d=>d.words);
// đáp án nhiễu: khác nghĩa, và khác âm khi hỏi bằng tai
function others(h,pool,by){const me=info(h),k=x=>by==='p'?x.p.toLowerCase():x.vi,seen=new Set([k(me)]),o=[];
  for(const x of shuffle(pool)){const i=info(x);if(x===h||i.p.toLowerCase()===me.p.toLowerCase()||i.vi===me.vi||seen.has(k(i)))continue;seen.add(k(i));o.push(i);if(o.length===3)break}return o}
const can=h=>hasRec(h,info(h).p)||voices().length>0;
export const qHear=(h,pool)=>{const i=info(h);return {k:'hear',h,p:i.p,q:'Nghe rồi chọn nghĩa',opts:shuffle([i,...others(h,pool,'vi')]).map(x=>({t:x.vi,ok:x.h===h})),ans:`${h} (${i.p}): ${i.vi}`}};
export const qHan=(h,pool)=>{const i=info(h);return {k:'pick',q:`Chữ nào nghĩa là “${i.vi}”?`,h,p:i.p,opts:shuffle([i,...others(h,pool,'h')]).map(x=>({t:x.h,zh:1,ok:x.h===h})),ans:`${h} (${i.p}): ${i.vi}`}};
export const qPy=(h,pool)=>{const i=info(h);return {k:'pick',q:'Chữ này đọc thế nào?',show:h,h,p:i.p,opts:shuffle([i,...others(h,pool,'p')]).map(x=>({t:x.p,py:1,ok:x.h===h})),ans:`${h} (${i.p}): ${i.vi}`}};
export const qTone=s=>{const b=s.slice(0,-1);return {k:'tone',s,q:'Nghe và chọn thanh đúng',opts:[1,2,3,4].map(t=>({t:fromNum(b+t),py:1,tone:t,ok:t===+s.slice(-1)})),ans:`Đáp án: ${fromNum(s)}, thanh ${s.slice(-1)}`}};
export const qOrder=s=>({k:'order',q:s.vi,t:s.t.filter(isZ),tiles:shuffle(s.t.filter(isZ).map((x,i)=>({x,i}))),full:s.t,ans:s.t.join('')});
export function orderOk(t,got){const a=t.join(''),b=got.join('');if(a===b)return true;const sw=[t[1],t[0],...t.slice(2)];return t.length>2&&(TIME.has(t[0])||TIME.has(t[1]))&&sw.join('')===b}
export function forDay(day){const pool=upto(Math.max(day.n,7));
  if(day.drill){const ss=shuffle(day.drill.flatMap(d=>d.s)).slice(0,6).map(qTone);return [...ss,...day.words.map(h=>can(h)?qHear(h,pool):qHan(h,pool)),...(day.n>1?[qPy(pick(upto(day.n),1)[0],pool)]:[])]}
  const w=shuffle(day.words),mk=[qHear,qHan,qPy],q=w.slice(0,6).map((h,i)=>{const f=mk[i%3];return f===qHear&&!can(h)?qHan(h,pool):f(h,pool)});
  return [...q,...pick(day.sents.filter(s=>s.t.filter(isZ).length>2),2).map(qOrder)]}
export function forStage(k){const ds=D.days.slice(k*5,k*5+5),pool=upto(Math.max(7,k*5+5)),w=pick(ds.flatMap(d=>d.words),k?10:5);
  if(!k)return shuffle([...pick(ds.flatMap(d=>d.drill.flatMap(x=>x.s)),10).map(qTone),...w.map((h,i)=>i%2||!can(h)?qHan(h,pool):qHear(h,pool))]);
  return [...w.map((h,i)=>{const f=[qHear,qHan,qPy][i%3];return f===qHear&&!can(h)?qHan(h,pool):f(h,pool)}),...pick(ds.flatMap(d=>d.sents).filter(s=>s.t.filter(isZ).length>2),5).map(qOrder)]}
