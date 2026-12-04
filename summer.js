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
piano.volume=.32;
let wantsSound=true;
function playMusic(){if(wantsSound)piano.play().catch(()=>{});}
function syncMusic(){
 const playing=!piano.paused;
 musicButton.setAttribute('aria-pressed',String(playing));
 musicButton.setAttribute('aria-label',playing?'Выключить музыку':'Включить музыку');
}
piano.addEventListener('play',syncMusic);
piano.addEventListener('pause',syncMusic);
musicButton.onclick=()=>{wantsSound=piano.paused;if(wantsSound)playMusic();else piano.pause()};
$('.envelope').onclick=()=>{
  playMusic();
  $('.envelope').disabled=true;
  $('#gate').classList.add('opening');
  document.body.classList.add('unsealing');
  setTimeout(()=>$('#gate').classList.add('fade'),reduced.matches?0:3250);
  setTimeout(()=>{
    $('#gate').hidden=true;
    $('main').inert=false;
    heading.focus({preventScroll:true});
    heading.classList.add('entered');
  },reduced.matches?5:4500);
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
$('#month').textContent=format({month:'long',year:'numeric'}).replace(' г.','');
$('#month').textContent='Наш август';
for (const value of ['пн','вт','ср','чт','пт','сб','вс',9,10,11,12,13,14,15]) {
 const day=element('span',value);
 if(value===12) day.className='chosen';
 $('#calendar').append(day);
}
const start=Date.parse(w.date+'T'+(w.time||'00:00')+':00'+w.offset);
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
form.onchange=()=>{const plus=form.elements.attendance.value==='1';$('#plus').hidden=!plus;form.elements.guest.disabled=!plus};
if(w.consent){$('#consent').hidden=false;$('#consent span').textContent=w.consent;form.elements.consent.required=true}
const delivery=$('#telegram-send'),chat=$('#chat-link');
function resetDraft(){delivery.hidden=true;status.textContent='';}
form.addEventListener('input',resetDraft);
form.onsubmit=event=>{
 event.preventDefault();
 if(!form.reportValidity())return;
 const data=new FormData(form);
 const lines=['Свадебная анкета', 'Имя: '+data.get('name').trim(),
 'Присутствие: '+w.answers[Number(data.get('attendance'))]];
 if(data.get('guest'))lines.push('Со мной: '+data.get('guest'));
 const drinks=data.getAll('drinks').map(i=>w.drinks[Number(i)]);
 if(drinks.length)lines.push('Напитки: '+drinks.join(', '));
 if(data.get('food')?.trim())lines.push('Питание: '+data.get('food').trim());
 if(data.get('wishes')?.trim())lines.push('Пожелания: '+data.get('wishes').trim());
 chat.href='https://t.me/dddddvvvvv1?text='+encodeURIComponent(lines.join('\n'));
 delivery.hidden=false;
 $('#sent-by-guest').hidden=true;
 status.textContent='Откройте чат Даниила и нажмите «Отправить» в Telegram.';
 chat.focus();
};
chat.onclick=()=>{$('#sent-by-guest').hidden=false};
$('#sent-by-guest').onclick=()=>{
 delivery.hidden=true;
 status.textContent='вы добавлены в список любимых гостей';
};
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');observer.unobserve(e.target)}}));
document.querySelectorAll('figure,.notes article,ol li').forEach(el=>observer.observe(el));
const loader=$('#loader'), progress=loader.querySelector('progress'), started=performance.now();
$('.envelope').disabled=true;
function loadFrame(now){
 const value=Math.min(100,Math.floor((now-started)/(reduced.matches?1:26)));
 progress.value=value;loader.querySelector('strong').textContent=value+'%';
 if(value<100)requestAnimationFrame(loadFrame);
 else setTimeout(()=>{loader.classList.add('dissolve');musicButton.hidden=false;playMusic(); setTimeout(()=>{loader.hidden=true;$('.envelope').disabled=false},reduced.matches?0:1000)},reduced.matches?0:250);
}
requestAnimationFrame(loadFrame);
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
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
typesetHeadings();
