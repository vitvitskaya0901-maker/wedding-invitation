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
heading.append(w.names[0],element('b','&'),w.names[1]);
$('.date').textContent=format({weekday:'long',day:'numeric',month:'long',year:'numeric'});
$('#numeric').textContent=format({dateStyle:'short'});
for(const el of document.querySelectorAll('.signature')) el.textContent='С любовью, '+names;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
$('.envelope').onclick=()=>{
  $('.envelope').disabled=true;
  $('#gate').classList.add('opening');
  setTimeout(()=>$('#gate').classList.add('fade'),reduced.matches?0:1700);
  setTimeout(()=>{
    $('#gate').hidden=true;
    $('main').inert=false;
    heading.focus({preventScroll:true});
    heading.classList.add('entered');
  },reduced.matches?5:2250);
};
function photo(key,alt) {
  const img=new Image();
  img.src=''+key+'-1200.webp';
  img.srcset=''+key+'-600.webp 600w, '+img.src+' 1200w';
  img.sizes='(max-width:700px) 90vw, 40vw';
  img.loading='lazy'; img.alt=alt;return img;
}
w.photos.forEach(([key,caption])=>{
  const figure=document.createElement('figure');
  figure.append(photo(key,caption),element('figcaption',caption));$('#photos').append(figure);
});
$('#venuephoto').append(photo('loft','Стеклянный зал и центральная дорожка Коко Лофт'));
$('#map').href=w.map;
$('#month').textContent=format({month:'long',year:'numeric'}).replace(' г.','');
const year=date.getUTCFullYear(),month=date.getUTCMonth();
const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
for(const day of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс',...Array(offset).fill('')]) $('#calendar').append(element('span',day));
for(let day=1;day<=new Date(Date.UTC(year,month+1,0)).getUTCDate();day++){
 const cell=element('span',day);if(day===date.getUTCDate())cell.className='chosen';$('#calendar').append(cell);
}
const start=Date.parse(w.date+'T'+(w.time||'00:00')+':00'+w.offset);
const compact=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const escapeICS=s=>s.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;');
$('#ics').onclick=()=>{
 const timing=w.time?['DTSTART:'+compact(new Date(start))]:['DTSTART;VALUE=DATE:'+w.date.replaceAll('-',''),'DTEND;VALUE=DATE:'+compact(new Date(+date+86400000)).slice(0,8)];
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Garden//Wedding//RU','BEGIN:VEVENT','UID:'+w.date+'-garden-wedding@invitation','DTSTAMP:'+compact(new Date()),...timing,'SUMMARY:'+escapeICS('Свадьба · '+names),'LOCATION:'+escapeICS(w.venue+', '+w.address),'END:VEVENT','END:VCALENDAR',''];
 const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='wedding.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('#provisional').hidden=w.scheduleConfirmed;
for(const [time,title,body,image] of w.schedule){
 const li=document.createElement('li'),article=document.createElement('article'),img=new Image();img.src=({glasses:'welcome',arch:'ceremony',plate:'dinner',candles:'end'})[image]+'-icon.webp';img.alt='';img.loading='lazy';article.append(element('small',time||'Время уточняется'),element('h3',title),element('p',body));const label=new Image();label.className='stage-title';label.alt=title+' '+time;label.src=({glasses:'welcome',arch:'ceremony',plate:'dinner',candles:'end'})[image]+'-title.webp';article.querySelector('small').remove();article.querySelector('h3').replaceWith(label);li.append(img,article);$('ol').append(li);
}
for(const [title,body] of w.notes){const article=document.createElement('article');article.append(element('h3',title),element('p',body));$('#notes').append(article)}
for(const [name,url] of [['Telegram',w.telegram],['MAX',w.max]]){
 const item=element(url?'a':'button',name);if(url)item.href=url;else item.disabled=true;$('#contacts').append(item);
}
const timerUnits=['дней','часов','минут','секунд'].map(label=>{const box=element('div',''),number=element('strong','');box.append(number,label);$('#timer').append(box);return number});
function tick(){
 let left=Math.max(0,Math.floor((start-Date.now())/1000));
 [86400,3600,60,1].forEach((size,i)=>{timerUnits[i].textContent=String(Math.floor(left/size)).padStart(2,'0');left%=size});
 return Date.now()<start;
}
$('#target').textContent=w.time?'До начала торжества по Москве':'До начала свадебного дня, 00:00 по Москве';
if(tick()){const id=setInterval(()=>{if(!tick())clearInterval(id)},1000)}
const form=$('#form'),status=$('output');
$('#show').onclick=()=>{form.hidden=!form.hidden;$('#show').setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.elements.name.focus()};
function choices(parent,name,type,values){
 values.forEach((value,i)=>{const label=document.createElement('label'),input=document.createElement('input');input.type=type;input.name=name;input.value=String(i);input.required=type==='radio';label.append(input,' '+value);parent.append(label)});
}
choices($('#attendance'),'attendance','radio',w.answers);choices($('#drinks'),'drinks','checkbox',w.drinks);
form.onchange=()=>{const plus=form.elements.attendance.value==='1';$('#plus').hidden=!plus;form.elements.guest.disabled=!plus};
if(w.consent){$('#consent').hidden=false;$('#consent span').textContent=w.consent;form.elements.consent.required=true}
$('#mode').textContent=w.endpoint?'':'Демонстрационный режим. Данные не отправляются.';
let busy=false, sent=false, requestId='';
form.addEventListener('input',()=>{requestId=''});
form.onsubmit=async event=>{
 event.preventDefault();if(busy||sent||!form.reportValidity())return;
 if(!w.endpoint){status.textContent='Анкета проверена. Это демонстрация, данные не отправлены.';return}
 busy=true;const button=form.querySelector('button');button.disabled=true;status.textContent='Отправляем анкету…';
 const data=new FormData(form);requestId ||= crypto.randomUUID();
 try{
 const response=await fetch(w.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:requestId,name:data.get('name').trim(),attendance:w.answers[Number(data.get('attendance'))],guest:data.get('attendance')==='1'?data.get('guest'):'',drinks:data.getAll('drinks').map(i=>w.drinks[Number(i)]),food:data.get('food'),wishes:data.get('wishes'),consent:data.has('consent')}),signal:AbortSignal.timeout(15000)});
 if(!response.ok||(await response.json()).ok!==true)throw Error();
 sent=true;status.textContent='Спасибо! Мы получили ваш ответ.';form.reset();
 }catch{status.textContent='Подтверждение не получено. Попробуйте ещё раз.'}finally{busy=false;button.disabled=sent}
};
if(w.audio){const audio=new Audio(w.audio);audio.loop=true;const button=$('#music');button.disabled=false;button.textContent='Включить музыку';button.onclick=async()=>{try{if(audio.paused)await audio.play();else audio.pause();button.textContent=audio.paused?'Включить музыку':'Выключить музыку'}catch{button.textContent='Музыка недоступна'}}}
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');observer.unobserve(e.target)}}));
document.querySelectorAll('figure,.notes article,ol li').forEach(el=>observer.observe(el));
for(const section of document.querySelectorAll('.letter article,.notes,footer')){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 160 30');svg.setAttribute('class','flourish');svg.setAttribute('aria-hidden','true');
 svg.innerHTML='<path d="M2 19 Q24 5 40 14 T78 16 C98 0 89 2 80 13 C62 34 68 20 82 13 Q105 2 120 14 T158 11" pathLength="1" fill="none" stroke="currentColor"/>';
 section.prepend(svg);observer.observe(svg);
}
if(!reduced.matches){const flower=document.querySelector('footer .flower');let scheduled=false;
 window.addEventListener('scroll',()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;const shift=Math.max(-12,Math.min(12,(innerHeight/2-flower.getBoundingClientRect().top)*.045));flower.style.setProperty('--drift',shift+'px')})},{passive:true})}
