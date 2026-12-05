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
const piano=$('#piano'), musicButton=$('#music');
const playlist=(Array.isArray(w.playlist)?w.playlist:[w.audio]).filter(src=>typeof src==='string' && src.trim()).map(src=>src.trim());
const musicVolume=.32;
let track=0, failedTracks=0, wantsSound=true, musicStarted=false, switching=false;
piano.loop=false;
piano.volume=musicVolume;
if(playlist.length)piano.src=playlist[0];
function syncMusic(){
 const playing=!piano.paused && !piano.ended;
 musicButton.setAttribute('aria-pressed',String(playing));
 musicButton.setAttribute('aria-label',playing?'Выключить музыку':'Включить музыку');
}
function playMusic(){
 if(!wantsSound || !playlist.length)return;
 musicStarted=true;
 piano.play().catch(()=>{syncMusic()});
}
function changeTrack(){
 if(!playlist.length)return;
 switching=true;
 track=(track+1)%playlist.length;
 piano.src=playlist[track];
 piano.volume=musicVolume;
 switching=false;
 playMusic();
}
piano.addEventListener('play',()=>{failedTracks=0;syncMusic()});
piano.addEventListener('pause',syncMusic);
piano.addEventListener('ended',()=>{failedTracks=0;if(wantsSound)changeTrack();else syncMusic()});
piano.addEventListener('error',()=>{
 if(!switching && musicStarted && wantsSound && ++failedTracks<playlist.length)changeTrack();
 else syncMusic();
});
// Мягкое затухание и нарастание, если браузер поддерживает управление громкостью.
piano.addEventListener('timeupdate',()=>{
 if(!Number.isFinite(piano.duration)||piano.duration<=0)return;
 const fade=Math.min(1.2,piano.duration/3);
 const gain=Math.max(0,Math.min(1,piano.currentTime/fade,(piano.duration-piano.currentTime)/fade));
 try{piano.volume=musicVolume*gain}catch{}
});
musicButton.onclick=()=>{
 wantsSound=piano.paused || piano.ended;
 if(wantsSound){failedTracks=0;if(piano.error && playlist.length){piano.src=playlist[track]}playMusic()}else piano.pause();
};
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
const form=$('#form'),status=$('output');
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
$('#consent span').textContent=w.consent;
const isDev=/\/dev(?:\/|$)/.test(location.pathname);
const stage=isDev?'dev':'prod';
let endpoint='';
try {
 const candidate=new URL(w.rsvpEndpoints?.[stage]||'');
 if(candidate.protocol==='https:' && !candidate.username && !candidate.password && candidate.pathname==='/rsvp')endpoint=candidate.href;
}catch{}
$('#show').hidden=false;
$('#rsvp-setup').hidden=Boolean(endpoint);
$('#rsvp-mode').textContent=isDev?'Демонстрационный режим: используйте только вымышленные данные. Ответы не отправляются.':'Автоматическая отправка пока не подключена. Сообщите о присутствии координатору.';
const submitButton=form.querySelector('button[type="submit"]');
if(!endpoint){
 submitButton.textContent=isDev?'Проверить анкету':'Отправка пока недоступна';
 submitButton.disabled=!isDev;
}
if(isDev && endpoint){
 $('#rsvp-setup').hidden=false;
 $('#rsvp-mode').textContent='Тестовая среда. Используйте только вымышленные данные.';
}

let submitting=false;
form.onsubmit=async event=>{
 event.preventDefault();
 if(submitting || !form.reportValidity())return;
 if(!endpoint){
   status.textContent=isDev?'Анкета проверена. Это демонстрация — ответ не отправлен.':'Автоматическая отправка пока недоступна. Свяжитесь с координатором.';
   return;
 }
 const data=new FormData(form);
 const payload={name:data.get('name').trim(),attendance:w.answers[Number(data.get('attendance'))],
   guest:data.get('guest')||'',drinks:data.getAll('drinks').map(i=>w.drinks[Number(i)]),
   food:data.get('food')||'',wishes:data.get('wishes')||'',consent:data.get('consent')==='on',website:data.get('website')||''};
 submitting=true;submitButton.disabled=true;status.textContent='Отправляем анкету…';
 try{
   const response=await fetch(endpoint,{method:'POST',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   if(!response.ok || !(await response.json()).delivered)throw new Error();
   form.reset();form.onchange();
   status.textContent=isDev?'Тестовый ответ успешно отправлен в тестовый чат.':'Спасибо! Ваш ответ успешно отправлен координатору.';
 }catch{
   status.textContent='Сейчас отправка недоступна. Ваши ответы остались в форме. Попробуйте позже или свяжитесь с координатором.';
 }finally{submitting=false;submitButton.disabled=false}
};
const observer=typeof IntersectionObserver==='undefined'?{observe(){}}:new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');observer.unobserve(e.target)}}));
document.querySelectorAll('figure,.notes article,ol li').forEach(el=>observer.observe(el));
const loader=$('#loader'), progress=loader.querySelector('progress'), started=performance.now();
$('.envelope').disabled=true;
const loadingDuration = reduced.matches ? 100 : w.loadingDurationMs;
function loadFrame(now){
 const value=Math.min(100,Math.floor((now-started)*100/loadingDuration));
 progress.value=value;loader.querySelector('strong').textContent=value+'%';
 if(value<100)requestAnimationFrame(loadFrame);
 else setTimeout(()=>{loader.classList.add('dissolve');musicButton.hidden=!playlist.length; setTimeout(()=>{loader.hidden=true;$('.envelope').disabled=false},reduced.matches?0:1000)},reduced.matches?0:250);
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
  for(const node of document.querySelectorAll('h1,h2,h3,figcaption,.stage-row time')){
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
