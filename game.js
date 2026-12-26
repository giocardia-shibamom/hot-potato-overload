"use strict";
(() => {
 const app=document.getElementById("app"), modal=document.getElementById("modal"), fx=document.getElementById("fx"), bgm=document.getElementById("bgm");
 const AVATARS=[
  {name:"Sweet Potato",color:"#d79cff"},{name:"French Fries",color:"#ff82d5"},{name:"Potato Chips",color:"#ffbe77"},{name:"Mashed Potatoes",color:"#75d0ff"},{name:"Boiled Potatoes",color:"#a2bbff"},{name:"Couch Potatoes",color:"#ff95cb"},{name:"Underground Potato",color:"#62e5d8"}
 ];
 const EFFECTS=[
 {label:"+5",weight:23,kind:"add",value:5},{label:"+10",weight:23,kind:"add",value:10},{label:"+20",weight:12,kind:"add",value:20},{label:"−5",weight:11,kind:"add",value:-5},{label:"−10",weight:7,kind:"add",value:-10},{label:"×2",weight:7,kind:"multiply",value:2},{label:"÷2",weight:7,kind:"multiply",value:.5},{label:"+0",weight:6,kind:"add",value:0},{label:"STEAL 10",weight:3,kind:"steal",value:10},{label:"JACKPOT +50",weight:1,kind:"add",value:50}
 ];
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const randomInt=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
 const shuffled=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=randomInt(0,i);[b[i],b[j]]=[b[j],b[i]]}return b};
 const number=n=>Number.isFinite(n)?String(n):"0";
 const signed=n=>n>0?"+"+n:n<0?"−"+Math.abs(n):"+0";
 const $=id=>document.getElementById(id);
 let screen="home",count=2,drafts=Array.from({length:4},(_,i)=>({avatar:i,name:""})),editing=0;
 let teams=[],round=1,active=0,startIndex=0,turns=0,answered=0,roundClosed=false,explosionTurn=0,deck=[],current=null,drawn=0,phase="question",result=null,showAnswer=false,chosen=null,pending=null,exhausted=false,roundNote="",lastRound=null;
 let epoch=0,sound=true,introPlaying=false,introRequest=0,ac=null,dialogLast=null;
 let rollInterval=null;
 const total=QUESTION_BANK.length;
 const face=(i,extra="")=>`<span role="img" aria-label="${esc(AVATARS[i]?.name||"Hot Potato")}" class="face ${extra}" style="--px:${(i%4)*100/3}%;--py:${Math.floor(i/4)*100}%"></span>`;
 const mascot=(stage="HOT") => `<img class="mascot-img" src="${stage==="WARM"?"assets/mascot-warm.webp":"assets/mascot.webp"}" alt="Hot potato mascot" draggable="false">`;
 const teamStyle=t=>`--team:${AVATARS[t.avatar].color}`;
 const btn=(label,action,classes="btn",extra="")=>`<button type="button" class="${classes}" data-action="${action}" ${extra}>${label}</button>`;
 function soundLabel(){return screen==="home"&&sound&&!introPlaying?"♪ PLAY INTRO MUSIC":sound?"♪ SOUND ON":"♪ SOUND OFF"}
 function updateSoundButtons(){document.querySelectorAll('[data-action="sound"]').forEach(b=>{b.setAttribute("aria-pressed",screen==="home"?String(sound&&introPlaying):String(sound));b.textContent=soundLabel()})}
 function toolBar(end=false){
  return `<div class="tools"><button class="tool" data-action="sound" aria-pressed="${screen==="home"?sound&&introPlaying:sound}">${soundLabel()}</button><button class="tool" data-action="fullscreen" aria-label="Toggle fullscreen">⛶ FULLSCREEN</button>${end?btn("END GAME","end","tool end"):""}</div>`
 }
 function topBar(end=false,mid=""){return `<header class="topbar"><div class="wordmark">HOT POTATO: <b>OVERLOAD</b></div>${mid}${toolBar(end)}</header>`}
 function render(){
  if(screen==="home")renderHome();
  else if(screen==="setup")renderSetup();
  else if(screen==="arena")renderArena();
  else renderResult(screen==="final");
 }
 function renderHome(){
  app.innerHTML=`<main class="screen home"><header class="topbar"><span class="eyebrow">Year 4 • Team Game</span>${toolBar()}</header>
    <div class="hero"><div class="hero-copy"><div class="eyebrow">THE CLASSROOM ARCADE</div><h1 class="hero-title">HOT POTATO:<span>OVERLOAD</span></h1><p class="hero-desc">Answer. Score. Pass.<br>How long can your team handle the heat?</p>
    <div class="hero-actions">${btn("START GAME ▸","setup","btn primary big")}${btn("HOW TO PLAY","rules","btn ghost")}</div></div>
    <div class="hero-art"><div class="energy"></div><div class="ring"></div>${mascot()}</div></div>
    <div class="hero-foot"><span><i>2–4</i> teams</span><span><i>7</i> characters</span><span><i>83</i> questions</span><span>Teacher-paced • No timer</span></div></main>`;
 }
 function renderSetup(){
  const used=new Set(drafts.slice(0,count).map(t=>t.avatar));
  app.innerHTML=`<main class="screen setup-screen">${topBar()}<div class="setup-title"><div><div class="eyebrow">Team Select</div><h1 class="section-title">CHOOSE YOUR CREW</h1></div><div class="counts" aria-label="Number of teams">${[2,3,4].map(n=>btn(n+" TEAMS","count","count "+(n===count?"on":""),`data-value="${n}" aria-pressed="${n===count}"`)).join("")}</div></div>
  <div class="setup"><section class="panel roster"><div class="roster-heading"><span>YOUR TEAMS</span><span class="eyebrow">Select a team</span></div><div class="roster-list">${drafts.slice(0,count).map((t,i)=>`<div class="team-slot ${editing===i?"selected":""}" style="${teamStyle(t)}" data-action="edit-team" data-index="${i}" role="group" aria-label="Team ${i+1}">${face(t.avatar)}<div class="slot-name"><label for="team-${i}">Team ${i+1}</label><input id="team-${i}" data-name="${i}" aria-label="Team ${i+1} name" maxlength="28" value="${esc(t.name)}" placeholder="${esc(AVATARS[t.avatar].name)}" autocomplete="off"><small>${esc(AVATARS[t.avatar].name)}</small></div></div>`).join("")}</div>
  ${btn("ENTER ARENA ▸","start","btn primary big")}${btn("← BACK","home","btn ghost")}</section>
  <section class="panel avatar-panel"><div class="roster-heading"><span>CHOOSE AN AVATAR</span><span class="eyebrow" style="color:${AVATARS[drafts[editing].avatar].color}">Team ${editing+1}</span></div><div class="avatar-grid">${AVATARS.map((a,i)=>{const owner=drafts.slice(0,count).findIndex(t=>t.avatar===i),mine=drafts[editing].avatar===i;return `<button type="button" class="avatar-choice ${mine?"chosen":""}" style="--team:${a.color}" data-action="avatar" data-index="${i}" ${used.has(i)&&!mine?"disabled":""} aria-pressed="${mine}">${face(i)}${owner>=0?`<span class="owner">T${owner+1}</span>`:""}<span class="avatar-label">${a.name}</span></button>`}).join("")}</div></section></div></main>`;
 }
 function heatData(){
   const n=teams.length||2,min=n*2;
   // Stages convey rising risk but never reveal the hidden explosion turn.
   let level=Math.min(13,2+Math.floor(turns*11/(min+3)));
   let name=level<6?"WARM":level<10?"HOT":"CRITICAL";
   return {level,name,color:name==="WARM"?"#67e8ff":name==="HOT"?"#ffb45d":"#ff69ca",message:name==="WARM"?"The potato is warming up…":name==="HOT"?"Things are heating up!":"Overload could happen at any time!"};
 }
 function renderArena(){
  let h=heatData();const team=teams[active],q=current;
  if(!q){return}
  let qType=q.options?"Choose the correct answer":q.cat==="A Way with Words"?"Guess the word or expression":"Discuss with your team";
  const resolved=phase==="resolved"||phase==="passing"||phase==="exploding";
  const locked=phase!=="question";
  const answerVisible=showAnswer||resolved||phase==="rolling";
  const cards=teams.map((t,i)=>`<article id="card-${i}" class="team-card ${i===active?"active":""}" style="${teamStyle(t)}" aria-label="${esc(t.name)}, ${number(t.score)} points, ${t.wins} victories">${face(t.avatar)}<div class="team-info"><h3 title="${esc(t.name)}">${esc(t.name)}</h3><small>★ ${t.wins} ${t.wins===1?"win":"wins"}</small>${i===active?'<br><span class="turn-tag">Your turn</span>':""}</div><div class="score">${number(t.score)}<small>PTS</small></div></article>`).join("");
  const options=q.options?`<div class="options" aria-label="Answer choices">${q.options.map((o,i)=>`<button type="button" class="option ${locked?(o===q.a?"good":i===chosen?"bad":"dim"):""}" ${locked?"disabled":""} data-action="option" data-index="${i}"><b>${String.fromCharCode(65+i)}</b><span>${esc(o)}</span></button>`).join("")}</div>`:"";
  let bottom="";
  if(phase==="question"&&!q.options){
    bottom=`${answerVisible?`<div class="answer-box"><span class="eyebrow">Suggested answer</span>${esc(q.a)}</div>`:btn("REVEAL ANSWER","reveal","btn ghost reveal")}
    <div class="actions">${btn("✓ CORRECT","correct","btn correct")}${btn("✕ INCORRECT","wrong","btn wrong")}</div>`;
  } else if(phase==="rolling"){
    bottom=`<div class="turn-result"><div class="effect-copy"><strong>SPINNING…</strong><small>Correct answer! Random score effect unlocked.</small></div></div>`;
  } else if(resolved){
    bottom=`${!q.options?`<div class="answer-box"><span class="eyebrow">Suggested answer</span>${esc(q.a)}</div>`:""}<div class="turn-result" aria-live="polite"><div class="effect-copy" style="--effect-color:${result?.color||"#b9bcf2"}"><strong>${esc(result?.label||"NO CHANGE")}</strong><small>${esc(result?.description||"")}</small></div>${btn(phase==="passing"?"PASSING…":"PASS POTATO ▸","pass","btn primary",phase==="resolved"?"":"disabled")}</div>`;
  } else {bottom=`<p class="arena-caption" style="text-align:left;margin:0">Select the team's answer.</p>`}
  app.innerHTML=`<main class="screen arena">${topBar(true,`<div class="round-badge">ROUND <b>${round}</b></div>`)}<div class="teams" style="--count:${teams.length}">${cards}</div>
   <div class="game-grid"><section class="arena-side ${h.name.toLowerCase()}" style="--heat:${h.color}"><div class="arena-header"><div class="eyebrow">Heat Chamber</div><span class="heat-pill">${h.name}</span></div>
     <div class="arena-potato"><div class="ring"></div><div class="steam"></div>${mascot(h.name)}${phase==="rolling"?'<div class="roulette" aria-live="polite"><small>SCORE ROULETTE</small><div class="roll-value" id="roll-value">+10</div></div>':""}</div>
     <div class="heat-info"><span>HEAT LEVEL</span><span>${h.name}</span></div><div class="heat-meter ${h.name.toLowerCase()}" role="meter" aria-label="Potato heat level" aria-valuemin="0" aria-valuemax="14" aria-valuenow="${h.level}">${Array.from({length:14},(_,i)=>`<span class="heat-segment ${i<h.level?"lit":""}"></span>`).join("")}</div>
     <div class="arena-caption">${h.message}</div></section>
     <section class="panel question-panel"><header class="question-header"><span class="category">${esc(q.cat)}</span><span class="counter">Question ${drawn} / ${total}</span></header><div class="question-content"><span class="ask">${qType}</span><h2 class="qtext ${q.q.length>93?"long":""}">${esc(q.q)}</h2>${options}</div>${bottom}</section></div>
     <footer class="footer-line"><span><b>${esc(team.name)}</b> has the potato.</span><span>${total-drawn} unused questions • No time limit</span></footer></main>`;
 }
 function newRound(){
  if(!deck.length){screen="final";render();return}
  roundClosed=false;turns=0;answered=0;result=null;phase="question";showAnswer=false;chosen=null;pending=null;roundNote="";
  teams.forEach(t=>t.score=0);
  active=startIndex;
  explosionTurn=randomInt(teams.length*2,teams.length*4+2);
  drawQuestion();screen="arena";epoch++;render();
 }
 function drawQuestion(){
  if(!deck.length)return false;
  const item=deck.shift();current={...item,options:item.options?shuffled(item.options):undefined};
  drawn++;phase="question";result=null;chosen=null;showAnswer=false;pending=null;return true;
 }
 function startGame(){
  teams=drafts.slice(0,count).map(t=>({avatar:t.avatar,name:t.name.trim()||AVATARS[t.avatar].name,score:0,wins:0}));
  // Duplicate custom names are allowed; avatars still distinguish all teams.
  deck=shuffled(QUESTION_BANK);drawn=0;round=1;startIndex=0;exhausted=false;lastRound=null;stopMusic();
  newRound();sfx("start");
 }
 function pickEffect(){
  let r=Math.random()*EFFECTS.reduce((s,e)=>s+e.weight,0);
  return EFFECTS.find(e=>(r-=e.weight)<0)||EFFECTS[0];
 }
 function applyEffect(e){
  const t=teams[active],before=t.score;let desc="",color="#70e8ff";
  if(e.kind==="add"){t.score+=e.value;desc=e.value>0?`${t.name} gains ${e.value} points!`:e.value<0?`${t.name} loses ${Math.abs(e.value)} points.`:"No change to the score."}
  else if(e.kind==="multiply"){t.score=Math.round(t.score*e.value);desc=`${number(before)} → ${number(t.score)} points`;}
  else{const others=teams.map((_,i)=>i).filter(i=>i!==active),victim=teams[others[randomInt(0,others.length-1)]];victim.score-=10;t.score+=10;desc=`10 points transferred from ${victim.name}.`}
  if(t.score<before)color="#ff94d2";if(e.value===50)color="#ffdf93";
  return {label:e.label,description:desc,color,delta:t.score-before};
 }
 function resolveAnswer(correct,idx=null){
  if(phase!=="question"||screen!=="arena")return;
  chosen=idx;answered++;
  if(!correct){result={label:"NO CHANGE",description:"Incorrect answer • No points added or lost.",color:"#cab7ff",delta:0};phase="resolved";sfx("wrong");render();return}
  phase="rolling";pending=pickEffect();const token=epoch;render();sfx("correct");
  let spins=0;
  rollInterval=setInterval(()=>{if(epoch!==token||phase!=="rolling"){clearInterval(rollInterval);rollInterval=null;return}const row=$("roll-value");if(row)row.textContent=EFFECTS[randomInt(0,EFFECTS.length-1)].label; if(++spins%2===0)sfx("tick")},105);
  setTimeout(()=>{if(epoch!==token||phase!=="rolling")return;clearInterval(rollInterval);rollInterval=null;settleEffect(true)},1050);
 }
 function settleEffect(animate){
  if(!pending)return;
  const e=pending;pending=null;result=applyEffect(e);phase="resolved";if(animate){render();sfx(e.value===50?"jackpot":result.delta<0?"down":"reward");floatEffect(result.label,result.color);if(e.value===50)confetti(46)}
 }
 function floatEffect(label,color){
   const arena=document.querySelector(".arena-potato");if(!arena)return;
   const el=document.createElement("div");el.className="effect-float";el.textContent=label;el.style.color=color;arena.appendChild(el);setTimeout(()=>el.remove(),1250);
 }
 function passPotato(){
  if(screen!=="arena"||phase!=="resolved")return;
  phase="passing";turns++;const token=epoch;
  if(turns>=explosionTurn){explode();return}
  if(!deck.length){exhausted=true;closeRound("QUESTION BANK COMPLETE",null);return}
  const from=active,to=(active+1)%teams.length;
  render();sfx("pass");fly(from,to);
  setTimeout(()=>{if(epoch!==token||screen!=="arena"||phase!=="passing")return;active=to;drawQuestion();render();if(heatData().name==="CRITICAL")sfx("warning")},530)
 }
 function fly(from,to){
  const a=$("card-"+from),b=$("card-"+to);if(!a||!b)return;
  const A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),size=85;
  const el=document.createElement("img");el.src=heatData().name==="WARM"?"assets/mascot-warm.webp":"assets/mascot.webp";el.alt="";el.style.cssText=`position:fixed;z-index:80;width:${size}px;height:${size}px;object-fit:contain;left:${A.left+A.width/2-size/2}px;top:${A.top+A.height/2-size/2}px;filter:drop-shadow(0 0 14px #fc65d7);`;fx.appendChild(el);
  let dx=B.left+B.width/2-A.left-A.width/2,dy=B.top+B.height/2-A.top-A.height/2;el.animate([{transform:"translate(0,0) scale(.55)"},{transform:`translate(${dx*.5}px,${dy*.5-85}px) scale(1.05) rotate(14deg)`,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(.55) rotate(0deg)`}],{duration:510,easing:"ease-in-out",fill:"forwards"});setTimeout(()=>el.remove(),520);
 }
 function explode(){
   phase="exploding";const t=teams[active];t.score-=10;const holder=t.name;render();sfx("boom");const token=epoch;
   const blast=document.createElement("div");blast.className="explosion-layer";blast.innerHTML='<div class="burst"></div><div class="boom">BOOM!</div>';fx.append(blast);setTimeout(()=>blast.remove(),1050);
   setTimeout(()=>{if(epoch!==token||screen!=="arena")return;closeRound("POTATO OVERLOAD",holder)},1050);
 }
 function winnersBy(key){const max=Math.max(...teams.map(t=>t[key]));return teams.map((t,i)=>t[key]===max?i:-1).filter(i=>i>=0)}
 function recordRound(reason,holder){
  if(roundClosed)return lastRound;
  const winners=winnersBy("score");
  winners.forEach(i=>teams[i].wins++);
  lastRound={winners,reason,holder};roundClosed=true;return lastRound;
 }
 function closeRound(reason,holder){
  epoch++;phase="closed";if(!deck.length)exhausted=true;recordRound(reason,holder);screen="round";render();sfx("win");confetti(55);
 }
 function renderResult(final){
   const winners=final?winnersBy("wins"):lastRound.winners;
   const shown=[...teams.keys()].sort((a,b)=>final?teams[b].wins-teams[a].wins:teams[b].score-teams[a].score);
   const reason=final?"GAME COMPLETE":lastRound.reason;
   const winNames=winners.map(i=>esc(teams[i].name)).join(" & ");
   const anyWins=teams.some(t=>t.wins>0);
   const title=final?(anyWins?(winners.length>1?"CO-CHAMPIONS!":"CHAMPION!"):"GAME OVER"):winners.length>1?"ROUND TIE!":"ROUND WINNER!";
   const sub=final?(anyWins?winNames:"No completed rounds"):(winNames+(lastRound.holder?` • ${esc(lastRound.holder)} lost 10 points`:""));
   app.innerHTML=`<main class="screen results">${topBar(!final)}<div class="results-content"><div class="eyebrow">${reason}${final?"":" • ROUND "+round}</div><div class="result-hero-row"><img class="trophy" src="assets/trophy.webp" alt="" draggable="false"><h1 class="result-hero">${title}</h1></div><p class="result-sub">${sub}</p><div class="podium">${shown.map(i=>{const t=teams[i],winner=winners.includes(i)&&(!final||anyWins);return `<article class="podium-tile ${winner?"winner":""}" style="${teamStyle(t)}"><div class="medal">${winner?"★ WINNER ★":""}</div>${face(t.avatar)}<div class="podium-name">${esc(t.name)}</div><div class="podium-score">${final?t.wins:number(t.score)}</div><small>${final?"ROUND "+(t.wins===1?"VICTORY":"VICTORIES"):"ROUND POINTS"}</small>${!final?`<small>★ ${t.wins} total ${t.wins===1?"victory":"victories"}</small>`:""}</article>`}).join("")}</div>
   <div class="result-actions">${final?btn("PLAY AGAIN ▸","again","btn primary big"):exhausted?btn("FINAL RESULTS ▸","finish","btn primary big"):btn("NEXT ROUND ▸","next","btn primary big")}${final?btn("HOME","home","btn ghost"):btn("END GAME","end","btn ghost")}</div>${exhausted&&!final?'<p class="arena-caption">All 83 questions have been used.</p>':""}</div></main>`;
 }
 function finishGame(){
  if(screen==="final"||!teams.length)return;
  closeModal();epoch++;if(rollInterval){clearInterval(rollInterval);rollInterval=null}
  if(pending)settleEffect(false);
  // If the teacher stops during a round, award that round using its current scores.
  if(screen==="arena"&&answered>0&&!roundClosed)recordRound("TEACHER ENDED ROUND",phase==="exploding"?teams[active].name:null);
  phase="closed";screen="final";render();sfx("win");confetti(75);
 }
 function nextRound(){if(screen!=="round"||exhausted)return;round++;startIndex=(startIndex+1)%teams.length;newRound();sfx("start")}
 function requestEnd(){
  if(screen==="final")return;
  showModal(`<h2>End the game?</h2><p>${screen==="arena"?"The current round will finish with the points earned so far. ":""}The overall champion will be decided by round victories.</p><div class="actions">${btn("KEEP PLAYING","cancel","btn ghost")}${btn("END GAME","finish","btn primary")}</div>`)
 }
 function showRules(){
  showModal(`<h2>HOW TO PLAY</h2><ol class="rules"><li>Choose 2–4 teams and a potato avatar.</li><li>Answer the question on your team's turn. A correct answer unlocks a random score effect. An incorrect answer leaves your score unchanged.</li><li>Pass the potato. It gets hotter each turn!</li><li>When it explodes, the team holding it loses 10 points. The highest score wins the round.</li><li>Play another round or end the game whenever you like. Round victories determine the overall champion.</li></ol>${btn("LET'S PLAY","cancel","btn primary")}`)
 }
 function showModal(content){dialogLast=document.activeElement;modal.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="Game dialog">${content}</div>`;modal.hidden=false;modal.querySelector("button")?.focus()}
 function closeModal(){modal.hidden=true;modal.innerHTML="";if(dialogLast?.isConnected)dialogLast.focus();dialogLast=null}
 function confetti(n){const colors=["#58e5ff","#ff52ce","#a58bff","#ffc77e","#fff"];for(let i=0;i<n;i++){let e=document.createElement("i");e.className="confetti";e.style.cssText=`left:${Math.random()*100}%;--color:${colors[randomInt(0,colors.length-1)]};--duration:${1.6+Math.random()*2.1}s;--delay:${Math.random()*.8}s;--dx:${randomInt(-140,140)}px`;fx.append(e);setTimeout(()=>e.remove(),4700)}}
 function startMusic(){
  if(!sound||screen!=="home")return;
  const token=++introRequest;
  bgm.volume=.16;
  bgm.play().then(()=>{
   if(token!==introRequest)return;
   if(!sound||screen!=="home"){bgm.pause();return}
   introPlaying=true;updateSoundButtons()
  }).catch(()=>{if(token===introRequest){introPlaying=false;updateSoundButtons()}});
 }
 function stopMusic(){introRequest++;introPlaying=false;bgm.pause();try{bgm.currentTime=0}catch{}updateSoundButtons()}
 function audioContext(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume().catch(()=>{});return ac}catch{return null}}
 function tone(freq,end,dur,vol=.045,kind="sine",delay=0){if(!sound)return;const ctx=audioContext();if(!ctx)return;let t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=kind;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,end),t+dur);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dur+.02)}
 function noise(dur,vol,filter){if(!sound)return;const ctx=audioContext();if(!ctx)return;const len=ctx.sampleRate*dur|0,b=ctx.createBuffer(1,len,ctx.sampleRate),data=b.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);let n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();n.buffer=b;f.type="lowpass";f.frequency.value=filter;g.gain.value=vol;n.connect(f).connect(g).connect(ctx.destination);n.start()}
 function sfx(type){if(!sound)return;switch(type){
  case"start":tone(330,655,.2,.045,"triangle");break;
  case"click":tone(480,320,.08,.025,"sine");break;
  case"correct":tone(480,780,.19,.05,"triangle");break;
  case"wrong":tone(220,130,.25,.045,"triangle");break;
  case"tick":tone(620,400,.055,.022,"square");break;
  case"reward":tone(550,1000,.24,.05,"triangle");break;
  case"down":tone(420,125,.33,.05,"triangle");break;
  case"pass":noise(.27,.055,2200);tone(600,1140,.15,.025,"sine");break;
  case"warning":tone(450,650,.18,.035,"triangle");tone(450,650,.18,.035,"triangle",.3);break;
  case"jackpot":tone(520,1350,.55,.065,"triangle");noise(.23,.045,3500);break;
  case"boom":noise(.85,.19,800);tone(100,34,.6,.10,"sine");break;
  case"win":tone(550,960,.45,.055,"triangle");noise(.45,.035,4500);break;
 }}
 app.addEventListener("input",e=>{const n=e.target.dataset.name;if(n!==undefined)drafts[Number(n)].name=e.target.value});
 app.addEventListener("focusin",e=>{if(e.target.dataset.name!==undefined&&screen==="setup"){editing=Number(e.target.dataset.name);document.querySelectorAll(".team-slot").forEach((el,i)=>el.classList.toggle("selected",i===editing));const label=document.querySelector(".avatar-panel .eyebrow");if(label){label.textContent="Team "+(editing+1);label.style.color=AVATARS[drafts[editing].avatar].color}
  // Update avatar availability without re-rendering the text input or moving its cursor.
  document.querySelectorAll(".avatar-choice").forEach(el=>{const idx=+el.dataset.index,owner=drafts.slice(0,count).findIndex(t=>t.avatar===idx),mine=drafts[editing].avatar===idx;el.disabled=owner>=0&&!mine;el.classList.toggle("chosen",mine);el.setAttribute("aria-pressed",mine)})
 }});
 document.addEventListener("click",e=>{
  const control=e.target.closest("[data-action]");if(!control||control.disabled||e.target.tagName==="INPUT")return;
  const action=control.dataset.action,idx=Number(control.dataset.index);
  if(action==="sound"){if(screen==="home"&&sound&&!introPlaying){startMusic();return}sound=!sound;if(sound){if(screen==="home")startMusic();sfx("click")}else stopMusic();updateSoundButtons();return}
  if(action==="fullscreen"){try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}return}
  if(action==="end"){requestEnd();return}if(action==="finish"){finishGame();return}if(action==="cancel"){closeModal();return}if(action==="rules"){showRules();return}
  if(action==="setup"){screen="setup";stopMusic();editing=0;render();sfx("click");return}
  if(action==="home"){epoch++;screen="home";stopMusic();render();startMusic();return}
  if(action==="again"){epoch++;screen="setup";stopMusic();editing=0;render();return}
  if(action==="count"){count=Number(control.dataset.value);editing=Math.min(editing,count-1);
   // Ensure that any newly revealed slots use distinct avatars.
   const taken=new Set();for(let i=0;i<count;i++){if(taken.has(drafts[i].avatar))drafts[i].avatar=AVATARS.findIndex((_,j)=>!taken.has(j));taken.add(drafts[i].avatar)}render();sfx("click");return}
  if(action==="edit-team"){editing=idx;render();sfx("click");return}
  if(action==="avatar"){if(!drafts.slice(0,count).some((t,i)=>i!==editing&&t.avatar===idx)){drafts[editing].avatar=idx;render();sfx("click")}return}
  if(action==="start"){startGame();return}
  if(action==="reveal"&&phase==="question"){showAnswer=true;render();sfx("click");return}
  if(action==="correct"){resolveAnswer(true);return}if(action==="wrong"){resolveAnswer(false);return}
  if(action==="option"&&phase==="question"){resolveAnswer(current.options[idx]===current.a,idx);return}
  if(action==="pass"){passPotato();return}if(action==="next"){nextRound()}
 });
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden){closeModal();return}if(e.key==="Tab"&&!modal.hidden){let f=[...modal.querySelectorAll("button:not(:disabled)")];if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}}});
 render();
 startMusic();
})();
