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
$('.envelope').onclick=()=>{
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
 if(image==='plate'){illustration.classList.add('dinner');illustration.append(element('span','ДМ'))}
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
const sound=$('#sound'), panel=$('#sound-panel'), toggle=$('#sound-toggle');
const track='spotify:track:4kflIGfjdZJW4ot2ioixTB';
let player, wantsMusic=true;
function music(open){
 wantsMusic=open;
 panel.hidden=!open;
 toggle.setAttribute('aria-expanded',String(open));
 toggle.textContent=open?'Скрыть и выключить музыку':'Включить музыку';
 if(!open){player?.pause();return}
 if(player){player.play();return}
 if(w.audio){
   const audio=new Audio(w.audio);
   audio.controls=true; audio.loop=true;
   panel.replaceChildren(audio);
   player={play:()=>audio.play().catch(()=>{}),pause:()=>audio.pause()};
   player.play();return;
 }
 if(document.getElementById('spotify-api'))return;
 const slot=element('div',''), link=element('a','Adele — Someone Like You');
 link.href='https://open.spotify.com/track/4kflIGfjdZJW4ot2ioixTB';link.target='_blank';link.rel='noopener';
 panel.append(slot,link);
 window.onSpotifyIframeApiReady=api=>api.createController(slot,{uri:track,width:'100%',height:80},controller=>{
   player=controller;
   controller.addListener('ready',()=>{if(wantsMusic)controller.play()});
 });
 const script=document.createElement('script');script.id='spotify-api';script.src='https://open.spotify.com/embed/iframe-api/v1';script.async=true;document.head.append(script);
}
toggle.onclick=()=>music(panel.hidden);
$('.envelope').addEventListener('click',()=>{if(wantsMusic)player?.play()});
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');observer.unobserve(e.target)}}));
document.querySelectorAll('figure,.notes article,ol li').forEach(el=>observer.observe(el));
const loader=$('#loader'), progress=loader.querySelector('progress'), started=performance.now();
$('.envelope').disabled=true;
function loadFrame(now){
 const value=Math.min(100,Math.floor((now-started)/(reduced.matches?1:26)));
 progress.value=value;loader.querySelector('strong').textContent=value+'%';
 if(value<100)requestAnimationFrame(loadFrame);
 else setTimeout(()=>{loader.hidden=true;$('.envelope').disabled=false;sound.hidden=false;music(true)},reduced.matches?0:250);
}
requestAnimationFrame(loadFrame);
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(entry.isIntersecting){entry.target.classList.add('visible');reveal.unobserve(entry.target)}
}),{threshold:.04});
document.querySelectorAll('main section:not(.hero)>*, footer>*').forEach(el=>{el.classList.add('appear');reveal.observe(el)});
