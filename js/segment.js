// Tách từ: quy hoạch động, ưu tiên ít từ nhất, rồi ưu tiên từ HSK cấp thấp.
export function makeSegmenter(has,common,max=8){
  return text=>{const c=[...text],n=c.length,best=Array(n+1).fill(null);best[n]=[0,n];
    for(let i=n-1;i>=0;i--){
      if(!/[㐀-鿿]/.test(c[i])){let j=i+1;best[i]=[best[j][0],j];continue}
      for(let L=Math.min(max,n-i);L>=1;L--){const w=c.slice(i,i+L).join('');if(L>1&&!has(w))continue;
        const lv=common(w)|0; // cấp HSK, 0 nếu ngoài danh sách
        const cost=1+(lv?(L>1?-.2+.02*lv:-.06+.01*lv):L===1?.35:L===2?.95:.75)+best[i+L][0];
        if(!best[i]||cost<best[i][0]-1e-9)best[i]=[cost,i+L]}}
    const out=[];let i=0;while(i<n){const j=best[i][1],w=c.slice(i,j).join('');const z=/[㐀-鿿]/.test(w);
      if(!z&&out.length&&!out[out.length-1].z)out[out.length-1].h+=w;else out.push({h:w,z});i=j}
    return out}}
