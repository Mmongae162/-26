let saving=false;
let selectedLevel=null,questions=[];
let index=0,answers=[],checkedAnswers=[],finished=false,streak=0,activeOptions=[],activeInput=null;
const $=id=>document.getElementById(id);
let fogHits=0;
// 10초부터 어두워지고 20초에 한 번 등장한다. 채점 전까지 시간 초과로 처리하지 않는다.
const DIM_MS=10000, SCARE_MS=20000;
const clip=$("shriek");
let horror=!window.matchMedia("(prefers-reduced-motion: reduce)").matches, soundOn=true;
let dimTimer,scareTimer,exitTimer,slowSeen=false;
let context=null,buffer=null,source=null;
clip.volume=.45;
function unlockAudio(){
 if(!horror||!soundOn)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 try{
  if(!context&&AC){
   context=new AC();
   fetch(clip.src).then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{});
  }
  if(context&&context.state==="suspended")context.resume().catch(()=>{});
 }catch{}
}
function hush(){
 if(source){try{source.stop()}catch{}source=null}
 clip.pause();
}
function scream(){
 if(!soundOn||!horror||document.hidden)return;
 hush();
 if(context&&context.state==="running"&&buffer){
  const volume=context.createGain();volume.gain.value=.45;
  source=context.createBufferSource();source.buffer=buffer;
  source.connect(volume);volume.connect(context.destination);source.start();return;
 }
 clip.currentTime=0;
 clip.play().catch(()=>{$("musicStatus").textContent="비명이 들리지 않으면 상단에서 비명을 껐다 켜 주세요."});
}
function dismiss(){
 clearTimeout(exitTimer);$("visitor").classList.remove("appear");hush();
}
function haunt(){
 if(!horror||document.hidden)return;
 dismiss();
 const ghost=$("visitor");void ghost.offsetWidth;
 ghost.classList.add("appear");
 exitTimer=setTimeout(()=>ghost.classList.remove("appear"),1650);
 scream();
}
function stopClock(){
 clearTimeout(dimTimer);clearTimeout(scareTimer);
 $("veil").classList.remove("falling");
}
function canHaunt(){
 return !saving&&horror&&!document.hidden&&selectedLevel!==null&&!finished&&!fogHits&&!hasChecked()&&!slowSeen;
}
function armClock(){
 stopClock();
 if(!canHaunt())return;
 dimTimer=setTimeout(()=>{if(canHaunt())$("veil").classList.add("falling")},DIM_MS);
 scareTimer=setTimeout(()=>{
  stopClock();
  if(canHaunt()){slowSeen=true;haunt()}
 },SCARE_MS);
}
function syncToggles(){
 $("motion").textContent="공포 효과 "+(horror?"켜짐":"꺼짐");
 $("motion").setAttribute("aria-pressed",String(horror));
 $("soundToggle").textContent="비명 "+(soundOn&&horror?"켜짐":"꺼짐");
 $("soundToggle").disabled=!horror;
 $("soundToggle").setAttribute("aria-pressed",String(horror&&soundOn));
 $("warning").textContent=horror?"오답을 내거나 20초 동안 채점하지 않으면 귀신이 갑자기 나타나요."+(soundOn?" 비명이 들리니 음량을 낮춰 주세요.":" 비명은 꺼져 있어요."):"귀신, 화면 어두워짐, 비명 효과가 꺼져 있어요.";
}
$("motion").onclick=()=>{horror=!horror;dismiss();syncToggles();unlockAudio();armClock()};
$("soundToggle").onclick=()=>{soundOn=!soundOn;hush();syncToggles();unlockAudio()};
document.addEventListener("visibilitychange",()=>{stopClock();dismiss();if(!document.hidden)armClock()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&selectedLevel){horror=false;stopClock();dismiss();syncToggles()}});
syncToggles();

const misses=()=>checkedAnswers.filter(x=>x===false).length;
function setMisses(level){
 document.body.dataset.misses=String(Math.min(3,level));
 $("missCount").textContent="오답 "+level+"개";
 $("missCount").classList.toggle("critical",level>=3)
}
function gate(label){
 fogHits=label;
 const locked=fogHits>0;
 $("fogGate").classList.toggle("hidden",!locked);
 $("fogGate").classList.toggle("cracked",locked&&label<misses());
 $("fogText").textContent="눈꽃을 눌러 얼음 깨기 · "+fogHits+"회 남음";
 $("options").classList.toggle("sealed",locked);
 $("questionPanel").classList.toggle("sealed",locked);
 $("options").inert=locked;
 if(activeInput)activeInput.disabled=locked;
 activeOptions.forEach(({el})=>el.disabled=locked);
 if(locked)$("checkAnswer").disabled=true;
}
$("fogGate").onclick=()=>{
 if(fogHits<=0||finished||hasChecked())return;
 gate(fogHits-1);
 if(!fogHits){burst();armClock();updateProgress();if(activeInput)activeInput.focus();else activeOptions[0].el.focus({preventScroll:true})}
};
function resetEffects(){
 setMisses(0);fogHits=0;$("freezeBlast").classList.remove("blast");
 stopClock();dismiss();
 $("lastMiss").textContent="";
}
function endRound(lost){
 const points=checkedAnswers.filter(x=>x===true).length;
 $("outcome").textContent=lost?"아쉽게 도전 실패":points===10?"완벽해요! 10문제 모두 정답":"도전 성공!";
 $("lastMiss").textContent=lost&&!checkedAnswers[index]?"10번 문제의 정답은 ‘"+answerText(questions[index],questions[index].a)+"’입니다.":"";
 document.body.dataset.finished=lost?"lost":"won";setMisses(0);if(lost)$("freezeBlast").classList.add("blast");
 $("outcome").focus({preventScroll:true});
}

function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo(0,0)}
function isFilled(i){return answers[i]!==null&&answers[i]!==undefined&&String(answers[i]).trim()!==""}
function hasChecked(){return checkedAnswers[index]!==null&&checkedAnswers[index]!==undefined}
function updateProgress(){
 const count=checkedAnswers.filter(x=>x!==null).length;
 const points=checkedAnswers.filter(x=>x===true).length;
 $("answered").textContent="점수 "+points+" / "+questions.length;
 $("bar").style.width=(count/questions.length*100)+"%";
 $("progressTrack").setAttribute("aria-valuenow",String(count));
 Array.from($("jump").children).forEach((b,i)=>{
  const checked=checkedAnswers[i]!==null;
  b.classList.toggle("step-correct",checkedAnswers[i]===true);
  b.classList.toggle("step-wrong",checkedAnswers[i]===false);
  b.classList.toggle("current",i===index);
  b.textContent=checked?(checkedAnswers[i]?"✓":"×"):(i+1);
  b.setAttribute("aria-label",(i+1)+"번 "+(checked?(checkedAnswers[i]?"정답":"오답"):"미채점"));
 });
 $("checkAnswer").disabled=fogHits>0||!isFilled(index)||hasChecked();
}
function render(){
 const q=questions[index];activeOptions=[];activeInput=null;
 $("progressText").textContent=(index+1)+" / "+questions.length;
 $("type").textContent=q.t;$("difficulty").textContent="정답 1점";$("question").textContent=q.q;
 $("options").replaceChildren();$("jump").replaceChildren();$("effects").replaceChildren();
 $("questionPanel").classList.remove("answer-correct","answer-wrong");
 $("feedback").classList.add("hidden");$("feedback").classList.remove("correct","wrong");
 $("checkAnswer").classList.remove("hidden");$("next").classList.add("hidden");
 questions.forEach((_,i)=>{const b=document.createElement("span");b.className="step";b.textContent=i+1;$("jump").append(b)});
 $("hint").textContent="";
 if(q.t==="주관식"){
  const wrap=document.createElement("div");wrap.className="answer";
  const inp=document.createElement("input");inp.type="text";inp.maxLength=60;inp.autocomplete="off";inp.inputMode="text";inp.placeholder="정답을 입력하세요";inp.setAttribute("aria-label","정답 입력");inp.value=answers[index]??"";
  inp.oninput=()=>{if(!hasChecked()){answers[index]=inp.value;updateProgress()}};
  inp.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229&&!hasChecked()){e.preventDefault();checkCurrent()}};
  activeInput=inp;wrap.append(inp);$("options").append(wrap);
  $("hint").textContent=q.hint||"핵심 정답을 짧게 입력하세요.";
 }else{
  const choices=q.t==="O/X"?["O","X"]:q.o;
  const wrap=document.createElement("div");if(q.t==="O/X")wrap.className="ox";
  choices.forEach((val,i)=>{
   const ans=q.t==="O/X"?val:i;
   const b=document.createElement("button");b.className="option"+(answers[index]===ans?" selected":"");
   b.setAttribute("aria-pressed",String(answers[index]===ans));
   if(q.t==="객관식"){const badge=document.createElement("span");badge.className="badge";badge.textContent=i+1;b.append(badge)}
   const label=document.createElement("span");label.textContent=val;b.append(label);
   b.onclick=()=>{if(hasChecked()||saving)return;answers[index]=ans;activeOptions.forEach(({el,answer})=>{el.classList.toggle("selected",answer===ans);el.setAttribute("aria-pressed",String(answer===ans))});updateProgress()};
   activeOptions.push({el:b,answer:ans});wrap.append(b);
  });
  $("options").append(wrap);
 }
 gate(Math.min(misses(),3));updateProgress();slowSeen=false;armClock();
}
function burst(){
 const layer=$("effects");layer.replaceChildren();
 const colors=["#e6fbff","#9ee8ff","#92ffe0","#ffffff","#b6ddff"];
 for(let i=0;i<20;i++){
  const el=document.createElement("span"),angle=(i/20)*Math.PI*2,radius=90+(i%5)*25;
  el.className="ice-particle";el.textContent=i%3===0?"❄":"✦";
  el.style.setProperty("--dx",Math.round(Math.cos(angle)*radius)+"px");
  el.style.setProperty("--dy",Math.round(Math.sin(angle)*radius)+"px");
  el.style.setProperty("--rot",((i%2?1:-1)*(90+i*7))+"deg");
  el.style.setProperty("--size",(12+(i%4)*5)+"px");
  el.style.setProperty("--c",colors[i%colors.length]);
  el.style.setProperty("--delay",((i%5)*.025)+"s");
  layer.append(el);
 }
}
function reveal(){
 if(fogHits>0||finished||hasChecked()||!isFilled(index))return;
 const q=questions[index],ok=correct(q,answers[index]);
 checkedAnswers[index]=ok;streak=ok?streak+1:0;
 stopClock();dismiss();setMisses(misses());
 if(!ok)haunt();else burst();
 
 activeOptions.forEach(({el,answer})=>{
  el.disabled=true;
  if(answer===q.a)el.classList.add("is-correct");
  else if(answer===answers[index])el.classList.add("is-incorrect");
 });
 if(activeInput){activeInput.disabled=true;activeInput.classList.add(ok?"is-correct":"is-incorrect")}
 $("questionPanel").classList.add(ok?"answer-correct":"answer-wrong");

 $("feedback").classList.add(ok?"correct":"wrong");$("feedback").classList.remove("hidden");
 $("feedbackIcon").textContent=ok?"✓":"×";
 $("feedbackTitle").textContent=ok?"정답입니다! +1점":"오답입니다";
 $("feedbackStreak").textContent=!ok&&index<questions.length-1?"다음 문제에서 눈꽃을 "+Math.min(3,misses())+"번 눌러 얼음을 깨세요.":streak>=2?streak+"연속 정답!":"";
 $("feedbackAnswer").textContent="정답: "+answerText(q,q.a);
 $("feedbackExplain").textContent=q.e;
 $("hint").textContent="";
 $("checkAnswer").classList.add("hidden");$("next").classList.remove("hidden");
 $("next").textContent=index===questions.length-1?"결과 보기 →":"다음 문제 →";
 updateProgress();
 $("feedback").focus({preventScroll:true});
 if(typeof $("feedback").scrollIntoView==="function")$("feedback").scrollIntoView({block:"nearest",behavior:window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}
function advance(){
 if(!hasChecked()||finished||saving)return;
 dismiss();
 if(index===questions.length-1){grade();return}
 index++;render();window.scrollTo(0,0);$("question").focus({preventScroll:true});
}
function grade(){const lost=misses()>3;if(finished||!questions.length||checkedAnswers.some(x=>x===null))return;finished=true;const checks=checkedAnswers.slice();$("score").textContent=checks.filter(Boolean).length+" / "+questions.length;$("summary").textContent="10문제 중 "+checks.filter(Boolean).length+"개 정답 · 성공 기준 7개";$("breakdown").replaceChildren();[...new Set(questions.map(q=>q.t))].forEach(t=>{const ids=questions.map((q,i)=>q.t===t&&checks[i]!==null?i:-1).filter(i=>i>=0);const el=document.createElement("div");el.className="stat";const b=document.createElement("b");b.textContent=ids.length?ids.filter(i=>checks[i]).length+"/"+ids.length:"—";const s=document.createElement("span");s.textContent=t;el.append(b,s);$("breakdown").append(el)});$("review").replaceChildren();questions.forEach((q,i)=>{if(checks[i]===null)return;const el=document.createElement("article");el.className="review";const h=document.createElement("h3");h.className=checks[i]?"good":"bad";h.textContent=(checks[i]?"✓ ":"✕ ")+(i+1)+"번 · "+q.t;el.append(h);for(const s of [q.q,"내 답: "+answerText(q,answers[i]),"정답: "+answerText(q,q.a),"해설: "+q.e]){const p=document.createElement("p");p.textContent=s;p.style.whiteSpace="pre-line";el.append(p)}$("review").append(el)});show("result");endRound(lost);afterResult()}
const song=$("bgMusic"),play=$("playSong");
let fileURL="";
song.volume=.32;
$("chooseSong").onclick=()=>$("audioPick").click();
async function startTrack(){
 try{await song.play();$("musicStatus").textContent=""}
 catch(err){if(err.name!=="AbortError")$("musicStatus").textContent="재생을 누르거나 다른 음원 파일을 선택해 주세요."}
}
$("audioPick").onchange=()=>{
 const f=$("audioPick").files[0];if(!f)return;
 song.pause();if(fileURL)URL.revokeObjectURL(fileURL);
 fileURL=URL.createObjectURL(f);song.src=fileURL;song.loop=true;
 $("chooseSong").textContent="음원 변경";play.classList.remove("hidden");startTrack();
};
song.onplaying=()=>{play.textContent="일시정지";$("musicStatus").textContent=""};
song.onpause=()=>{play.textContent="재생"};
song.onerror=()=>{if(fileURL)$("musicStatus").textContent="이 파일을 재생할 수 없어요. 다른 음원을 선택해 주세요."};
play.onclick=()=>song.paused?startTrack():song.pause();


function drawDuel(c,seconds){
 const pi=Math.PI, tau=2*pi, cos=Math.cos, sin=Math.sin;
 const dot=(x,y,rx,ry,col,a=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=col;c.fill()};
 function line(x,y,u,v,r,col){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineCap='round';c.strokeStyle=col;c.lineWidth=r;c.stroke()}
 function shape(col,s){c.fillStyle=col;c.fill(new Path2D(s))}
 function gradient(y,v,...colors){let g=c.createLinearGradient(0,y,0,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
 const sky=gradient(0,220,'#102447','#255589','#64b0c6','#f4d3b8');
 c.fillStyle=sky;c.fillRect(0,0,800,250);
 let glow=c.createRadialGradient(500,63,8,500,63,130);
 glow.addColorStop(0,'#ffedb477');glow.addColorStop(1,'#ffedb400');dot(500,63,130,130,glow);
 dot(500,63,32,32,'#fff0ce');dot(490,56,8,7,'#fbdeb1');dot(512,73,6,5,'#f5dbad');
 for(let i=1;i<55;i++){let x=i*313%807,y=i*59%128;if(Math.hypot(x-500,y-63)<38)continue;let r=i%6===0?2.4:1;dot(x,y,r*.54,r,'#ffffffbc');if(r>1)dot(x,y,r*1.35,r*.35,'#e7ffff')}
 shape('#567ea5','M0 155 L102 80 165 116 234 52 358 151 432 93 470 111 567 68 710 145 800 101 V250 H0 Z');
 shape('#cde5f1','M166 115 L234 52 304 108 251 84 242 93 227 76 206 98 207 87Z M494 101 L567 68 638 106 587 91 571 96 555 83Z M58 113 L102 80 147 106 111 96 103 101 94 94Z');
 shape('#325e82','M0 124 L74 91 166 167 279 105 353 154 416 131 508 162 652 88 740 144 800 122 V250 H0Z');
 shape('#82abc6','M0 151 Q105 125 219 165 T455 162 T800 147 V245 H0Z');
 function tree(x,y,h,shade){
 c.save();c.translate(x,y);c.scale(h/100,h/100);
 c.fillStyle='#243d59';c.fillRect(-4,-26,8,28);
 for(let i=0;i<3;i++){
 const w=34-i*6,b=-11-i*22;
 c.fillStyle=shade;c.beginPath();c.moveTo(0,b-50);c.lineTo(w,b);c.quadraticCurveTo(0,b+9,-w,b);c.closePath();c.fill();
 c.fillStyle='#d7f0fa';c.beginPath();c.moveTo(0,b-50);c.lineTo(w*.73,b-13);c.lineTo(w*.24,b-21);c.lineTo(-w*.06,b-11);c.lineTo(-w*.32,b-18);c.lineTo(-w*.81,b-10);c.closePath();c.fill()
 }c.restore()}
 for(let i=0;i<41;i++)tree(i*20,163+sin(i)*9,26+(i*7)%28,'#325a77');
 // Little mountain lodge
 c.fillStyle='#5e3640';c.fillRect(344,139,90,41);c.fillRect(411,116,10,28);
 shape('#312f49','M330 148 L360 119 H410 L446 148Z');shape('#edf7ff','M327 143 L356 116 H411 L448 143 443 147 407 124 H361 L334 149Z');
 shape('#9c4a38','M341 148 L364 126 389 148V181H341Z');line(337,148,364,122,8,'#effaff');line(364,122,392,148,8,'#effaff');
 for(let x of [354,399,418]){c.fillStyle='#ffcf76';c.fillRect(x,152,10,13);line(x+5,152,x+5,165,1.7,'#aa6742');line(x,158,x+10,158,1.7,'#aa6742')}
 for(let i=0;i<5;i++)dot(416+i*5,111-i*5,5+i*1.2,3+i,'#edf8ff44');
 shape('#e6f6ff','M0 181 Q126 149 246 178 T487 169 T800 182 V250H0Z');
 shape('#a9d2ec','M0 199 Q140 174 344 204 T800 177V250H0Z');
 for(const [x,y,h] of [[4,189,151],[72,174,97],[115,182,67],[291,179,58],[463,171,43],[546,179,74],[715,176,94],[774,182,148]])tree(x,y,h,'#103d55');
 shape(gradient(185,250,'#fbfeff','#c5e5f7'),'M0 201 Q108 178 239 200 T507 199 T800 203 V250H0Z');
 const phase=(seconds%4.8)/2.4,p=phase%1,left=phase<1;
 function actor(deer){
 const throwing=deer!==left,hit=!throwing&&p>=.76?sin((p-.76)/.24*pi):0;
 const ready=throwing&&p<.24?sin(p/.24*pi):0;
 const lean=throwing?(p<.24?-ready*.15:p<.50?.16*sin((p-.24)/.26*pi):0):-.18*hit;
 c.save();c.translate(deer?615:180,218);c.scale(deer?-1:1,1);
 dot(0,1,68,9,'#90bed978');c.rotate(lean);c.translate(0,1.8*sin(seconds*3+Number(deer)*1.3)+hit*4);
 const wool='#dd4554',mint='#007e89',ink='#193044',brown='#a85b37',tan='#e3a669';
 const bend=throwing?(p<.24?-ready*1.8:p<.49?.5*sin((p-.24)/.25*pi):0):-.35*hit;
 function arm(front){
 c.save();c.translate(front?22:-23,-53);
 if(!front)c.scale(-1,1);c.rotate(front?bend:.82);
 line(0,0,28,-20,deer?15:6,deer?brown:'#744938');
 dot(30,-23,11,12,deer?mint:wool);dot(22,-28,5,6,deer?mint:wool);
 line(20,-11,27,-19,6,'#eaf6ff');
 if(front&&throwing&&p<.24)dot(34,-36,10,10,'#fff');
 c.restore()}
 arm(false);
 if(!deer){
 dot(-1,-32,42,36,'#b2d9ee');dot(1,-35,39,33,'#f5fcff');
 for(const y of [-42,-25,-10])dot(9,y,4.2,4.2,ink);
 dot(1,-88,37,34,'#c1e2f4');dot(3,-90,35,31,'#fbfeff');
 shape(wool,'M-30 -72 Q-6 -61 31 -72 Q41 -67 31 -58 Q2 -47 -32 -61Z');
 line(-17,-60,-29,-33,14,wool);line(-30,-39,-19,-34,4,'#ffb784');line(-28,-45,-17,-40,3,'#ffb784');
 c.save();c.translate(-5,-110);c.rotate(-.13);
 shape('#de4853','M-31 4 Q-32 -36 -3 -36 Q26 -37 34 4Z');line(-31,3,34,3,14,'#aa263b');
 for(let i=-24;i<=23;i+=9)line(i,-1,i,6,3,'#f97870');
 dot(-6,-38,11,11,'#ffffff');c.restore();
 dot(-16,-82,7,4,'#ffc0bb');dot(29,-82,5,4,'#ffc0bb');
 shape('#f68529','M8 -90 Q2 -85 10 -80 L43 -86Z');
 for(let x of [-7,21])dot(x,-93,3.4,hit>.3?1:5,ink);
 for(let i=0;i<5;i++)dot(-2+5*i,-76+sin(i*pi/4)*3,1.9,1.9,ink);
 }else{
 for(let x of [-18,15]){line(x,-29,x,0,15,brown);line(x-2,-1,x+5,-1,13,'#492f36')}
 dot(-32,-28,16,8,'#fff0cf',.28);dot(-2,-38,33,32,brown);dot(8,-35,19,24,'#f2c68a');
 for(let k of [-1,1]){
 c.save();c.scale(k,1);line(19,-110,31,-137,7,'#5a3636');line(31,-137,31,-151,7,'#5a3636');line(28,-130,45,-144,7,'#5a3636');line(24,-122,16,-137,6,'#5a3636');
 dot(35,-108,21,11,brown,-.54);dot(39,-110,12,5,'#ffc3a0',-.54);c.restore()}
 dot(0,-90,39,36,brown);dot(4,-91,36,33,tan);dot(12,-77,26,17,'#ffe1b5');
 dot(17,-83,11,8,'#402c3b');dot(20,-86,3,1.6,'#fff6f1');dot(-18,-80,7,4,'#ef886f');
 for(let x of [-8,24]){dot(x,-96,4,hit>.3?1.3:5.5,ink);if(hit<.3)dot(x+1,-98,1.4,1.4,'#fff')}
 line(13,-69,18,-68,2.2,'#61352d');line(18,-68,22,-71,2.2,'#61352d');
 for(let x of [-10,2,13])dot(x,-113+Math.abs(x)*.17,2.3,3.5,'#fff1c6');
 c.beginPath();c.arc(-1,-92,38,pi,pi*2);c.strokeStyle='#126772';c.lineWidth=6;c.stroke();
 dot(-36,-92,12,17,'#005d71');dot(-38,-92,10,14,'#40cad0');dot(-37,-92,5,8,'#b1f1e1');
 line(-22,-60,22,-57,15,mint);line(-12,-60,-32,-40,13,mint);line(-30,-48,-23,-41,4,'#79e2ce');
 dot(7,-54,7,7,'#ffca56');dot(7,-51,2,2,ink);
 }
 arm(true);c.restore()
 }
 actor(false);actor(true);
 if(p>=.24&&p<.76){
 let t=(p-.24)/.52,x=232+331*t,y=132-101*4*t*(1-t);
 for(let i=4;i>=1;i--){let u=t-i*.016;dot(left?232+331*u:563-331*u,132-101*4*u*(1-u),8-i,8-i,'#edfaff77')}
 dot(left?x:795-x,y,12,12,'#a5d4ed');dot((left?x:795-x)-1,y-2,11,10,'#fff')
 }else if(p>=.76){
 let t=(p-.76)/.24;c.save();c.globalAlpha=1-t;
 for(let i=0;i<17;i++){let a=i*tau/17,r=8+t*(32+i%4*13);dot((left?571:224)+r*cos(a),133+r*sin(a)+t*t*26,6-t*4,6-t*4,'#fff')}c.restore()
 }
 for(let i=0;i<54;i++){let x=(i*73+11*sin(seconds+i)+810)%810,y=(i*113+seconds*(18+i%11))%256;dot(x,y,i%3+1,i%3+1,'#ffffffae')}
}

const arena=$("duel"),ctx=arena.getContext("2d"),reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let still=reduceMotion.matches,lastDraw=-1000,pausedAt=1.15,origin=performance.now(),frozen=false;
function sceneFrame(t){
 const stop=still||document.body.dataset.finished==="lost";
 if(ctx&&(!stop||!frozen)&&t-lastDraw>41&&(!arena.getBoundingClientRect||arena.getBoundingClientRect().bottom>=0)){
   ctx.setTransform(1.5,0,0,1.5,0,0);
   drawDuel(ctx,still?pausedAt:(t-origin)/1000+1.15);
   lastDraw=t;frozen=stop;
 }
 if(!stop)frozen=false;
 requestAnimationFrame(sceneFrame)
}

function updateSnow(){
 document.body.classList.toggle("still",still);
 $("snowMotion").textContent=still?"눈 움직임 켜기":"눈 움직임 끄기";
 $("snowMotion").setAttribute("aria-pressed",String(!still));
 frozen=false;
}
$("snowMotion").onclick=()=>{still=!still;updateSnow()};
updateSnow();requestAnimationFrame(sceneFrame);
const route=document.body.dataset.level;
const storageKey="winter-2026-"+route;
let c, uid, online=false,allowed=false,record=null,busy=false,resetTime;
const visible=(el,yes)=>$(el).classList.toggle("hidden",!yes);
const message=(id,text)=>$(id).textContent=text;
const err=t=>message("joinError",t);
function persist(){if(!isPractice)sessionStorage.setItem(storageKey,JSON.stringify(record))}
function clearRun(){if(!isPractice)sessionStorage.removeItem(storageKey);record=null}
function active(){return !!record&&!!selectedLevel}
function stationStatus(){
 if(isPractice)return;
 if(active()){
  if(!online||!allowed){message("saveStatus",!online?"연결이 끊어졌어요. 복구될 때까지 이 창을 유지하세요.":"노트북 승인이 필요해요.");stopClock()}
  else if(!saving&&!hasChecked()){message("saveStatus","");armClock()}
  return;
 }
 visible("enter",allowed&&!record);
 visible("resume",!!record&&allowed);
 $("join").disabled=busy||!online||!allowed;
 $("resume").disabled=busy||!online||!allowed;
 message("access",!online?"서버에 연결하고 있어요…":!allowed?"관리자 승인 대기 · "+levels[route]+" · 연결 코드 "+uid.slice(-9):record?"진행 중인 도전이 있어요. 이 자리에서 이어서 풀어 주세요.":"연결 완료 · "+levels[route]+" 전용");
}
async function connect(){
 if(isPractice){online=allowed=true;visible("enter",true);message("access","연습 모드 · 명단에 저장되지 않아요.");return}
 if(!configured){message("access","행사 서버 설정 전입니다. 지금은 연습 모드만 이용할 수 있어요.");
 const a=document.createElement('a');a.href="practice.html";a.textContent="연습 모드 열기 →";$("access").append(document.createElement('br'),a);return}
 try{
  c=await fbReady;
  if(c.auth.currentUser&&!c.auth.currentUser.isAnonymous)throw Error();
  uid=(c.auth.currentUser||(await c.A.signInAnonymously(c.auth)).user).uid;
  record=JSON.parse(sessionStorage.getItem(storageKey)||"null");
  if(record&&record.device!==uid){message("access","이전 연결 정보가 달라졌어요. 운영자에게 알려 주세요.");return}
  bindOnline(c,v=>{online=v;stationStatus()});
  const role=c.ref("devices/"+uid),req=c.ref("requests/"+uid);
  const current=(await c.D.get(role)).val();
  if(current&&current!==route){allowed=false;const hint=levels[current]+" 전용 좌석입니다. "+levels[current]+" 페이지를 열어 주세요.";message("access",hint);err(hint);return}
  if(!current)await c.D.set(req,{level:route,at:c.D.serverTimestamp()});
  c.D.onValue(role,s=>{
   allowed=s.val()===route;
   stationStatus();
   if(s.val()&&!allowed)message("access","다른 난이도에 배정된 자리입니다.");
  },()=>err("권한을 확인할 수 없어요. 관리자에게 알려 주세요."));
 }catch{message("access","연결하지 못했어요. 인터넷 연결, 익명 로그인과 서버 설정을 확인해 주세요.")}
}
function serverTime(){return c.D.serverTimestamp()}
function denied(e){return /permission.denied/i.test(String(e.code||e.message||e))}
async function reserve(){
 const path="entries/"+record.id;
 const row={device:uid,level:route,run:record.run,name:record.name,started:serverTime()};
 try{await c.D.set(c.ref(path),row)}
 catch(e){
  if(!denied(e))throw e;
  let prior;
  try{prior=(await c.D.get(c.ref(path+"/run"))).val()}catch{}
  if(prior!==record.run){
   clearRun();stationStatus();err("이미 참여한 학번이거나 좌석 승인이 필요해요. 운영자에게 확인해 주세요.");return false
  }
 }
 delete record.name;record.registered=true;persist();return true
}
function activate(){
 selectedLevel=record.level;questions=questionBanks[selectedLevel];finished=false;streak=0;
 answers=Array(10).fill(null);checkedAnswers=Array(10).fill(null);
 record.saved.forEach((v,i)=>{answers[i]=v;checkedAnswers[i]=correct(questions[i],v);streak=checkedAnswers[i]?streak+1:0});
 index=record.saved.length;resetEffects();setMisses(misses());
 $("enter").reset();visible("enter",false);visible("resume",false);
 message("levelLabel",levels[selectedLevel]+(isPractice?" · 연습":""));
 if(index===10){index=9;grade();return}
 show("quiz");render();
 if(record.pending!==undefined){
  gate(0);answers[index]=record.pending;checkCurrent()
 }
}
async function launch(resume){
 if(busy||!online||!allowed||selectedLevel)return;
 err("");unlockAudio();
 if(!resume){
  const id=$("sid").value.trim(),name=$("pname").value.trim().normalize("NFC").replace(/\s+/g," ");
  if(!validID(id)){err("학번 다섯 자리를 확인해 주세요. 반과 번호는 01부터 시작해요.");return}
  if(!/^[가-힣A-Za-z][가-힣A-Za-z ·'-]{0,23}$/.test(name)){err("이름을 한글 또는 영문으로 정확히 입력해 주세요.");return}
  if(!isPractice&&!confirm(id+" "+name+" · "+levels[route]+"반\n제출 후에는 다른 난이도에 다시 참여할 수 없어요. 시작할까요?"))return;
  record={id,name,level:isPractice?$("choice").value:route,device:uid,saved:[],run:isPractice?"test":crypto.randomUUID()};
 }
 busy=true;
 try{
  persist();stationStatus();
  if(!isPractice&&!record.registered&&!(await reserve()))return;
  activate();
 }catch{err("시작 정보를 저장하지 못했어요. 인터넷 및 브라우저 저장 권한을 확인한 뒤 이어서 풀기를 눌러 주세요.")}
 finally{busy=false;if(!active())stationStatus()}
}
$("sid").oninput=()=>{
 const id=$("sid").value.trim(),[g,b,n]=splitID(id);
 message("school",validID(id)?g+"학년 "+b+"반 "+n+"번":"학년 1자리 · 반 2자리 · 번호 2자리")
};
$("enter").onsubmit=e=>{e.preventDefault();launch(false)};
$("resume").onclick=()=>launch(true);
async function checkCurrent(){
 if(saving||fogHits||finished||hasChecked()||!isFilled(index)||!active())return;
 if(!online||!allowed){message("saveStatus","연결과 승인을 확인하고 채점하기를 다시 눌러 주세요.");return}
 saving=true;stopClock();dismiss();visible("retry",false);$("checkAnswer").disabled=true;
 $("options").inert=true;if(activeInput)activeInput.disabled=true;activeOptions.forEach(({el})=>el.disabled=true);
 const value=answers[index];record.pending=value;
 try{
  if(!isPractice){
   message("saveStatus","답안 저장 중…");persist();
   const path="entries/"+record.id+"/answers/"+index;
   try{await c.D.set(c.ref(path),{run:record.run,value,at:serverTime()})}
   catch(e){
    if(!denied(e))throw e;
    const saved=(await c.D.get(c.ref(path))).val();
    if(!saved||saved.run!==record.run||saved.value!==value)throw e;
   }
  }
  record.saved[index]=value;delete record.pending;persist()
 }catch{
  saving=false;message("saveStatus","저장이 확인되지 않았어요. 창을 닫지 말고 다시 시도해 주세요.");visible("retry",true);return
 }
 saving=false;message("saveStatus",isPractice?"연습 모드":index===9?"10문제 모두 저장 완료":"저장 완료");
 reveal();
 if(index===9)resetTime=setTimeout(()=>{if(!finished)grade()},10000)
}
$("retry").onclick=checkCurrent;
$("checkAnswer").onclick=checkCurrent;
$("next").onclick=advance;
function afterResult(){
 clearTimeout(resetTime);stopClock();clearRun();
 let left=45;
 message("countdown","45초 후 첫 화면으로 돌아갑니다.");
 const id=setInterval(()=>{
  left--;message("countdown",left+"초 후 첫 화면으로 돌아갑니다.");
  if(!left){clearInterval(id);location.reload()}
 },1000);
}
$("newPlayer").onclick=()=>location.reload();
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
connect();
