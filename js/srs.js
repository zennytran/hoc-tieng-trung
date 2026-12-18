// Ôn lặp lại ngắt quãng kiểu SM-2. Thời gian tính bằng ms, khoảng cách tính bằng ngày.
export const DAY=864e5,MIN=6e4;
export const newCard=()=>({due:0,iv:0,ease:2.5,reps:0,lapses:0});
export function grade(c,g,now){ // g: 1 quên, 2 khó, 3 được, 4 dễ
  const n={...c,reps:c.reps+1,last:now};
  if(c.iv<1){ // đang học
    if(g===1){n.iv=0;n.due=now+MIN}
    else if(g===2){n.iv=0;n.due=now+10*MIN}
    else{n.iv=g===3?1:3;n.due=now+n.iv*DAY}
    return n}
  if(g===1){n.lapses++;n.ease=Math.max(1.3,c.ease-.2);n.iv=0;n.due=now+MIN;return n}
  const over=Math.max(0,(now-c.due)/DAY);
  if(g===2){n.ease=Math.max(1.3,c.ease-.15);n.iv=Math.max(c.iv+1,c.iv*1.2)}
  if(g===3)n.iv=Math.max(c.iv+1,(c.iv+over/2)*c.ease);
  if(g===4){n.ease=c.ease+.15;n.iv=Math.max(c.iv+2,(c.iv+over)*c.ease*1.3)}
  n.iv=Math.min(365,Math.round(n.iv));n.due=now+n.iv*DAY;return n}
export function label(c,g,now){const d=grade(c,g,now).due-now;if(d<DAY)return Math.round(d/MIN)+' phút';const k=Math.round(d/DAY);return k<30?k+' ngày':k<360?Math.round(k/30)+' tháng':'1 năm'}
export const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
// Chuỗi ngày: được nghỉ 1 ngày, và cứ học đủ 7 ngày lại có thêm một lượt nghỉ.
export function streak(days,now){const has=k=>days.has?days.has(k):!!days[k];const d=new Date(now);d.setHours(12,0,0,0);
  if(!has(dayKey(+d)))d.setDate(d.getDate()-1);
  let n=0,rest=1,run=0;
  for(let i=0;i<4000;i++){if(has(dayKey(+d))){n++;run++;if(run===7){rest=1;run=0}}
    else{const p=new Date(d);p.setDate(p.getDate()-1);if(!rest||!has(dayKey(+p)))break;rest=0;run=0}
    d.setDate(d.getDate()-1)}
  return n}
