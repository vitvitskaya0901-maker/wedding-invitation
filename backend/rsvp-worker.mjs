// Cloudflare Workers. Секреты задаются в runtime Variables and Secrets, не в GitHub.
const allowedOrigin='https://vitvitskaya0901-maker.github.io';
const attendance=['Буду с вами в этот важный день','Буду с вами в этот день +1','Меня не будет рядом физически, но душой я остаюсь с вами','Очень хочу прийти, постараюсь дать ответ чуть позже'];
const drinks=['Шампанское','Вино','Виски','Водка','Безалкогольная свежесть'];
const string=(v,max)=>typeof v==='string' && v.length<=max;
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin');
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  const reply=(status,data)=>Response.json(data,{status,headers});
  if(new URL(request.url).pathname!=='/rsvp')return reply(404,{delivered:false});
  if(origin!==allowedOrigin)return reply(403,{delivered:false});
  headers['Access-Control-Allow-Origin']=origin;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}});
  if(request.method!=='POST')return reply(405,{delivered:false});
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{delivered:false});
  if(!['DEV','PROD'].includes(env.RSVP_STAGE)||!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID||!env.RSVP_LIMITER)return reply(503,{delivered:false});
  if(Number(request.headers.get('Content-Length'))>8192)return reply(413,{delivered:false});
  try{
   const rate=await env.RSVP_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
   if(!rate.success)return reply(429,{delivered:false});
  }catch{return reply(503,{delivered:false});}
  let data;
  try{
   const reader=request.body?.getReader();
   if(!reader)return reply(400,{delivered:false});
   let length=0;const chunks=[];
   while(true){
    const {done,value}=await reader.read();if(done)break;
    length+=value.byteLength;
    if(length>8192){await reader.cancel();return reply(413,{delivered:false});}
    chunks.push(value);
   }
   const bytes=new Uint8Array(length);let offset=0;
   for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
   data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }catch{return reply(400,{delivered:false});}
  if(!data||data.consent!==true||data.website!==''||!string(data.name,160)||!data.name.trim()||!attendance.includes(data.attendance)||
   !string(data.guest,160)||(data.attendance===attendance[1]?!data.guest.trim():Boolean(data.guest))||
   !string(data.food,500)||!string(data.wishes,500)||!Array.isArray(data.drinks)||data.drinks.length>5||
   new Set(data.drinks).size!==data.drinks.length||!data.drinks.every(v=>drinks.includes(v))||
   (data.attendance===attendance[2]&&(data.drinks.length||data.food)))return reply(400,{delivered:false});
  const lines=[env.RSVP_STAGE==='DEV'?'ТЕСТ · Свадебная анкета':'Свадебная анкета','Имя: '+data.name.trim(),'Присутствие: '+data.attendance];
  for(const [label,value] of [['Со мной',data.guest],['Напитки',data.drinks.join(', ')],['Питание',data.food],['Пожелания',data.wishes]])if(value.trim())lines.push(label+': '+value.trim());
  lines.push('Согласие на передачу сведений: получено');
  try{
   const response=await fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/sendMessage',{
    method:'POST',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},
    body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:lines.join('\n')})
   });
   if(response.ok&&(await response.json()).ok)return reply(200,{delivered:true});
  }catch{}
  return reply(502,{delivered:false});
 }
};
