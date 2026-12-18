// Trợ giảng AI (tùy chọn). Người học dùng khóa API của mình; câu trả lời được lưu đệm, có giới hạn lượt mỗi ngày.
import {S,save} from './store.js';import {dayKey} from './srs.js';
const SYS='Bạn là giáo viên tiếng Trung cho người Việt mới bắt đầu. Dùng tiếng Việt giản dị, chữ Giản thể, pinyin có dấu thanh. Không dùng thuật ngữ ngữ pháp khó mà không giải thích. Không dùng markdown.';
export const explainPrompt=s=>`Giải thích câu này cho người mới học, tối đa 130 từ: 「${s}」\n1) Nghĩa cả câu. 2) Từng phần trong câu làm nhiệm vụ gì, so với trật tự tiếng Việt. 3) Một câu tương tự để tự luyện, kèm pinyin và nghĩa.`;
export const dialogPrompt=(topic,words,n)=>`Viết hội thoại tiếng Trung 6 câu giữa A và B về: ${topic}. Trình độ: người đã học ${n} ngày. Chỉ dùng các từ sau, được thêm tối đa 4 từ mới thật cần: ${words}. Câu ngắn, tự nhiên như người bản xứ nói. Kèm nghĩa tiếng Việt từng câu.`;
export const used=()=>S.ai.used[dayKey(Date.now())]||0;
export const ready=()=>!!S.ai.key;
const SCHEMA={type:'object',additionalProperties:false,required:['lines'],properties:{lines:{type:'array',items:{type:'object',additionalProperties:false,required:['who','zh','vi'],properties:{who:{type:'string'},zh:{type:'string'},vi:{type:'string'}}}}}};
export async function ask(prompt,json){const id=(json?'j:':'t:')+S.ai.model+':'+prompt;if(S.ai.cache[id])return {v:S.ai.cache[id],cached:true};
  if(used()>=S.ai.limit)throw Error(`Hôm nay đã dùng hết ${S.ai.limit} lượt. Các câu đã hỏi vẫn xem lại được. Có thể đổi giới hạn trong mục Tôi.`);
  if(!navigator.onLine)throw Error('Đang mất mạng. Các câu đã hỏi trước đây vẫn xem lại được.');
  const {default:Anthropic}=await import('../vendor/anthropic.js');
  const c=new Anthropic({apiKey:S.ai.key,dangerouslyAllowBrowser:true,maxRetries:1,timeout:60000});
  let r;try{r=await c.messages.create({model:S.ai.model,max_tokens:6000,system:SYS,output_config:{effort:'low',...(json?{format:{type:'json_schema',schema:SCHEMA}}:{})},messages:[{role:'user',content:prompt}]})}
  catch(e){if(e instanceof Anthropic.AuthenticationError)throw Error('Khóa API không đúng hoặc đã bị thu hồi. Kiểm tra lại trong mục Tôi.');
    if(e instanceof Anthropic.RateLimitError)throw Error('Máy chủ đang giới hạn lượt gọi. Đợi một phút rồi thử lại.');
    if(e instanceof Anthropic.APIConnectionError)throw Error('Không kết nối được máy chủ AI. Kiểm tra mạng rồi thử lại.');
    if(e instanceof Anthropic.APIError)throw Error(/credit/i.test(e.message)?'Tài khoản API đã hết tiền. Nạp thêm trong trang quản lý của Anthropic.':'Máy chủ AI báo lỗi '+(e.status||'')+'. Thử lại sau.');throw e}
  const k=dayKey(Date.now());S.ai.used={[k]:used()+1};save();
  if(r.stop_reason==='refusal')throw Error('AI từ chối trả lời câu này. Thử một câu khác.');
  if(r.stop_reason==='max_tokens')throw Error('Câu trả lời bị cắt giữa chừng. Thử lại với nội dung ngắn hơn.');
  const t=r.content.filter(b=>b.type==='text').map(b=>b.text).join('').trim();const v=json?JSON.parse(t):t;
  const ks=Object.keys(S.ai.cache);if(ks.length>=150)delete S.ai.cache[ks[0]];S.ai.cache[id]=v;save();return {v}}
