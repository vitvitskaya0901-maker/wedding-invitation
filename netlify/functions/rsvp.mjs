// Secrets are configured only in Netlify environment variables.
export const config = {rateLimit:{windowLimit:12,windowSize:60,aggregateBy:['ip','domain']}};
const attendance = ['Буду с вами в этот важный день','Буду с вами в этот день +1','Меня не будет рядом физически, но душой я остаюсь с вами','Очень хочу прийти, постараюсь дать ответ чуть позже'];
const drinks = ['Шампанское','Вино','Виски','Водка','Безалкогольная свежесть'];
export default async function handler(request) {
  const origin=request.headers.get('origin');
  const allowed=new Set(['https://vitvitskaya0901-maker.github.io','https://daniil-i-milena.metricebony5.chatgpt.site',process.env.URL,...(process.env.RSVP_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean)]);
  const headers={'Cache-Control':'no-store','Vary':'Origin'};
  const reply=(status,data)=>Response.json(data,{status,headers});
  if(!origin || (!allowed.has(origin) && origin!==new URL(request.url).origin))return reply(403,{delivered:false});
  headers['Access-Control-Allow-Origin']=origin;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}});
  if(request.method!=='POST')return reply(405,{delivered:false});
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415,{delivered:false});
  const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;
  if(!token || !chat)return reply(503,{delivered:false});
  if(Number(request.headers.get('content-length'))>8192)return reply(413,{delivered:false});
  let data;
  try {
    const reader=request.body?.getReader();
    if(!reader)return reply(400,{delivered:false});
    let length=0;const chunks=[];
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>8192){await reader.cancel();return reply(413,{delivered:false});}chunks.push(value);}
    data=JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
  }catch{return reply(400,{delivered:false});}
  const string=(v,max)=>typeof v==='string' && v.length<=max;
  if(!data || data.consent!==true || data.website!=='' || !string(data.name,160) || !data.name.trim() || !attendance.includes(data.attendance) ||
    !string(data.guest,160) || (data.attendance===attendance[1]?!data.guest.trim():Boolean(data.guest)) || !string(data.food,500) || !string(data.wishes,500) ||
    !Array.isArray(data.drinks) || data.drinks.length>5 || new Set(data.drinks).size!==data.drinks.length || !data.drinks.every(v=>drinks.includes(v)))return reply(400,{delivered:false});
  const lines=['Свадебная анкета','Имя: '+data.name.trim(),'Присутствие: '+data.attendance];
  for(const [label,value] of [['Со мной',data.guest],['Напитки',data.drinks.join(', ')],['Питание',data.food],['Пожелания',data.wishes]])if(value.trim())lines.push(label+': '+value.trim());
  lines.push('Согласие на передачу сведений: получено');
  try {
    const response=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text:lines.join('\n')})});
    if(response.ok && (await response.json()).ok)return reply(200,{delivered:true});
  }catch{}
  return reply(502,{delivered:false});
}
