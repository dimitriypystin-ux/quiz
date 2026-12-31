const normalize = s=>s.toLowerCase().normalize('NFKC').replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'');
function distance(a,b){
  const grid=Array.from({length:a.length+1},(_,i)=>[i]);
  grid[0]=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    grid[i][j]=Math.min(grid[i-1][j]+1,grid[i][j-1]+1,grid[i-1][j-1]+Number(a[i-1]!==b[j-1]));
    if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])grid[i][j]=Math.min(grid[i][j],grid[i-2][j-2]+1);
  }
  return grid[a.length][b.length];
}
function matches(q,value){
  if(q.options)return value===q.key;
  const a=normalize(value);
  return q.accept.some(x=>{
    const b=normalize(x);
    if(a===b)return true;
    if(/\d/.test(a+b)||b.length<5)return false;
    return distance(a,b)<=(b.length>=9?2:1);
  });
}
const allowedColor = c=>Number.isInteger(c)&&c>=0&&c<12;
class Room{
  constructor(code,emit,round=90000,pause=8000){
    this.code=code;this.emit=emit;this.round=round;this.pause=pause;
    this.players=[];this.stage='lobby';this.index=-1;
    this.updated=Date.now();this.turn=null;this.end=0;
  }
  add(name,color){
    name=String(name||'').trim().normalize('NFKC').replace(/\s+/g,' ');
    if(!/^[\p{L}\p{M}\p{N} ._-]{1,14}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))throw Error('Ник — от 1 до 14 букв или цифр.');
    if(this.stage==='final')throw Error('Игра завершена. Подождите нового старта.');
    if(this.players.length>=12)throw Error('Все 12 мест заняты.');
    if(this.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw Error('Этот ник занят. Придумайте другой.');
    if(!allowedColor(color))color=Array.from({length:12},(_,i)=>i).find(i=>!this.players.some(p=>p.color===i));
    const p={name,color,id:token(),score:0,correct:0,online:true};
    this.players.push(p);return p;
  }
  wait(ms,next){
    clearTimeout(this.timer);this.end=Date.now()+ms;
    this.next=next;this.timer=setTimeout(()=>{this.next=null;next.call(this)},ms);
  }
  question(){
    this.stage='play';this.index++;this.turn=token();
    this.players.forEach(p=>p.result=null);
    this.wait(this.round,this.reveal);this.emit();
  }
  answer(p,turn,v){
    if(this.stage!=='play'||this.turn!==turn||p.result)return;
    const left=this.end-Date.now();if(left<=0)return this.reveal();
    const q=bank[this.index];
    if(q.options?(!Number.isInteger(v)||!q.options[v]):(typeof v!=='string'||v.length>65||!normalize(v)))throw Error('Проверьте ответ.');
    const ok=matches(q,v);
    p.result={ok,points:ok?1000+Math.round(500*Math.min(1,left/this.round)):0,value:q.options?q.options[v]:v.trim()};
    if(this.players.every(x=>x.result))this.reveal();else this.emit();
  }
  reveal(){
    this.stage='reveal';
    this.players.forEach(p=>{if(p.result?.ok){p.score+=p.result.points;p.correct++}});
    this.wait(this.pause,this.index===bank.length-1?this.finish:this.question);this.emit();
  }
  finish(){this.next=null;this.stage='final';this.end=0;this.emit()}
  restart(){
    this.next=null;this.stage='lobby';this.index=-1;this.turn=null;
    this.players=this.players.filter(p=>p.online);
    this.players.forEach(p=>{p.result=null;p.score=0;p.correct=0});
    this.emit();
  }
  snapshot(me){
    const q=bank[this.index],show=this.stage==='reveal';
    const players=this.players.map(({id,name,color,score,correct,online,result})=>({id,name,color,score,correct,online,done:!!result})).sort((a,b)=>b.score-a.score||b.correct-a.correct);
    return {code:this.code,stage:this.stage,players,me:me?.id,index:this.index,total:bank.length,
      now:Date.now(),end:this.end,round:this.round,pause:this.pause,turn:this.turn,
      q:q&&this.stage!=='final'?{topic:q.topic,ask:q.ask,options:q.options,answer:show?q.answer||q.options[q.key]:undefined,fact:show?q.fact:undefined}:undefined,
      result:show?me?.result:undefined};
  }
}

