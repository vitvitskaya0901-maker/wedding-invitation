// Cloudflare Workers. Секреты задаются в runtime Variables and Secrets, не в GitHub.
const allowedOrigin='https://vitvitskaya0901-maker.github.io';
const attendance=['Буду с вами в этот важный день','Буду с вами в этот день +1','Меня не будет рядом физически, но душой я остаюсь с вами','Очень хочу прийти, постараюсь дать ответ чуть позже'];
const drinks=['Шампанское','Вино','Виски','Водка','Безалкогольная свежесть'];
const string=(v,max)=>typeof v==='string' && v.length<=max;
const workerVersion='2.3.16';
const validId=/^[a-zA-Z0-9-]{8,64}$/;
const clientCodes=new Set(["PENDING","DELIVERED","NET_OFFLINE","NET_NO_RESPONSE","CLIENT_TIMEOUT","RESPONSE_INVALID","RESPONSE_UNCONFIRMED","CLIENT_ERROR","PROBE_OK","PROBE_LEGACY_REACHABLE","VALIDATION_NAME","VALIDATION_ATTENDANCE","VALIDATION_GUEST","VALIDATION_TEXT","VALIDATION_DRINKS","VALIDATION_HONEYPOT","VALIDATION_DECLINED","RATE_LIMITED","RATE_LIMIT_UNAVAILABLE","CONFIG_UNAVAILABLE","TELEGRAM_TIMEOUT","TELEGRAM_NETWORK","TELEGRAM_REJECTED","TELEGRAM_RESPONSE_INVALID","ORIGIN_DENIED","BODY_INVALID","BODY_MISSING","BODY_TOO_LARGE","CONTENT_TYPE","METHOD_NOT_ALLOWED","PATH_NOT_FOUND"]);
const serverCodes=new Set(["PENDING","DELIVERED","NET_OFFLINE","NET_NO_RESPONSE","CLIENT_TIMEOUT","RESPONSE_INVALID","RESPONSE_UNCONFIRMED","CLIENT_ERROR","PROBE_OK","PROBE_LEGACY_REACHABLE","VALIDATION_NAME","VALIDATION_ATTENDANCE","VALIDATION_GUEST","VALIDATION_TEXT","VALIDATION_DRINKS","VALIDATION_HONEYPOT","VALIDATION_DECLINED","RATE_LIMITED","RATE_LIMIT_UNAVAILABLE","CONFIG_UNAVAILABLE","TELEGRAM_TIMEOUT","TELEGRAM_NETWORK","TELEGRAM_REJECTED","TELEGRAM_RESPONSE_INVALID","ORIGIN_DENIED","BODY_INVALID","BODY_MISSING","BODY_TOO_LARGE","CONTENT_TYPE","METHOD_NOT_ALLOWED","PATH_NOT_FOUND","PROBE_OK","CORS_OK"]);
const diagStatus=v=>v===null||(Number.isInteger(v)&&v>=100&&v<=599);
const diagVersion=v=>v===null||(typeof v==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v));
const diagCode=v=>typeof v==='string'&&(clientCodes.has(v)||/^(?:HTTP|PROBE_HTTP)_[1-5]\d\d$/.test(v));
// Keep the old fields for saved queries; provide a common, readable schema for new events.
const telegramFailures=new Set(['TELEGRAM_TIMEOUT','TELEGRAM_NETWORK','TELEGRAM_REJECTED','TELEGRAM_RESPONSE_INVALID']);
function writeLog(level,row){
 // The same application ID is used by OPTIONS, POST, Telegram and browser telemetry.
 // Keep requestId for compatibility; rsvpId avoids ambiguity with $metadata.requestId.
 const rsvpId=row.requestId;
 const message='['+rsvpId.slice(0,8)+'] '+[row.event,row.code,Number.isInteger(row.httpStatus)?'HTTP '+row.httpStatus:null,Number.isFinite(row.durationMs)?row.durationMs+' ms':null].filter(Boolean).join(' | ');
 console[level](JSON.stringify({...row,rsvpId,level,message}));
}
function clientLogLevel(row){
 if(row.phase!=='FINISH'||['DELIVERED','PROBE_OK','PROBE_LEGACY_REACHABLE'].includes(row.code))return 'info';
 if((/^HTTP_4\d\d$/.test(row.code)||/^PROBE_HTTP_4\d\d$/.test(row.code))&&!telegramFailures.has(row.serverCode))return 'warn';
 return 'error';
}
function serverLogLevel(event,fields,path){
 if(telegramFailures.has(fields.code)||fields.status>=500)return 'error';
 if(fields.code==='PATH_NOT_FOUND'&&path==='/favicon.ico')return 'info';
 if(fields.status>=400)return 'warn';
 return 'info';
}
async function clientDiagnostics(request,env,headers,origin){
 const deny=status=>new Response(null,{status,headers});
 if(origin!==allowedOrigin)return deny(403);
 if(request.method!=='POST')return deny(405);
 if(!/^text\/plain(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return deny(415);
 if(Number(request.headers.get('Content-Length'))>4096)return deny(413);
 try{const rate=await env.RSVP_LIMITER.limit({key:'diag:'+ (request.headers.get('CF-Connecting-IP')||'unknown')});if(!rate.success)return deny(429)}catch{return deny(503)}
 let value;
 try{
  const reader=request.body?.getReader();if(!reader)return deny(400);
  const chunks=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>4096){await reader.cancel();return deny(413)}chunks.push(value)}
  const data=new Uint8Array(total);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.byteLength}
  value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
 }catch{return deny(400)}
 if(!Array.isArray(value?.events)||value.events.length<1||value.events.length>6)return deny(400);
 const rows=[];
 for(const e of value.events){
  if(!e||typeof e.rid!=='string'||!validId.test(e.rid)||!['START','FINISH'].includes(e.phase)||!['submit','probe'].includes(e.kind)||!diagCode(e.code)||!diagStatus(e.http)||!(e.serverCode===null||serverCodes.has(e.serverCode))||!diagVersion(e.worker)||!diagVersion(e.client)||e.client===null||!['DEV','PROD'].includes(e.environment)||!['iOS','Android','Windows','macOS','other'].includes(e.platform)||!['yes','no'].includes(e.online)||!(e.ms===null||(Number.isSafeInteger(e.ms)&&e.ms>=0&&e.ms<=300000))||!Number.isSafeInteger(e.at)||Math.abs(Date.now()-e.at)>3600000)return deny(400);
  if(e.phase==='START'&&e.code!=='PENDING'||e.phase==='FINISH'&&e.code==='PENDING')return deny(400);
  rows.push({event:e.kind==='probe'?(e.phase==='START'?'CLIENT_PROBE_STARTED':'CLIENT_PROBE_FINISHED'):(e.phase==='START'?'CLIENT_SUBMIT_STARTED':'CLIENT_SUBMIT_FINISHED'),source:'browser_unverified',requestId:e.rid,kind:e.kind,phase:e.phase,code:e.code,http:e.http,serverCode:e.serverCode,reportedWorker:e.worker,clientVersion:e.client,environment:e.environment,platform:e.platform,online:e.online,clientElapsedMs:e.ms,clientTime:e.at});
 }
 for(const row of rows)writeLog(clientLogLevel(row),{...row,component:'CLIENT',operation:row.kind==='probe'?'PROBE':'SUBMIT',httpStatus:row.http,durationMs:row.clientElapsedMs,workerVersion});
 return deny(204);
}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('Origin');
  const rid=url.searchParams.get('rid')||'';
  const requestId=validId.test(rid)?rid:crypto.randomUUID();
  const started=Date.now();
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  if(origin===allowedOrigin)headers['Access-Control-Allow-Origin']=origin;
  // Never log raw request/response bodies, bot token, guest names, IP or exception text.
  const operation=url.pathname==='/rsvp'?(request.method==='GET'&&url.searchParams.get('probe')==='1'?'PROBE':'SUBMIT'):'OTHER';
  const log=(event,fields={})=>{
   const component=event.startsWith('RSVP_TELEGRAM_')?'TELEGRAM':'WORKER';
   const elapsedMs=Date.now()-started;
   writeLog(serverLogLevel(event,fields,url.pathname),{event,requestId,workerVersion,method:request.method,elapsedMs,...fields,component,operation,httpStatus:fields.status??fields.telegramStatus??null,durationMs:elapsedMs});
  };
  const reply=(status,code,data={delivered:false})=>{log('RSVP_RESPONSE',{status,code});return Response.json({...data,code,requestId,workerVersion},{status,headers})};
  if(url.pathname==='/diagnostics')return clientDiagnostics(request,env,headers,origin);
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
