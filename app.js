'use strict';
const host=document.body.dataset.role==='tv',root=el('root');
document.body.className=host?'tv':'phone';
const icons={
sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
go:'M4 12h16m-7-7 7 7-7 7',users:'M15 21v-2a6 5 0 0 0-12 0v2M9 3a4 4 0 1 0 .01 0M16 4q6 3.5 0 7m2 4q4 1 3 6',
check:'M3 12l6 6L21 5',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
pen:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4'};
const icon=i=>svg('0 0 24 24','<path stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="'+icons[i]+'"/>');
const colors=['#ff8b79','#ffce60','#8ed8ff','#ad99f3','#8dedc4','#ff97cb','#b7d96b','#f4ac79','#6cb6fa','#f9e3b2','#4fd8d4','#dfafff'];
const swatches=['Коралловый','Золотой','Голубой','Сиреневый','Мятный','Розовый','Салатовый','Персиковый','Синий','Ванильный','Бирюзовый','Лавандовый'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const points=v=>v.toLocaleString('ru-RU');
const get=k=>{try{return localStorage.getItem(storagePrefix+k)}catch{}};
const save=(k,v)=>{try{localStorage.setItem(storagePrefix+k,v)}catch{}};
let code=new URLSearchParams(location.search).get('room')||'';
if(!/^\d{4}$/.test(code))code='';
let state,offset=0,last='',chosen=Math.floor(Math.random()*12),manual=false,notice;
let muted=get(host?'quietTV':'quietPhone')?get(host?'quietTV':'quietPhone')==='yes':!host;
const music=new Audio();music.loop=true;music.volume=.28;music.preload='none';music.src=baseURL+'snow.wav';
function soundButton(){
  el('actions').innerHTML='<button class="tool" id="sound" aria-label="'+(muted?'Включить':'Выключить')+' музыку">'+icon(muted?'mute':'sound')+'<span>'+(muted?'Без музыки':'Музыка')+'</span></button>'+(host?'<button class="tool" id="full" aria-label="На весь экран">'+icon('full')+'</button>':'');
  el('sound').onclick=()=>{muted=!muted;save(host?'quietTV':'quietPhone',muted?'yes':'no');soundButton();playMusic()};
  if(host)el('full').onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Используйте полноэкранный режим браузера'));else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else toast('Используйте полноэкранный режим браузера')}catch{}};
}
function playMusic(){
  if(muted)music.pause();
  else music.play().catch(()=>{muted=true;soundButton();toast('Нажмите на динамик, чтобы включить музыку.')});
}
soundButton();
function toast(message){clearTimeout(notice);el('toast').hidden=false;el('toast').textContent=message;notice=setTimeout(()=>el('toast').hidden=true,3800)}
const title=()=>'<h1><i>✦</i> До полуночи <i>✦</i></h1>';
const avatar=p=>'<b class="avatar" style="background:'+colors[p.color]+'">'+esc([...p.name][0].toUpperCase())+'</b>';
const palette=c=>'<div class="palette">'+colors.map((v,i)=>'<button type="button" aria-label="'+swatches[i]+'" aria-pressed="'+(c===i)+'" style="background:'+v+'" data-color="'+i+'">'+(c===i?icon('check'):'')+'</button>').join('')+'</div>';
function joinScreen(){
 document.body.dataset.stage='join';
 root.innerHTML=title()+'<form class="card join" id="join"><h2>Вход в игру</h2><label>Код комнаты<input id="code" value="'+esc(code)+'" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="4 цифры с экрана" required></label><label>Твоё имя<input id="nick" autocomplete="nickname" maxlength="14" placeholder="Например, Мандарин" required></label><label>Цвет игрока</label>'+palette(chosen)+'<button class="primary" id="enter">Присоединиться '+icon('go')+'</button></form>';
 el('join').onsubmit=e=>{
   e.preventDefault();code=el('code').value;
   startPlayer(code,{name:el('nick').value.trim(),color:chosen,manual});
   if(!muted)playMusic();
 };
}
function qr(s,mini=false){
 return '<div class="qr '+(mini?'mini':'')+'"><img alt="QR-код для входа в комнату '+s.code+'" src="'+qrSource(s.code)+'"><div>'+(mini?'':'<strong>Сканируйте камерой</strong>')+'<small>'+esc(baseURL.replace(/^https?:\/\//,'')+'join')+'</small><div class="pin">Код <b>'+s.code+'</b></div></div></div>';
}
function board(players,all=false){
 return '<div class="scores">'+players.slice(0,all?12:5).map((p,i)=>'<div class="row '+(p.id===state.me?'self':'')+'"><em>'+(i+1)+'</em>'+avatar(p)+'<span>'+esc(p.name)+'</span><b>'+points(p.score)+'</b></div>').join('')+'</div>';
}
function lobby(s,me){
 if(!host)return title()+'<section class="card waiting">'+avatar(me)+'<h2>'+esc(me.name)+'</h2><p>Ты в игре! Ждём старта на ТВ.</p><div class="badge">Комната '+s.code+' · Игроков '+s.players.length+'/12</div><small>Можно сменить цвет</small>'+palette(me.color)+'</section>';
 return title()+'<div class="subtitle">12 вопросов <i>✦</i> 90 секунд на ответ <i>✦</i> до 12 игроков</div><div class="lobby">'+qr(s)+'<section class="card guests"><h2>'+icon('users')+' Игроки <b>'+s.players.filter(p=>p.online).length+' / 12</b></h2>'+
 (s.players.length?'<div class="seats">'+s.players.map(p=>'<button data-remove="'+p.id+'" title="Убрать игрока" class="seat '+(!p.online?'gone':'')+'">'+avatar(p)+'<span>'+esc(p.name)+'</span><em>×</em></button>').join('')+'</div>':'<div class="empty">'+gifts+'<strong>Ждём игроков</strong><small>Здесь появятся имена участников</small></div>')+
 '<button id="start" class="primary" '+(!s.players.some(p=>p.online)?'disabled':'')+'>Начать игру '+icon('go')+'</button></section></div>';
}
function answers(q,me){
 if(me?.done)return '<div class="card sent">'+icon('check')+'<h2>Ответ принят</h2><p>Ждём остальных игроков</p></div>';
 if(q.options)return '<div class="options">'+q.options.map((o,i)=>'<button class="opt o'+i+'" '+(host?'disabled':'data-pick="'+i+'"')+'><b>'+'АБВГД'[i]+'</b>'+esc(o)+'</button>').join('')+'</div>';
 return host?'<div class="written">'+icon('pen')+' Напишите ответ на телефоне</div>':'<form id="answer"><input placeholder="Твой ответ" aria-label="Ответ" id="text" maxlength="65" required autocomplete="off"><button class="primary">Ответить '+icon('go')+'</button></form>';
}
function feedback(s){
 const r=s.result;
 return '<div class="reveal"><div class="badge">'+(host?'Правильный ответ':r?.ok?'Верно! +'+points(r.points)+' очков':r?'В этот раз мимо':'Время вышло')+'</div><h2>'+esc(s.q.answer)+'</h2><p>'+esc(s.q.fact)+'</p>'+(r&&!r.ok?'<small>Твой ответ — '+esc(r.value)+'</small>':'')+'<small>'+(s.index===11?'Итоги':'Следующий вопрос')+' через <b id="next"></b> с</small></div>';
}
function game(s,me){
 const reveal=s.stage==='reveal';
 return '<div class="game"><section class="stage"><div class="info"><strong>Вопрос '+(s.index+1)+' из 12</strong>'+(reveal?'':'<time>'+icon('clock')+'<b id="time"></b></time>')+'</div><div class="track"><div id="bar"></div></div>'+
 (reveal?feedback(s):'<div class="topic">'+esc(s.q.topic)+'</div><h2 class="ask">'+esc(s.q.ask)+'</h2>'+answers(s.q,me))+
 '<div class="count"><span id="count"></span>'+(me?'<b>'+points(me.score)+' очков</b>':'')+'</div></section>'+
 (host?'<aside><section class="card"><h3>Лидеры</h3>'+board(s.players)+'</section>'+qr(s,true)+'</aside>':'')+'</div>';
}
function finalScreen(s,me){
 const winners=[1,0,2].filter(i=>s.players[i]);
 return '<div class="finish"><section><div class="topic">Финал · 12 из 12</div><h1>С Новым годом!</h1>'+
 (me?'<p>'+esc(me.name)+', твоё место — '+(s.players.indexOf(me)+1)+' из '+s.players.length+'<br>Верных ответов — '+me.correct+' из 12</p>':'')+
 '<div class="podium">'+winners.map(i=>{const p=s.players[i];return '<div class="place p'+i+'">'+avatar(p)+'<strong>'+esc(p.name)+'</strong><small>'+points(p.score)+'</small><div>'+(i+1)+'</div></div>'}).join('')+'</div>'+
 (host?'<button class="primary" id="again">Играть снова '+icon('go')+'</button>':'')+'</section><section class="card full"><h2>Все результаты</h2>'+board(s.players,true)+'</section></div>';
}
function render(){
 const s=state,me=s.players.find(p=>p.id===s.me);
 if(!host&&!me)return;
 const key=s.stage+s.turn+!!me?.done;
 const signature=JSON.stringify(s.players.map(p=>[p.id,p.name,p.color,p.online,p.score]));
 if(last!==key||((s.stage==='lobby'||s.stage==='final')&&signature!==render.roster)){
   render.roster=signature;
   if(s.stage==='final'&&last!==key)celebrate();
   if(s.stage==='lobby')el('confetti').innerHTML='';
   document.body.dataset.stage=s.stage;
   root.innerHTML=s.stage==='lobby'?lobby(s,me):s.stage==='final'?finalScreen(s,me):game(s,me);
   if(last!==key)window.scrollTo(0,0);
   last=key;
   if(el('answer'))el('answer').onsubmit=e=>{e.preventDefault();send('answer',{value:el('text').value,turn:s.turn})};
   if((s.stage==='play'||s.stage==='reveal')&&music.paused&&!muted)playMusic();
 }
 if(el('count'))el('count').textContent='Ответили · '+s.players.filter(p=>p.done).length+' из '+s.players.length;
 tick();
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='start'){playMusic();send('start');keepAwake()}
 if(b.id==='again'){music.pause();music.currentTime=0;send('again')}
 if(b.dataset.remove){const p=state.players.find(p=>p.id===b.dataset.remove);if(p&&confirm('Убрать из комнаты игрока «'+p.name+'»?'))send('remove',{id:p.id})}
 if(b.dataset.color!==undefined){
   chosen=Number(b.dataset.color);manual=true;
   if(state)send('color',{color:chosen});else b.parentElement.outerHTML=palette(chosen);
 }
 if(b.dataset.pick!==undefined)send('answer',{turn:state.turn,value:Number(b.dataset.pick)});
});
function tick(){
 if(!state||!el('bar'))return;
 const ms=Math.max(0,state.end-Date.now()-offset),n=Math.ceil(ms/1000);
 el('bar').style.width=Math.min(100,100*ms/(state.stage==='play'?state.round:state.pause))+'%';
 if(el('time')){el('time').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');el('time').parentElement.classList.toggle('urgent',n<=10)}
 if(el('next'))el('next').textContent=n;
}
setInterval(tick,150);
boot();
