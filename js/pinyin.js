// Thanh điệu và biến điệu. Âm tiết luôn lưu ở thanh gốc; biến điệu tính lúc hiển thị.
const T={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
export function tone(s){for(const c of s.normalize('NFC').toLowerCase())for(const b in T){const i=T[b].indexOf(c);if(i>=0)return i+1}return 5}
export function plain(s){return [...s.normalize('NFC').toLowerCase()].map(c=>{for(const b in T)if(T[b].includes(c))return b;return c}).join('')}
export function toNum(s){return plain(s).replace(/ü/g,'v')+tone(s)}
export function fromNum(s){const m=/^([a-zü:]+)([1-5])$/i.exec(s);if(!m)return s;const b=m[1].replace(/u:|v/g,'ü'),t=+m[2];return setTone(b,t)}
export function setTone(s,t){const b=plain(s);if(t===5)return b;let i=b.indexOf('a');if(i<0)i=b.indexOf('e');if(i<0)i=b.indexOf('ou');
  if(i<0)for(let k=b.length-1;k>=0;k--)if('iouü'.includes(b[k])){i=k;break}
  if(i<0)return s;const r=b.slice(0,i)+T[b[i]][t-1]+b.slice(i+1);return /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(s)?r[0].toUpperCase()+r.slice(1):r}
const NUM='零一二三四五六七八九十百千万';
const isH=c=>/[㐀-鿿]/.test(c);
// words: [{h:'不客气',p:['bù','kè','qi']}, {h:'！'}] -> cùng cấu trúc, thêm s (âm đã biến điệu) và n3 (vị trí thanh 3 đọc thành thanh 2)
export function sandhi(words){
  const f=[];words.forEach((w,wi)=>{const hs=[...w.h];if(!w.p){f.push(null);return}hs.forEach((c,i)=>f.push({c,s:w.p[i]||'',o:w.p[i]||'',wi,i}))});
  f.forEach((x,k)=>{if(!x)return;const nx=f[k+1],pv=f[k-1],nt=nx?tone(nx.o):0;
    if(x.c==='不'&&tone(x.o)===4&&nt===4)x.s=setTone(x.o,2);
    if(x.c==='一'&&tone(x.o)===1){
      const ord=pv&&(NUM.includes(pv.c)||pv.c==='期'||pv.c==='第');
      const keep=!nx||ord||(NUM.includes(nx.c)&&!'百千万'.includes(nx.c))||'月号日'.includes(nx.c);
      if(!keep)x.s=setTone(x.o,nt===4||nx.c==='个'?2:4)}
    if(tone(x.o)===3&&nt===3)x.n3=true});
  const out=words.map(w=>({...w,s:w.p?[...w.p]:undefined,n3:[]}));
  for(const x of f)if(x){out[x.wi].s[x.i]=x.s;if(x.n3)out[x.wi].n3.push(x.i)}
  return out}
export const sylls=p=>p?p.split(' '):[];
export function searchKey(p){return plain(p).replace(/ü/g,'v').replace(/[\s1-5]/g,'')}
export {isH};
