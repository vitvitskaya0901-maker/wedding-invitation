const $ = selector => document.querySelector(selector);
const w = wedding;
const date = new Date(w.date+'T12:00:00Z');
const format = options => date.toLocaleDateString('ru-RU',{...options,timeZone:w.zone});
const names = w.names.join(' и ');
function element(tag,text) {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}
for(const node of document.querySelectorAll('[data-copy]')) node.textContent=w[node.dataset.copy];
const heading=$('h1');
heading.append(element('span',w.names[0]),element('span','&'),element('span',w.names[1]));
$('.date').textContent=w.date.split('-').reverse().join(' | ');
$('#numeric').textContent=$('.date').textContent;
for(const el of document.querySelectorAll('.signature')) el.textContent='С любовью, '+names;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const piano=$('#piano'), musicButton=$('#music'), musicStart=$('#music-start');
const playlist=(Array.isArray(w.playlist)?w.playlist:[]).filter(src=>typeof src==='string' && src.trim()).map(src=>src.trim());
const musicVolume=.32;
let track=playlist.length?Math.floor(Math.random()*playlist.length):0;
let failedTracks=0,wantsSound=Boolean(playlist.length),needsGesture=false,playRequested=false;
let attempt=0;
piano.loop=false;
piano.volume=musicVolume;
musicButton.hidden=!playlist.length;
function syncMusic(){
 musicButton.setAttribute('aria-pressed',String(wantsSound));
 musicButton.setAttribute('aria-label',wantsSound?'Выключить музыку':'Включить музыку');
 musicStart.hidden=!wantsSound||!needsGesture;
}
function selectTrack(index){
 ++attempt;piano.pause();
 track=index;piano.src=playlist[track];piano.load();piano.volume=musicVolume;
}
if(playlist.length)selectTrack(track);
function playMusic(){
 if(!wantsSound||!playlist.length)return;
 if(!piano.paused&&!piano.ended){needsGesture=false;syncMusic();return;}
 playRequested=true;
 const token=++attempt;
 document.querySelectorAll('audio').forEach(audio=>{if(audio!==piano)audio.pause()});
 piano.play().then(()=>{
  if(token!==attempt)return;
  needsGesture=false;syncMusic();
 }).catch(error=>{
  if(token!==attempt||!wantsSound)return;
  if(error?.name==='NotAllowedError'){needsGesture=true;syncMusic();}
  else if(error?.name!=='AbortError'){syncMusic();}
 });
}
function changeTrack(){
 if(!playlist.length||!wantsSound)return;
 selectTrack((track+1)%playlist.length);playMusic();
}
piano.addEventListener('playing',()=>{
 if(!wantsSound){piano.pause();return;}
 failedTracks=0;needsGesture=false;syncMusic();
});
piano.addEventListener('pause',syncMusic);
piano.addEventListener('ended',()=>{if(wantsSound)changeTrack();else syncMusic()});
piano.addEventListener('error',()=>{
 if(playRequested&&wantsSound&&++failedTracks<playlist.length)changeTrack();
 else{needsGesture=false;syncMusic();}
});
piano.addEventListener('timeupdate',()=>{
 if(!Number.isFinite(piano.duration)||piano.duration<=0)return;
 const fade=Math.min(1.2,piano.duration/3);
 const gain=Math.max(0,Math.min(1,piano.currentTime/fade,(piano.duration-piano.currentTime)/fade));
 try{piano.volume=musicVolume*gain}catch{}
});
musicButton.onclick=()=>{
 if(wantsSound){
  wantsSound=false;needsGesture=false;++attempt;
  document.querySelectorAll('audio').forEach(audio=>audio.pause());
  syncMusic();
 }else{
  wantsSound=true;failedTracks=0;
  if(piano.error||piano.ended)selectTrack(track);
  syncMusic();playMusic();
 }
};
musicStart.onclick=()=>{if(wantsSound){playMusic()}};
function unlockMusic(event){
 if(!event.isTrusted||event.target?.closest?.('#music,#music-start')||!wantsSound||!piano.paused)return;
 if(event.type==='keydown'&&(event.repeat||['Escape','Tab','Shift','Control','Alt','Meta'].includes(event.key)))return;
 playMusic();
}
document.addEventListener('click',unlockMusic,true);
document.addEventListener('keydown',unlockMusic,true);
window.addEventListener('pagehide',()=>{++attempt;piano.pause()});
window.addEventListener('pageshow',event=>{if(event.persisted&&wantsSound)playMusic()});
syncMusic();playMusic();
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
$('.envelope').onclick=async()=>{
  playMusic();
  const gate=$('#gate'),card=$('.hero>div'),sheet=$('.insert');
  $('.envelope').disabled=true;
  gate.classList.add('opening');
  try { if(!reduced.matches && typeof sheet.animate==='function'){
    document.body.classList.add('in-flight');
    await pause(1300);
    const start=sheet.getBoundingClientRect(),end=card.getBoundingClientRect();
    const paper=document.createElement('div');
    paper.className='flying-paper';
    Object.assign(paper.style,{left:end.x+'px',top:end.y+'px',width:end.width+'px',height:end.height+'px'});
    document.body.append(paper);
    sheet.style.visibility='hidden';
    gate.classList.add('fade');
    await paper.animate([
      {transform:'translate('+(start.x-end.x)+'px,'+(start.y-end.y)+'px) scale('+start.width/end.width+','+start.height/end.height+')'},
      {transform:'none'}
    ],{duration:1150,easing:'cubic-bezier(.34,.02,.22,1)',fill:'both'}).finished;
    card.querySelectorAll(':scope > *').forEach(el=>el.animate([{opacity:0},{opacity:1}],{duration:850,fill:'both'}));
  } } catch { /* При сбое анимации приглашение всё равно откроется. */ } finally {
    document.body.classList.remove('in-flight');
    document.querySelectorAll('.flying-paper').forEach(el=>el.remove());
  }
  gate.hidden=true;
  $('main').inert=false;
  heading.focus({preventScroll:true});
};
function photo(key,alt) {
  const img=new Image();
  img.src=''+key+'-1200.webp';
  img.srcset=''+key+'-600.webp 600w, '+img.src+' 1200w';
  img.sizes='(max-width:700px) 90vw, 40vw';
  img.loading='lazy'; img.alt=alt;return img;
}

$('#venuephoto').append(photo('loft','Стеклянный зал и центральная дорожка Коко Лофт'));
$('#map').href=w.map;
const address=$('#venue-address');
const addressParts=w.address.split(', ');
address.append(document.createTextNode(addressParts.slice(0,-1).join(', ')+','),document.createElement('br'),document.createTextNode(addressParts.at(-1)+', «'+w.venue+'»'));
$('#rsvp-contact').href=w.telegram;
$('#month').textContent='Наш '+format({month:'long'});
const monday=new Date(date); monday.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));
for(const value of ['пн','вт','ср','чт','пт','сб','вс']) $('#calendar').append(element('span',value));
for(let i=0;i<7;i++){
 const dayDate=new Date(monday);dayDate.setUTCDate(monday.getUTCDate()+i);
 const day=element('span',dayDate.getUTCDate());
 day.setAttribute('aria-label',dayDate.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}));
 if(dayDate.toISOString().slice(0,10)===w.date){day.className='chosen';day.setAttribute('aria-current','date');}
 $('#calendar').append(day);
}
const start=Date.parse(w.date+'T'+(w.time||'16:00')+':00'+w.offset);
for(const [time,title,body,image] of w.schedule){
 const li=document.createElement('li'),article=document.createElement('article');
 const illustration=document.createElement('div'),img=new Image();
 illustration.className='stage-art';
 img.src=({glasses:'welcome',arch:'ceremony',plate:'dinner',candles:'end'})[image]+'-icon.webp';
 img.alt=''; img.loading='lazy'; illustration.append(img);
 if(image==='plate') img.src='small-dm.webp';
 const row=element('div','');row.className='stage-row';row.append(element('h3',title),element('time',time));
 article.append(row,element('p',body));li.append(illustration,article);$('ol').append(li);
}
for(const [title,body] of w.notes){const article=document.createElement('article');article.append(element('h3',title),element('p',body));$('#notes').append(article)}
for(const [name,url] of [['WhatsApp',w.whatsapp],['Telegram',w.telegram]]){
 const item=element(url?'a':'button','');item.setAttribute('aria-label',name);const icon=new Image();icon.src=name==='Telegram'?'telegram.webp':'whatsapp.webp';icon.alt='';item.append(icon);if(url)item.href=url;else item.disabled=true;$('#contacts').append(item);
}
const timerUnits=['дней','часов','минут','секунд'].map(label=>{const box=element('div',''),number=element('strong','');box.append(number,label);$('#timer').append(box);return number});
function tick(){
 let left=Math.max(0,Math.floor((start-Date.now())/1000));
 [86400,3600,60,1].forEach((size,i)=>{timerUnits[i].textContent=String(Math.floor(left/size)).padStart(2,'0');left%=size});
 return Date.now()<start;
}

if(tick()){const id=setInterval(()=>{if(!tick())clearInterval(id)},1000)}
const form=$('#form'),status=$('#rsvp-status');
$('#show').onclick=()=>{form.hidden=!form.hidden;$('#show').setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.elements.name.focus()};
function choices(parent,name,type,values){
 values.forEach((value,i)=>{const label=document.createElement('label'),input=document.createElement('input');input.type=type;input.name=name;input.value=String(i);input.required=type==='radio';label.append(input,' '+value);parent.append(label)});
}
choices($('#attendance'),'attendance','radio',w.answers);choices($('#drinks'),'drinks','checkbox',w.drinks);
form.onchange=()=>{
 const answer=form.elements.attendance.value,plus=answer==='1',declined=answer==='2';
 $('#plus').hidden=!plus;
 form.elements.guest.disabled=!plus;form.elements.guest.required=plus;
 $('#drinks').hidden=declined;
 $('#drinks').disabled=declined;
 $('#food-question').hidden=declined;
 form.elements.food.disabled=declined;
};
form.onchange();
let endpoint='';
try {
 const candidate=new URL(w.rsvpEndpoint||'');
 if(candidate.protocol==='https:' && !candidate.username && !candidate.password && candidate.pathname==='/rsvp')endpoint=candidate.href;
}catch{}
$('#show').hidden=false;
$('#rsvp-setup').hidden=Boolean(endpoint);
$('#rsvp-mode').textContent='Автоматическая отправка пока не подключена. Сообщите о присутствии координатору.';
const submitButton=form.querySelector('button[type="submit"]');
if(!endpoint){
 submitButton.textContent='Отправка пока недоступна';
 submitButton.disabled=true;
}

const diagnostics=$('#rsvp-diagnostics'),probeButton=$('#rsvp-probe'),probeStatus=$('#rsvp-probe-status'),report=$('#rsvp-report'),copyButton=$('#rsvp-copy'),copyStatus=$('#rsvp-copy-status');
const rsvpClientVersion='2.3.15';
const diagnosticCodes=/^[A-Z][A-Z0-9_]{0,47}$/;
let lastAttempt=null,lastProbe=null,submitting=false,probing=false;
function rsvpId(){
 if(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function')return crypto.randomUUID();
 if(typeof crypto!=='undefined'&&typeof crypto.getRandomValues==='function')return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
}
function rsvpTrace(kind){return {kind,id:rsvpId(),at:new Date().toISOString(),started:Date.now(),online:navigator.onLine===false?'no':'yes',code:'PENDING',http:null,serverCode:null,worker:null,ms:null};}
const rsvpDescriptions={"PENDING":"Ожидается ответ сервера.","DELIVERED":"Сервер подтвердил доставку анкеты в Telegram.","NET_OFFLINE":"Браузер сообщает об отсутствии сети. Не удалось получить ответ сервера.","NET_NO_RESPONSE":"Браузер не получил доступного ответа. Возможны ограничения сети, DNS, CORS или разрыв соединения; точная причина пока неизвестна.","CLIENT_TIMEOUT":"Истекло время ожидания ответа. Анкета могла быть доставлена.","RESPONSE_INVALID":"Ответ сервера не удалось прочитать в ожидаемом формате.","RESPONSE_UNCONFIRMED":"Сервер ответил, но подтверждения доставки нет.","CLIENT_ERROR":"Внутренняя ошибка обработки результата на устройстве.","PROBE_OK":"Сервер доступен. Проверка не отправляла анкету и не проверяла Telegram.","PROBE_LEGACY_REACHABLE":"Старый обработчик ответил HTTP 405: соединение установлено.","VALIDATION_NAME":"Сервер отклонил поле имени.","VALIDATION_ATTENDANCE":"Сервер отклонил вариант присутствия.","VALIDATION_GUEST":"Сервер отклонил данные сопровождающего.","VALIDATION_TEXT":"Сервер отклонил текстовые поля.","VALIDATION_DRINKS":"Сервер отклонил выбранные напитки.","VALIDATION_HONEYPOT":"Сработала серверная антиспам-проверка.","VALIDATION_DECLINED":"При отказе от участия переданы несовместимые поля.","RATE_LIMITED":"Превышен допустимый лимит отправок.","RATE_LIMIT_UNAVAILABLE":"Сервер не смог проверить лимит отправок.","CONFIG_UNAVAILABLE":"Серверный обработчик временно не настроен или недоступен.","TELEGRAM_TIMEOUT":"Telegram не подтвердил приём за отведённое время. Доставка неопределённа.","TELEGRAM_NETWORK":"Ошибка соединения сервера с Telegram. Доставка неопределённа.","TELEGRAM_REJECTED":"Telegram API вернул отказ.","TELEGRAM_RESPONSE_INVALID":"Не удалось прочитать ответ Telegram.","ORIGIN_DENIED":"Сервер отклонил источник запроса.","BODY_INVALID":"Сервер отклонил формат данных.","BODY_MISSING":"Сервер не получил тело запроса.","BODY_TOO_LARGE":"Превышен допустимый размер запроса.","CONTENT_TYPE":"Сервер отклонил формат запроса.","METHOD_NOT_ALLOWED":"Метод запроса не поддерживается.","PATH_NOT_FOUND":"Адрес обработчика не найден.","HTTP_400":"Сервер не принял данные анкеты.","HTTP_429":"Превышен допустимый лимит запросов.","HTTP_502":"Ошибка взаимодействия сервера с Telegram; доставка неопределённа.","HTTP_503":"Сервер временно недоступен."};
function rsvpDescription(t){return rsvpDescriptions[t.serverCode]||rsvpDescriptions[t.code]||(t.http!==null?'Сервер ответил HTTP '+t.http+'. Проверьте код и журнал запроса.':'Точная причина пока неизвестна.');}
function rsvpBrowser(){const ua=navigator.userAgent||'';return /iPhone|iPad|iPod/i.test(ua)?'iOS':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/Macintosh/i.test(ua)?'macOS':'other';}
function rsvpEnv(){return location.pathname.includes('/dev/')?'DEV':'PROD';}
const diagKey='rsvp-technical-queue-v1',diagTTL=1800000;
let diagQueue=[],diagBusy=false,diagRetry=null;
function safeDiagEvent(e){return e&&typeof e==='object'&&/^[a-zA-Z0-9-]{8,64}$/.test(e.rid)&&['START','FINISH'].includes(e.phase)&&['submit','probe'].includes(e.kind)&&typeof e.code==='string'&&diagnosticCodes.test(e.code)&&Number.isSafeInteger(e.at)&&e.at>=Date.now()-diagTTL&&e.at<=Date.now()+60000&&Number.isSafeInteger(e.tries)&&e.tries>=0&&e.tries<3;}
try{const saved=JSON.parse(sessionStorage.getItem(diagKey)||'[]');if(Array.isArray(saved))diagQueue=saved.filter(safeDiagEvent).slice(-12)}catch{}
function saveDiag(){try{sessionStorage.setItem(diagKey,JSON.stringify(diagQueue))}catch{}}
function recordDiag(t,phase){
 if(!endpoint)return;
 const e={rid:t.id,phase,kind:t.kind==='Проверка'?'probe':'submit',code:t.code,http:t.http,serverCode:t.serverCode,worker:t.worker,ms:t.ms,online:t.online,client:rsvpClientVersion,environment:rsvpEnv(),platform:rsvpBrowser(),at:Date.now(),tries:0};
 diagQueue=diagQueue.filter(safeDiagEvent).slice(-11);diagQueue.push(e);saveDiag();void flushDiag();
}
async function flushDiag(){
 if(diagBusy||!endpoint||navigator.onLine===false)return;
 diagQueue=diagQueue.filter(safeDiagEvent);saveDiag();if(!diagQueue.length)return;
 diagBusy=true;
 const batch=diagQueue.slice(0,6);const events=batch.map(e=>({rid:e.rid,phase:e.phase,kind:e.kind,code:e.code,http:e.http,serverCode:e.serverCode,worker:e.worker,ms:e.ms,online:e.online,client:e.client,environment:e.environment,platform:e.platform,at:e.at}));let timer=null,controller=null,ack=false;
 try{
  const url=new URL(endpoint);url.pathname='/diagnostics';url.search='';
  if(typeof AbortController==='function')controller=new AbortController();
  const task=(async()=>{const res=await fetch(url.href,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({events}),keepalive:true,cache:'no-store',...(controller?{signal:controller.signal}:{})});return res.status===204})();
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>{controller?.abort();resolve(false)},5000)});
  ack=await Promise.race([task,timeout]);
 }catch{}finally{
  if(timer!==null)clearTimeout(timer);
  if(ack)diagQueue=diagQueue.filter(e=>!batch.includes(e));else for(const e of batch)e.tries++;
  diagQueue=diagQueue.filter(safeDiagEvent);saveDiag();diagBusy=false;
  if(diagQueue.length&&navigator.onLine!==false&&diagRetry===null){diagRetry=setTimeout(()=>{diagRetry=null;void flushDiag()},ack?250:15000)}
 }
}
window.addEventListener('online',()=>{void flushDiag()});
if(diagQueue.length)void flushDiag();
function traceLines(t){return [t.kind+' ID: '+t.id,'UTC: '+t.at,'Описание: '+rsvpDescription(t),'Код: '+t.code,'HTTP: '+(t.http??'нет ответа'),'Код сервера: '+(t.serverCode??'нет'),'Версия Worker: '+(t.worker??'неизвестна'),'Время: '+(t.ms??'…')+' мс','Браузер online: '+t.online,'Платформа: '+rsvpBrowser()].join('\n');}
function updateReport(){
 report.value=['RSVP '+rsvpClientVersion+' / '+(location.pathname.includes('/dev/')?'DEV':'PROD'),lastAttempt?traceLines(lastAttempt):'',lastProbe?traceLines(lastProbe):''].filter(Boolean).join('\n\n');
 report.hidden=copyButton.hidden=!(lastAttempt||lastProbe);copyStatus.textContent='';
}
function readServer(trace,result){
 if(result&&typeof result.code==='string'&&diagnosticCodes.test(result.code))trace.serverCode=result.code;
 if(result&&typeof result.workerVersion==='string'&&/^\d+\.\d+\.\d+$/.test(result.workerVersion))trace.worker=result.workerVersion;
}
async function rsvpFetch(trace,options,limit){
 const url=new URL(endpoint);url.searchParams.set('rid',trace.id);if(trace.kind==='Проверка')url.searchParams.set('probe','1');
 let controller=null,timer=null,timedOut=false,finished=false;
 try{
  if(typeof AbortController==='function')controller=new AbortController();
  const task=(async()=>{
   const response=await fetch(url.href,{...options,...(controller?{signal:controller.signal}:{})});
   if(!finished)trace.http=response.status;
   let result=null,validJson=true;
   try{result=await response.json()}catch{validJson=false}
   return {response,result,validJson};
  })();
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{timedOut=true;controller?.abort();reject(new Error('timeout'))},limit)});
  const value=await Promise.race([task,timeout]);readServer(trace,value.result);return value;
 }catch{
  trace.code=timedOut?'CLIENT_TIMEOUT':navigator.onLine===false?'NET_OFFLINE':'NET_NO_RESPONSE';
  return null;
 }finally{finished=true;if(timer!==null)clearTimeout(timer);trace.ms=Date.now()-trace.started;}
}
copyButton.onclick=async()=>{
 try{await navigator.clipboard.writeText(report.value);copyStatus.textContent='Отчёт скопирован.'}
 catch{report.focus();report.select();let copied=false;try{copied=document.execCommand('copy')}catch{}copyStatus.textContent=copied?'Отчёт скопирован.':'Выделите и скопируйте отчёт вручную.'}
};
probeButton.onclick=async()=>{
 if(probing||!endpoint)return;
 probing=true;probeButton.disabled=true;lastProbe=rsvpTrace('Проверка');recordDiag(lastProbe,'START');probeStatus.textContent='Проверяем соединение…';updateReport();
 try{
  const result=await rsvpFetch(lastProbe,{method:'GET',cache:'no-store'},10000);
  if(result){const {response,result:body}=result;lastProbe.code=response.ok&&body?.reachable===true?'PROBE_OK':response.status===405&&body?.delivered===false?'PROBE_LEGACY_REACHABLE':'PROBE_HTTP_'+response.status;}
  probeStatus.textContent=['PROBE_OK','PROBE_LEGACY_REACHABLE'].includes(lastProbe.code)?'Сервер доступен. Проверка не отправляла анкету.':'Не удалось подтвердить доступность сервера. Попробуйте другую сеть или откройте приглашение в обычном браузере.';
 }finally{probing=false;probeButton.disabled=false;recordDiag(lastProbe,'FINISH');updateReport()}
};
if(!endpoint)probeButton.disabled=true;
form.onsubmit=async event=>{
 event.preventDefault();
 if(submitting||!form.reportValidity())return;
 if(!endpoint){status.textContent='Автоматическая отправка пока недоступна. Свяжитесь с координатором.';return;}
 const data=new FormData(form);
 const payload={name:data.get('name').trim(),attendance:w.answers[Number(data.get('attendance'))],
   guest:data.get('guest')||'',drinks:data.getAll('drinks').map(i=>w.drinks[Number(i)]),
   food:data.get('food')||'',wishes:data.get('wishes')||'',website:data.get('website')||''};
 submitting=true;submitButton.disabled=true;lastAttempt=rsvpTrace('Отправка');recordDiag(lastAttempt,'START');status.textContent='Отправляем анкету…';updateReport();
 const uncertain='Не удалось получить подтверждение доставки. Анкета могла уже поступить координатору. Ваши ответы остались в форме. Уточните получение у координатора, прежде чем повторять отправку. Подробности ошибки приведены ниже.';
 try{
  const result=await rsvpFetch(lastAttempt,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},35000);
  if(!result){status.textContent=uncertain;diagnostics.open=true;return;}
  const {response,result:body,validJson}=result;
  if(response.ok&&body?.delivered===true){
   lastAttempt.code='DELIVERED';try{form.reset();form.onchange()}catch{}status.textContent='Спасибо! Ваш ответ успешно отправлен координатору.';diagnostics.open=false;
  }else if(body?.delivered===false&&[400,403,404,405,413,415,429,503].includes(response.status)){
   lastAttempt.code='HTTP_'+response.status;
   status.textContent=response.status===400?'Проверьте заполнение анкеты. Ваши ответы остались в форме.':response.status===429?'Слишком много попыток отправки. Ваши ответы остались в форме. Попробуйте позже.':'Отправка не выполнена. Ваши ответы остались в форме. Свяжитесь с координатором.';
   diagnostics.open=true;
  }else{
   lastAttempt.code=!validJson?'RESPONSE_INVALID':response.ok?'RESPONSE_UNCONFIRMED':'HTTP_'+response.status;
   status.textContent=uncertain;diagnostics.open=true;
  }
 }catch{lastAttempt.code='CLIENT_ERROR';status.textContent=uncertain;diagnostics.open=true;}
 finally{submitting=false;submitButton.disabled=false;recordDiag(lastAttempt,'FINISH');updateReport()}
};
const inspiration=$('#inspiration'), inspirationTrack=$('#inspiration-track');
if(inspiration && inspirationTrack){
 const cards=Array.from(inspirationTrack.querySelectorAll('.inspiration-card'));
 const previous=inspiration.querySelector('.inspiration-nav.prev'),next=inspiration.querySelector('.inspiration-nav.next'),empty=$('#inspiration-empty');
 let loaded=false,pending=cards.length;
 const update=()=>{
  const visible=cards.some(card=>!card.hidden);
  previous.disabled=!visible||inspirationTrack.scrollLeft<=2;
  next.disabled=!visible||inspirationTrack.scrollLeft+inspirationTrack.clientWidth>=inspirationTrack.scrollWidth-2;
  empty.hidden=pending>0||visible;
 };
 const move=direction=>{
  const card=cards.find(card=>!card.hidden);if(!card)return;
  const step=card.getBoundingClientRect().width+parseFloat(getComputedStyle(inspirationTrack).gap||'0');
  inspirationTrack.scrollBy({left:step*direction,behavior:reduced.matches?'auto':'smooth'});
 };
 previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 inspirationTrack.addEventListener('scroll',update,{passive:true});
 inspirationTrack.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();move(event.key==='ArrowLeft'?-1:1);
  }
 });
 window.addEventListener('resize',update);
 inspiration.addEventListener('toggle',()=>{
  if(!inspiration.open)return;
  if(!loaded){
   loaded=true;
   // Reserve every card in document order before any image finishes loading.
   cards.forEach(card=>{
    const img=card.querySelector('img');
    card.hidden=false;
    img.addEventListener('load',()=>{pending--;update()},{once:true});
    img.addEventListener('error',()=>{card.hidden=true;pending--;update()},{once:true});
    img.src=img.dataset.src;
   });
  }
  inspirationTrack.scrollLeft=0;
  update();
 });
 update();
}
const observer=typeof IntersectionObserver==='undefined'?{observe(){}}:new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');observer.unobserve(e.target)}}));
document.querySelectorAll('figure,.notes article,ol li').forEach(el=>observer.observe(el));
const loader=$('#loader'),progress=loader.querySelector('progress'),skip=$('#loader-skip'),waterfall=$('#photo-waterfall');
const photos=Array.isArray(w.loaderPhotos)?w.loaderPhotos:[];
if(photos.length){
 const lanes=matchMedia('(max-width:600px)').matches?3:5;
 for(let lane=0;lane<lanes;lane++){
  const column=document.createElement('div');column.className='waterfall-lane';
  column.style.setProperty('--fall-duration',(25+lane%3*4)+'s');
  column.style.setProperty('--fall-delay',(-lane*4-3)+'s');
  const strip=document.createElement('div');strip.className='waterfall-strip';
  for(let copy=0;copy<2;copy++){
   const group=document.createElement('div');group.className='waterfall-group';
   const count=Math.ceil(photos.length/lanes)+2;
   for(let i=0;i<count;i++){
    const image=new Image();image.alt='';image.decoding='async';image.src=photos[(lane+i*lanes)%photos.length];
    image.onerror=()=>{image.onerror=null;image.src='coast-600.webp';};
    group.append(image);
   }
   strip.append(group);
  }
  column.append(strip);waterfall.append(column);
 }
}
let loadingStart=performance.now(),loadingFrom=0,loadingValue=0;
let loadingDuration=Math.max(100,Number(w.loadingDurationMs)||18000);
$('.envelope').disabled=true;
skip.addEventListener('click',()=>{loadingFrom=loadingValue;loadingStart=performance.now();loadingDuration=Math.max(50,Number(w.loadingSkipMs)||350);loader.classList.add('accelerated');skip.disabled=true;});
function loadFrame(now){
 loadingValue=Math.min(100,loadingFrom+(100-loadingFrom)*Math.max(0,now-loadingStart)/loadingDuration);
 const value=Math.floor(loadingValue);progress.value=value;loader.querySelector('strong').textContent=value+'%';
 if(loadingValue<100)requestAnimationFrame(loadFrame);
 else{skip.disabled=true;loader.classList.add('dissolve');musicButton.hidden=!playlist.length;setTimeout(()=>{loader.hidden=true;waterfall.replaceChildren();$('.envelope').disabled=false},reduced.matches?0:loader.classList.contains('accelerated')?200:1000);}
}
requestAnimationFrame(loadFrame);
const reveal=typeof IntersectionObserver==='undefined'?{observe(el){el.classList.add('visible')}}:new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(entry.isIntersecting){entry.target.classList.add('visible');reveal.unobserve(entry.target)}
}),{threshold:.04});
document.querySelectorAll('main section:not(.hero)>h2, main section:not(.hero) article, main section:not(.hero)>p, main section:not(.hero)>figure, main section:not(.hero) article>h2, main section:not(.hero) article>h3, main section:not(.hero) article>p, main section:not(.hero)>div:not(#notes), main section:not(.hero)>button, .stage-row, .pair, .cameo, .divider, footer>h2, footer>p, footer>figure').forEach(el=>{el.classList.add('appear');reveal.observe(el)});

// Fit each calligraphic line to its visible strokes, including flourishes.
async function typesetHeadings() {
  await document.fonts.load('100px Ekaterina');
  const metrics = document.createElement('canvas').getContext('2d');
  if (!metrics) return;
  metrics.font = '100px Ekaterina';
  const ns = 'http://www.w3.org/2000/svg';
  function line(text) {
    const m = metrics.measureText(text);
    const x = -m.actualBoundingBoxLeft - 5, y = -m.actualBoundingBoxAscent - 5;
    const width = m.actualBoundingBoxRight - x + 5;
    const height = m.actualBoundingBoxDescent - y + 5;
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox',[x,y,width,height].join(' '));
    svg.setAttribute('aria-hidden','true');
    svg.style.width = width / 100 + 'em';
    const ink = document.createElementNS(ns,'text');
    ink.setAttribute('font-family','Ekaterina');
    ink.setAttribute('font-size','100');
    ink.setAttribute('fill','currentColor');
    ink.textContent = text;
    svg.append(ink);
    return svg;
  }
  for(const node of document.querySelectorAll('h1,h2,h3,figcaption,.stage-row time,.palette-group')){
    const parts = node === heading ? [w.names.join('  &  ')] :
      node.closest('.clock') ? ['Мы скажем «да»','через…'] :
      node.closest('footer') ? ['С любовью,',names+'!'] : [node.textContent];
    const label = element('span',parts.join(' '));
    label.className = 'reader-text';
    node.replaceChildren(label,...parts.map(line));
    node.classList.add('ink-lines');
  }
}
typesetHeadings().catch(()=>{});
