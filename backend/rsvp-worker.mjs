// Cloudflare Workers. Секреты задаются в runtime Variables and Secrets, не в GitHub.
const allowedOrigin='https://vitvitskaya0901-maker.github.io';
const attendance=['Буду с вами в этот важный день','Буду с вами в этот день +1','Меня не будет рядом физически, но душой я остаюсь с вами','Очень хочу прийти, постараюсь дать ответ чуть позже'];
const drinks=['Шампанское','Вино','Виски','Водка','Безалкогольная свежесть'];
const string=(v,max)=>typeof v==='string' && v.length<=max;
const workerVersion='2.3.13';
const validId=/^[a-zA-Z0-9-]{8,64}$/;
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('Origin');
  const rid=url.searchParams.get('rid')||'';
  const requestId=validId.test(rid)?rid:crypto.randomUUID();
  const started=Date.now();
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  if(origin===allowedOrigin)headers['Access-Control-Allow-Origin']=origin;
  // Never log raw request/response bodies, bot token, guest names, IP or exception text.
  const log=(event,fields={})=>console.log(JSON.stringify({event,requestId,workerVersion,method:request.method,elapsedMs:Date.now()-started,...fields}));
  const reply=(status,code,data={delivered:false})=>{log('RSVP_RESPONSE',{status,code});return Response.json({...data,code,requestId,workerVersion},{status,headers})};
  if(url.pathname!=='/rsvp')return reply(404,'PATH_NOT_FOUND');
  const probe=request.method==='GET'&&url.searchParams.get('probe')==='1';
  log('RSVP_RECEIVED',{kind:probe?'probe':request.method==='OPTIONS'?'preflight':'submission'});
  if(probe&&(origin===allowedOrigin||!origin))return reply(200,'PROBE_OK',{reachable:true});
  if(origin!==allowedOrigin)return reply(403,'ORIGIN_DENIED');
  if(request.method==='OPTIONS'){log('RSVP_RESPONSE',{status:204,code:'CORS_OK'});return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type'}})}
  if(request.method!=='POST')return reply(405,'METHOD_NOT_ALLOWED');
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,'CONTENT_TYPE');
  if(!['DEV','PROD'].includes(env.RSVP_STAGE)||!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID||!env.RSVP_LIMITER)return reply(503,'CONFIG_UNAVAILABLE');
  if(Number(request.headers.get('Content-Length'))>8192)return reply(413,'BODY_TOO_LARGE');
  try{
   const rate=await env.RSVP_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
   if(!rate.success)return reply(429,'RATE_LIMITED');
  }catch{return reply(503,'RATE_LIMIT_UNAVAILABLE');}
  let data;
  try{
   const reader=request.body?.getReader();
   if(!reader)return reply(400,'BODY_MISSING');
   let length=0;const chunks=[];
   while(true){
    const {done,value}=await reader.read();if(done)break;
    length+=value.byteLength;
    if(length>8192){await reader.cancel();return reply(413,'BODY_TOO_LARGE');}
    chunks.push(value);
   }
   const bytes=new Uint8Array(length);let offset=0;
   for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
   data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }catch{return reply(400,'BODY_INVALID');}
  if(!data||typeof data!=='object'||Array.isArray(data))return reply(400,'BODY_INVALID');
  if(data.website!=='')return reply(400,'VALIDATION_HONEYPOT');
  if(!string(data.name,160)||!data.name.trim())return reply(400,'VALIDATION_NAME');
  if(!attendance.includes(data.attendance))return reply(400,'VALIDATION_ATTENDANCE');
  if(!string(data.guest,160)||(data.attendance===attendance[1]?!data.guest.trim():Boolean(data.guest)))return reply(400,'VALIDATION_GUEST');
  if(!string(data.food,500)||!string(data.wishes,500))return reply(400,'VALIDATION_TEXT');
  if(!Array.isArray(data.drinks)||data.drinks.length>5||new Set(data.drinks).size!==data.drinks.length||!data.drinks.every(v=>drinks.includes(v)))return reply(400,'VALIDATION_DRINKS');
  if(data.attendance===attendance[2]&&(data.drinks.length||data.food))return reply(400,'VALIDATION_DECLINED');
  log('RSVP_VALIDATED');
  const lines=['Свадебная анкета','Имя: '+data.name.trim(),'Присутствие: '+data.attendance];
  for(const [label,value] of [['Со мной',data.guest],['Напитки',data.drinks.join(', ')],['Питание',data.food],['Пожелания',data.wishes]])if(value.trim())lines.push(label+': '+value.trim());
  let controller=null,timer=null,timedOut=false;
  try{
   log('RSVP_TELEGRAM_START');
   controller=new AbortController();
   timer=setTimeout(()=>{timedOut=true;controller.abort()},10000);
   const response=await fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/sendMessage',{
    method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:lines.join('\n')})
   });
   let result;
   try{result=await response.json()}catch{log('RSVP_TELEGRAM_RESULT',{telegramStatus:response.status,code:timedOut?'TELEGRAM_TIMEOUT':'TELEGRAM_RESPONSE_INVALID'});return reply(502,timedOut?'TELEGRAM_TIMEOUT':'TELEGRAM_RESPONSE_INVALID')}
   const telegramFields={telegramStatus:response.status};
   if(Number.isSafeInteger(result?.error_code))telegramFields.telegramErrorCode=result.error_code;
   if(response.ok&&result?.ok===true){
    if(Number.isSafeInteger(result.result?.message_id))telegramFields.telegramMessageId=result.result.message_id;
    log('RSVP_TELEGRAM_RESULT',{...telegramFields,code:'DELIVERED'});
    return reply(200,'DELIVERED',{delivered:true});
   }
   log('RSVP_TELEGRAM_RESULT',{...telegramFields,code:'TELEGRAM_REJECTED'});
   return reply(502,'TELEGRAM_REJECTED');
  }catch{const code=timedOut?'TELEGRAM_TIMEOUT':'TELEGRAM_NETWORK';log('RSVP_TELEGRAM_RESULT',{code});return reply(502,code);}
  finally{if(timer!==null)clearTimeout(timer)}
 }
};
