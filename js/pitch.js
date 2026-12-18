// Đường cao độ (YIN rút gọn) và so sánh với bản mẫu. Chạy hoàn toàn trên máy.
export function downsample(x,sr,to=12000){const r=sr/to,n=Math.floor(x.length/r),o=new Float32Array(n);
  for(let i=0;i<n;i++){const a=Math.floor(i*r),b=Math.min(x.length,Math.floor((i+1)*r));let s=0;for(let k=a;k<b;k++)s+=x[k];o[i]=s/Math.max(1,b-a)}return o}
export function contour(x0,sr0){
  const sr=12000,x=downsample(x0,sr0,sr),W=240,hop=120,tmin=Math.floor(sr/500),tmax=Math.floor(sr/70);
  const fr=[];let peak=0;
  for(let i=0;i+W+tmax<x.length;i+=hop){let e=0;for(let k=0;k<W;k++)e+=x[i+k]**2;e=Math.sqrt(e/W);peak=Math.max(peak,e);fr.push({i,e,f:0})}
  const d=new Float32Array(tmax+1);
  for(const r of fr){if(r.e<peak*.08||r.e<.002)continue;let sum=0,tau=-1;d[0]=1;
    for(let t=1;t<=tmax;t++){let s=0;for(let k=0;k<W;k++){const v=x[r.i+k]-x[r.i+k+t];s+=v*v}sum+=s;d[t]=sum?s*t/sum:1}
    for(let t=tmin;t<tmax;t++)if(d[t]<.25){while(t+1<tmax&&d[t+1]<d[t])t++;tau=t;break}
    if(tau<0)continue;const a=d[tau-1],b=d[tau],c=d[tau+1],q=a+c-2*b;r.f=sr/(tau+(q?(a-c)/(2*q):0))}
  // bỏ nhảy quãng tám và khung lẻ
  const v=fr.map(r=>r.f?12*Math.log2(r.f/100):NaN),ok=v.filter(y=>!isNaN(y)).sort((a,b)=>a-b);
  if(ok.length<6)return null;const med=ok[ok.length>>1];
  for(let i=0;i<v.length;i++){if(isNaN(v[i]))continue;if(v[i]-med>9.5)v[i]-=12;else if(med-v[i]>12.5)v[i]+=12;}
  // đoạn có thanh dài nhất, cho phép hở < 250ms (phụ âm giữa các âm tiết)
  let segs=[],s=-1,last=-1;for(let i=0;i<v.length;i++)if(!isNaN(v[i])){if(s<0)s=i;else if(i-last>25){segs.push([s,last]);s=i}last=i}segs.push([s,last]);
  segs.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));let [a,b]=segs[0];if(b-a<6)return null;
  const y=[];for(let i=a;i<=b;i++)y.push(v[i]);
  for(let i=1;i<y.length;i++)if(isNaN(y[i])){let j=i;while(isNaN(y[j]))j++;for(let k=i;k<j;k++)y[k]=y[i-1]+(y[j]-y[i-1])*(k-i+1)/(j-i+1);i=j}
  const m=y.map((_,i)=>[y[Math.max(0,i-1)],y[i],y[Math.min(y.length-1,i+1)]].sort((p,q)=>p-q)[1]);
  return {y:m,med,dur:(b-a)*hop/sr}}
export function resample(y,n=40){return Array.from({length:n},(_,i)=>{const p=i*(y.length-1)/(n-1),k=Math.floor(p),f=p-k;return y[k]*(1-f)+(y[Math.min(k+1,y.length-1)])*f})}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
// base: cao độ trung bình quen thuộc của từng giọng (nửa cung), giúp phân biệt thanh 1 (cao) với thanh 3 (thấp)
export function compare(u,r,baseU=null,baseR=null){
  const a=resample(u.y).slice(2,38),b=resample(r.y).slice(2,38),ma=mean(a),mb=mean(b);
  const A=a.map(x=>x-ma),B=b.map(x=>x-mb),sa=Math.sqrt(mean(A.map(x=>x*x))),sb=Math.sqrt(mean(B.map(x=>x*x)));
  // co giãn biên độ trong giới hạn vì mỗi người có quãng giọng khác nhau
  const k=sa>.8&&sb>.8?Math.min(1.6,Math.max(.65,sb/sa)):1;
  let e=Math.sqrt(mean(A.map((x,i)=>(x*k-B[i])**2)));
  if(baseU!=null&&baseR!=null){const lv=Math.abs((ma-baseU)-(mb-baseR));e+=Math.max(0,lv-2)*.45}
  const sl=z=>mean(z.slice(-9))-mean(z.slice(0,9));
  // hướng đi của giọng quan trọng hơn độ khớp từng điểm
  e+=Math.max(0,Math.abs(sl(A)-sl(B))-1.5)*.2;
  // mẫu dốc mà giọng gần như bằng (hoặc ngược lại) là sai thanh, không phải sai số
  const su=sl(A),sr=sl(B);if((sr<-3&&su>sr*.35)||(sr>2.5&&su<sr*.35)||(Math.abs(sr)<1.5&&Math.abs(su)>3))e+=.7;
  const score=Math.round(100*Math.max(0,Math.min(1,1-(e-.6)/5.5)));
  return {score,user:A,ref:B,su,sr}}
export function advice(c){const {score,su,sr}=c;if(score>=80)return 'Rất sát giọng mẫu.';
  if(sr<-3&&su>sr*.4)return 'Mẫu đi xuống mạnh. Bắt đầu cao hơn rồi thả giọng rơi dứt khoát.';
  if(sr>2.5&&su<sr*.4)return 'Mẫu đi lên. Bắt đầu ở giữa giọng rồi kéo lên như khi hỏi lại “Hả?”.';
  if(Math.abs(sr)<1.5&&Math.abs(su)>2.5)return 'Mẫu gần như bằng. Giữ giọng đều, đừng lên hay xuống.';
  if(score<60)return 'Đường giọng của bạn khác mẫu. Nghe chậm lại một lần, để ý chỗ lên, chỗ xuống rồi đọc lại.';
  return 'Gần đúng rồi. Nghe lại mẫu và bắt chước chỗ lên, chỗ xuống của giọng mẫu.'}
