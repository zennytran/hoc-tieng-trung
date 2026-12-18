import {newCard,dayKey} from './srs.js';
const K='hoctrung.v1';
const base={set:{py:true,tone:true,rate:.8,voice:'',newPer:10},done:{},tests:{},cards:{},decks:[],days:{},xp:0,resume:null,wrote:{},meds:[],ai:{key:'',model:'claude-haiku-5-5',limit:20,used:{},cache:{}}};
let s;try{s=JSON.parse(localStorage.getItem(K))}catch{}
export const S=merge(structuredClone(base),s||{});
function merge(a,b){for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?{...a[k],...b[k]}:b[k];return a}
export function save(){try{localStorage.setItem(K,JSON.stringify(S));return true}catch(e){dispatchEvent(new CustomEvent('full'));return false}}
export function xp(n){S.xp+=n;const k=dayKey(Date.now());S.days[k]=(S.days[k]||0)+n;save()}
export function addCard(h,src,extra){if(S.cards[h])return false;S.cards[h]={...newCard(),src,...extra};return true}
export const due=(t=Date.now())=>Object.entries(S.cards).filter(([,c])=>c.due<=t).sort((a,b)=>(a[1].reps===0)-(b[1].reps===0)||a[1].due-b[1].due).map(x=>x[0]);
export function exportData(){const {ai,...r}=S;return JSON.stringify({app:'hoc-tieng-trung',v:1,at:new Date().toISOString(),data:r})}
export function importData(t){const j=JSON.parse(t);if(j.app!=='hoc-tieng-trung'||!j.data||typeof j.data.cards!=='object')throw Error('sai định dạng');
  const ai=S.ai,n=merge(structuredClone(base),j.data);n.ai=ai;Object.assign(S,n);return save()}
export function wipe(){localStorage.removeItem(K)}
