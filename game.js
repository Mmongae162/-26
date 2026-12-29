let selectedLevel=null,questions=[],index=0,answers=[],finished=false,activeOptions=[],activeInput=null;
const visible=(id,v)=>$(id).classList.toggle("hidden",!v),message=(id,t)=>$(id).textContent=t;
const saving=false;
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
 return !saving&&horror&&!document.hidden&&selectedLevel!==null&&!finished&&!slowSeen;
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
 $("warning").textContent=horror?"한 문제에서 20초가 지나거나 최종 점수가 7점 미만이면 귀신이 갑자기 나타나요."+(soundOn?" 비명이 들리니 음량을 낮춰 주세요.":" 비명은 꺼져 있어요."):"귀신, 화면 어두워짐, 비명 효과가 꺼져 있어요.";
}
$("motion").onclick=()=>{horror=!horror;dismiss();syncToggles();unlockAudio();armClock()};
$("soundToggle").onclick=()=>{soundOn=!soundOn;hush();syncToggles();unlockAudio()};
document.addEventListener("visibilitychange",()=>{stopClock();dismiss();if(!document.hidden)armClock()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&selectedLevel){horror=false;stopClock();dismiss();syncToggles()}});
syncToggles();

function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo(0,0)}
function isFilled(i){return answers[i]!==null&&answers[i]!==undefined&&String(answers[i]).trim()!==""}

function updateProgress(){
 const count=answers.filter((_,i)=>isFilled(i)).length;
 message("answered",count+" / 10 작성");
 $("bar").style.width=count*10+"%";$("progressTrack").setAttribute("aria-valuenow",count);
 Array.from($("jump").children).forEach((b,i)=>{
  b.classList.toggle("done",isFilled(i));b.classList.toggle("current",index===i);
  b.setAttribute("aria-label",(i+1)+"번 "+(isFilled(i)?"작성 완료":"미작성"));
  b.setAttribute("aria-current",i===index?"step":"false")
 });
 $("prev").disabled=index===0;
 $("next").disabled=!isFilled(index);
 message("next",index===9?(count===10?"10문제 제출하고 점수 보기":"미작성 문제로 이동"):"다음 문제 →");
 remember()
}
function render(){
 const q=questions[index];activeOptions=[];activeInput=null;
 message("progressText",(index+1)+" / 10");message("type",q.t);message("difficulty",levels[selectedLevel]+" · 제출 후 채점");message("question",q.q);
 $("options").replaceChildren();$("jump").replaceChildren();
 questions.forEach((_,i)=>{const b=document.createElement("button");b.type="button";b.textContent=i+1;b.onclick=()=>move(i);$("jump").append(b)});
 $("hint").textContent="";
 if(q.t==="주관식"){
  const wrap=document.createElement("div");wrap.className="answer";
  const inp=document.createElement("input");inp.type="text";inp.maxLength=60;inp.autocomplete="off";inp.inputMode="text";inp.placeholder="정답을 입력하세요";inp.setAttribute("aria-label","정답 입력");inp.value=answers[index]??"";
  inp.oninput=()=>{if(!finished){answers[index]=inp.value;updateProgress()}};
  inp.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229&&!finished){e.preventDefault();advance()}};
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
   b.onclick=()=>{if(finished)return;answers[index]=ans;activeOptions.forEach(({el,answer})=>{el.classList.toggle("selected",answer===ans);el.setAttribute("aria-pressed",String(answer===ans))});updateProgress()};
   activeOptions.push({el:b,answer:ans});wrap.append(b);
  });
  $("options").append(wrap);
 }

 updateProgress();slowSeen=false;armClock()
}
function move(i){
 if(finished||i<0||i>=10||index===i)return;
 stopClock();dismiss();index=i;render();$("question").focus({preventScroll:true});$("quiz").scrollIntoView({block:"start"})
}
function advance(){
 if(finished||!isFilled(index))return;
 if(index<9){move(index+1);return}
 const missing=questions.findIndex((_,i)=>!isFilled(i));
 if(missing>=0){move(missing);return}
 stopClock();dismiss();
 if(!confirm("10문제를 모두 제출할까요? 제출 후에는 답을 바꿀 수 없어요.")){armClock();return}
 const score=questions.reduce((count,q,i)=>count+Number(correct(q,answers[i])),0);
 finalScore(score);sendScore()
}
function finalScore(score){
 final=score;finished=true;stopClock();dismiss();answers=[];activeOptions=[];activeInput=null;
 $("options").replaceChildren();$("jump").replaceChildren();message("question","");remember();show("result");
 message("outcome",score===10?"완벽해요!":score>=7?"도전 성공!":"아쉽게 도전 실패");
 message("score",score+" / 10");message("summary",levels[route]+" · 7개 이상 정답이면 성공");
 message("delivery","점수 전송 대기 중");$("newPlayer").disabled=true;
 document.body.dataset.finished=score>=7?"won":"lost";
 if(score<7){$("freezeBlast").classList.add("blast");haunt()}
 $("outcome").focus({preventScroll:true});
}
$("prev").onclick=()=>move(index-1);$("next").onclick=advance;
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


