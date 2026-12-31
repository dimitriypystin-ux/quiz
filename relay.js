'use strict';
// Supabase Realtime protocol 1.0.0. The TV owns the existing Room engine.
// Discovery via the REST Broadcast endpoint. A separate random WebSocket
// topic for each player carries their actions and filtered snapshots.
const baseURL=new URL(document.body.dataset.role==='tv'?'./':'../',location.href).href;
const storagePrefix='midnight.v2.'+baseURL+'.';
const cloud=window.QUIZ_CLOUD||{};
const endpoint=String(cloud.url||'').trim().replace(/\/+$/,'');
const publicKey=String(cloud.key||'').trim();
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
const valid=id=>typeof id==='string'&&/^[a-f0-9]{36}$/.test(id);
const door=c=>'midnight-v2-room-'+c;
const link=id=>'midnight-v2-peer-'+id;
let cachedQR,qrRoom,relay,room,peer,profile,waitingSince,heard=0,pending=null;
let active=false,flushTimer=0,sinceFlush=0,attempt=0,runId,announceTimer,onlineSince=0;
function qrSource(c){
  if(qrRoom===c)return cachedQR;
  const q=new QRCode(0,0);q.addData(baseURL+'join?room='+c);q.make();
  const n=q.getModuleCount();let path='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
  qrRoom=c;
  cachedQR='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#072827" d="'+path+'"/></svg>');
  return cachedQR;
}
function statusLine(s=''){el('status').hidden=!s;el('status').textContent=s}
function help(title,body){
 root.innerHTML='<section class="card notice"><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><button class="primary" id="retry">Повторить</button></section>';
 el('retry').onclick=()=>location.reload();
}
async function keepAwake(){try{if(host&&navigator.wakeLock&&!document.hidden)await navigator.wakeLock.request('screen')}catch{}}
class Realtime{
 constructor(onReady,onData){
  this.onReady=onReady;this.onData=onData;this.wanted=new Set();this.seq=0;this.retries=0;this.open();
 }
 open(){
  if(this.closed)return;
  this.channels=new Map();this.pulse=null;
  const ws=this.ws=new WebSocket(endpoint.replace(/^https:/,'wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(publicKey)+'&vsn=1.0.0');
  this.watch=setTimeout(()=>this.fail(ws),12000);
  ws.onopen=()=>{
    if(ws!==this.ws)return;
    for(const t of this.wanted)this.subscribe(t);
    this.beat=setInterval(()=>{
      if(this.pulse)return this.fail(ws);
      this.pulse=this.push('phoenix','heartbeat',{});
    },18000);
  };
  ws.onmessage=e=>{
   if(ws!==this.ws)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.topic==='phoenix'&&m.ref===this.pulse){this.pulse=null;return}
   if(!m.topic?.startsWith('realtime:'))return;
   const name=m.topic.slice(9),ch=this.channels.get(name);
   if(!ch)return;
   if(m.event==='phx_reply'&&m.ref===ch.ref){
     if(m.payload?.status!=='ok')return this.fail(ws);
     ch.ready=true;clearTimeout(this.watch);this.retries=0;this.onReady(name);return;
   }
   if(['phx_error','phx_close'].includes(m.event)||m.event==='system'&&m.payload?.status==='error')return this.fail(ws);
   if(m.event==='broadcast'&&m.payload?.event==='quiz'&&ch.ready&&m.payload.payload&&typeof m.payload.payload==='object')this.onData(name,m.payload.payload);
  };
  ws.onerror=ws.onclose=()=>this.fail(ws);
 }
 push(topic,event,payload,join){
  if(this.ws?.readyState!==1)return null;
  const ref=String(++this.seq);
  this.ws.send(JSON.stringify({topic,event,payload,ref,join_ref:event==='phx_join'?ref:join||null}));return ref;
 }
 subscribe(name){
  this.wanted.add(name);
  if(this.ws?.readyState!==1||this.channels.has(name))return;
  const config={broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:false};
  const ref=this.push('realtime:'+name,'phx_join',{config});
  this.channels.set(name,{ref,ready:false});
 }
 leave(name){
  const ch=this.channels.get(name);if(ch)this.push('realtime:'+name,'phx_leave',{},ch.ref);
  this.channels.delete(name);this.wanted.delete(name);
 }
 ready(name){return this.ws?.readyState===1&&this.channels.get(name)?.ready}
 post(name,payload){
  if(!this.ready(name))return false;
  return !!this.push('realtime:'+name,'broadcast',{type:'broadcast',event:'quiz',payload},this.channels.get(name).ref);
 }
 stop(){
  this.closed=true;clearInterval(this.beat);clearTimeout(this.watch);clearTimeout(this.retry);
  const old=this.ws;this.ws=null;old?.close();
 }
 fail(ws){
  if(this.closed||!ws||ws!==this.ws)return;
  this.ws=null;ws.close();clearInterval(this.beat);clearTimeout(this.watch);
  this.retries++;
  statusLine(this.retries>2?'Нет связи с Supabase. Проверьте интернет, адрес проекта, ключ и доступ к публичным каналам.':'Восстанавливаем связь…');
  this.retry=setTimeout(()=>this.open(),Math.min(8000,this.retries*1300));
 }
}
function checkpoint(){
 const {code,players,stage,index,turn,end}=room;
 try{sessionStorage.setItem(storagePrefix+'room',JSON.stringify({code,players,stage,index,turn,end,saved:Date.now()}))}catch{}
}
function loadRoom(){
 let data;
 try{data=JSON.parse(sessionStorage.getItem(storagePrefix+'room'))}catch{}
 if(!data||Date.now()-data.saved>7200000||!/^\d{4}$/.test(data.code)||!Array.isArray(data.players))return;
 const r=new Room(data.code,publish);
 Object.assign(r,data);
 if(r.stage==='play'||r.stage==='reveal'){
  const fn=r.stage==='play'?r.reveal:r.index===bank.length-1?r.finish:r.question;
  r.wait(Math.max(0,r.end-Date.now()),fn);
 }
 return r;
}
function flush(){
 flushTimer=0;sinceFlush=Date.now();
 for(const p of room.players)if(p.online)relay.post(link(p.peer),{type:'state',s:room.snapshot(p)});
}
function publish(){
 if(!room)return;
 checkpoint();state=room.snapshot();offset=0;
 if(active)render();
 if(publish.stage!==room.stage){
   publish.stage=room.stage;clearTimeout(flushTimer);flush();
 }else if(!flushTimer)flushTimer=setTimeout(flush,Math.max(0,510-(Date.now()-sinceFlush)));
}
function freshCode(){
 return String(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000);
}
function startTV(){
 runId=token();room=loadRoom();code=room?.code||freshCode();
 relay=new Realtime(name=>{
  if(name===door(code)){
    if(active){statusLine();publish();return}
    relay.post(name,{type:'probe',id:runId});clearTimeout(announceTimer);
    announceTimer=setTimeout(()=>{
      if(!relay.ready(door(code)))return;
      room=room||new Room(code,publish);active=true;statusLine();publish();
      for(const p of room.players)if(valid(p.peer))relay.subscribe(link(p.peer));
    },850);
  }else if(name.startsWith('midnight-v2-peer-'))relay.post(name,{type:'ready'});
 },tvData);
 relay.subscribe(door(code));
}
const handshakes=new Map();
function tvData(name,d){
 if(name===door(code)){
  if(d.type==='probe'&&d.id!==runId&&valid(d.id)&&(active||runId<d.id)){
   relay.post(name,{type:'busy',for:d.id});return;
  }
  if(d.type==='busy'&&d.for===runId&&!active){
    clearTimeout(announceTimer);relay.leave(name);code=freshCode();if(room)room.code=code;relay.subscribe(door(code));return;
  }
  if(!active||d.type!=='knock'||!valid(d.id))return;
  const t=link(d.id);
  if(relay.ready(t)){relay.post(t,{type:'ready'});return}
  if(handshakes.size>18)return;
  handshakes.set(t,Date.now());relay.subscribe(t);return;
 }
 if(!room||!active)return;
 const id=name.slice('midnight-v2-peer-'.length);
 if(!valid(id))return;
 let p=room.players.find(x=>x.peer===id);
 try{
  if(d.action==='join'){
   if(!p){
     const color=d.manual||!room.players.some(x=>x.color===d.color)?d.color:undefined;
     p=room.add(d.name,color);p.peer=id;
   }
   handshakes.delete(name);p.seen=Date.now();p.online=true;publish();return;
  }
  if(!p)return;
  p.seen=Date.now();
  if(!p.online){p.online=true;publish()}
  if(d.action==='answer'){
    if(p.result||d.turn!==room.turn||room.stage!=='play')return relay.post(name,{type:'state',s:room.snapshot(p)});
    room.answer(p,d.turn,d.value);
  }else if(d.action==='sync')relay.post(name,{type:'state',s:room.snapshot(p)});
  else if(d.action==='color'&&room.stage==='lobby'&&allowedColor(d.color)){p.color=d.color;publish()}
 }catch(e){relay.post(name,{type:'error',message:e.message})}
}
function hostAction(action,data){
 if(!active||!relay.ready(door(code))){toast('Подождите восстановления связи.');return false}
 if(action==='start'&&room.stage==='lobby'&&room.players.some(p=>p.online)){
   room.players=room.players.filter(p=>{if(!p.online)relay.leave(link(p.peer));return p.online});room.question();
 }else if(action==='again'&&room.stage==='final'){
   for(const p of room.players)if(!p.online)relay.leave(link(p.peer));room.restart();
 }
 else if(action==='remove'&&room.stage==='lobby'){
   const p=room.players.find(x=>x.id===data.id);
   if(p){const t=link(p.peer);relay.post(t,{type:'removed'});relay.leave(t);room.players=room.players.filter(x=>x!==p);publish()}
 }
 return true;
}
async function knock(){
 const gen=attempt;
 try{
  const res=await fetch(endpoint+'/realtime/v1/api/broadcast',{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json'},
    body:JSON.stringify({messages:[{topic:door(code),event:'quiz',payload:{type:'knock',id:peer},private:false}]})});
  if(!res.ok&&gen===attempt)statusLine('Supabase не принял запрос. Проверьте настройки проекта.');
 }catch{if(gen===attempt)statusLine('Проверяем соединение…')}
}
function startPlayer(c,info){
 relay?.stop();attempt++;code=c;profile=info;
 peer=valid(info.peer)?info.peer:token();
 waitingSince=Date.now();heard=0;onlineSince=0;
 if(el('enter'))el('enter').disabled=true;
 statusLine('Подключаемся к комнате '+code+'…');
 relay=new Realtime(()=>{onlineSince=Date.now();knock()},playerData);
 relay.subscribe(link(peer));
}
function backToForm(message){
 attempt++;relay?.stop();relay=null;statusLine();state=null;last='';pending=null;waitingSince=0;
 save('player.'+code,'');joinScreen();el('nick').value=profile?.name||'';toast(message);
}
function playerData(name,d){
 if(name!==link(peer))return;
 if(d.type==='ready'){
   relay.post(name,{action:'join',name:profile.name,color:profile.color,manual:profile.manual});return;
 }
 if(d.type==='removed')return backToForm('Ведущий освободил место.');
 if(d.type==='error'){
   pending=null;
   if(!state)return backToForm(String(d.message));
   toast(String(d.message));return;
 }
 if(d.type!=='state'||!Array.isArray(d.s?.players)||d.s.code!==code)return;
 if(!['play','reveal','lobby','final'].includes(d.s.stage)||!Number.isInteger(d.s.index)||d.s.players.length>12||
    d.s.players.some(p=>!p||!valid(p.id)||typeof p.name!=='string'||!Number.isInteger(p.score)||!Number.isInteger(p.correct)))return;
 const s=d.s,p=s.players.find(x=>x.id===s.me);
 if(!p)return;
 heard=Date.now();waitingSince=0;statusLine();
 if(!state){
  history.replaceState(null,'',baseURL+'join/?room='+code);
  save('player.'+code,JSON.stringify({...profile,peer,at:heard}));
 }
 state=s;offset=s.now-heard;
 if(p.done||pending?.turn!==s.turn||s.stage!=='play')pending=null;
 render();
}
function send(action,data={}){
 if(host)return hostAction(action,data);
 if(!relay?.ready(link(peer))){toast('Нет связи. Повторите после подключения.');return false}
 if(action==='answer'){
  if(pending)return false;
  pending={action,...data};statusLine('Отправляем ответ…');
 }
 return relay.post(link(peer),{action,...data});
}
function boot(){
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(endpoint)||!/^sb_publishable_[\w-]{12,}$/.test(publicKey)){
  help('Подключите Supabase','На компьютере откройте SETUP.html из архива, заполните два поля и загрузите содержимое полученной папки на GitHub Pages.');return;
 }
 if(location.protocol==='file:'){help('Откройте ссылку GitHub Pages','Страницы игры нужно загрузить в репозиторий. Для настройки откройте SETUP.html.');return}
 if(host)startTV();
 else{
  let saved;try{saved=JSON.parse(get('player.'+code))}catch{}
  if(code&&saved&&Date.now()-saved.at<7200000)startPlayer(code,saved);else joinScreen();
 }
 setInterval(()=>{
  if(!relay)return;
  const now=Date.now();
  if(host){
   if(!active)return;
   for(const [t,at] of handshakes)if(now-at>15000){relay.leave(t);handshakes.delete(t)}
   let change=false;
   for(const p of room.players)if(p.online&&now-p.seen>40000){p.online=false;change=true}
   if(change)publish();
   if(room.next&&now>=room.end){clearTimeout(room.timer);const next=room.next;room.next=null;next.call(room)}
  }else{
   if(waitingSince&&now-waitingSince>14500)return backToForm('Комната не отвечает. Проверьте код и оставьте страницу ТВ открытой.');
   if(!relay.ready(link(peer)))return;
   if(pending)relay.post(link(peer),pending);
   if((!heard||now-heard>17000)&&now-onlineSince>4000){
     onlineSince=now;knock();if(heard)statusLine('Ждём связь с телевизором…');
   }
  }
 },1600);
 setInterval(()=>{if(!host&&relay&&state)relay.post(link(peer),{action:'sync'})},11000);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  if(host)keepAwake();
  if(!relay)return;
  if(!host&&relay.ready(link(peer)))knock();
  if(relay.ws&&relay.ws.readyState>1)relay.fail(relay.ws);
 });
 window.addEventListener('online',()=>{if(relay?.ws)relay.fail(relay.ws)});
}

