"use strict";
const B=Booth,route=document.body.dataset.level,cache="winter-v4/"+route;
let seat,room,device,pin,wire,localLink,peerLink,manualLink,salt,run,final,submitted=false,pending=null;
let connected=false,attempt=0,watch,lastBeat=0,countdown,busy=false;
const err=t=>message("joinError",t);
const access=t=>message("access",t);
const cleanCode=t=>t.toUpperCase().replace(/[\s-]+/g,"");
const session=()=>{try{return JSON.parse(sessionStorage.getItem(cache)||"{}")}catch{return {}}};
const saved=session();
device=saved.device||B.uuid();seat=saved.seat||Number($("seat").value);room=saved.room||"";
run=saved.run||null;final=saved.final??null;
$("seat").value=String(seat);$("code").value=room;
function remember(){
 const entry={device,seat,room,run,final};
 if(run&&final===null&&answers.length===10){entry.answers=answers;entry.index=index}
 try{sessionStorage.setItem(cache,JSON.stringify(entry))}catch{}
}
function send(m){if(wire)try{wire.send(m)}catch{lost()}}
function sendScore(){
 if(final===null||submitted||!run)return;
 if(!connected){message("delivery","연결이 복구되면 최종 점수를 전송해요.");return}
 send({type:"finish",run,score:final})
}
function receiveReceipt(m){
 if(m.run!==run||submitted||final===null)return;
 if(!m.ok){message("delivery","점수를 전송하지 못했어요. 운영자에게 이 화면을 보여 주세요.");return}
 submitted=true;message("delivery","운영자에게 점수 전송 완료");$("newPlayer").disabled=false;
 run=null;final=null;remember();
 let left=45;message("countdown","45초 후 첫 화면으로 돌아갑니다.");
 countdown=setInterval(()=>{message("countdown",--left+"초 후 첫 화면으로 돌아갑니다.");if(!left)resetScreen()},1000)
}
function resetScreen(){
 clearInterval(countdown);dismiss();stopClock();$("freezeBlast").classList.remove("blast");
 document.body.dataset.finished="";selectedLevel=null;questions=[];answers=[];finished=false;submitted=false;index=0;
 $("enter").reset();$("join").disabled=false;message("school","학년 1자리 · 반 2자리 · 번호 2자리");
 for(const id of ["countdown","outcome","score","delivery","summary","saveStatus"])message(id,"");
 show("home");visible("enter",connected);visible("pair",!connected);if(connected)$("sid").focus({preventScroll:true})
}
$("newPlayer").onclick=()=>{if(submitted)resetScreen()};
function startRound(){
 const temp=session();
 selectedLevel=route;questions=questionBanks[route];finished=false;
 answers=temp.run===run&&temp.answers?.length===10?temp.answers:Array(10).fill(null);
 index=temp.run===run&&Number.isInteger(temp.index)&&temp.index>=0&&temp.index<10?temp.index:0;
 visible("enter",false);show("quiz");render();$("quiz").scrollIntoView({block:"start"});$("question").focus({preventScroll:true})
}
function welcome(m){
 connected=true;salt=m.salt;err("");visible("pair",false);visible("recover",false);message("saveStatus","");
 access(B.seatLabel(seat)+" · "+levels[route]+" 연결 완료");
 $("connect").disabled=false;$("seat").disabled=true;
 if(pending&&pending.run===m.active){accepted();return}
 if(pending){send(pending);return}
 if(run&&final!==null){if(!finished)finalScore(final);sendScore();return}
 if(m.active){
  run=m.active;if(!selectedLevel)startRound();return
 }
 if(run){err("이 방에서 기존 참가를 확인하지 못했어요. 운영자에게 알려 주세요.");return}
 if(!finished){visible("enter",true);$("join").disabled=false;remember()}
}
function accepted(){
 run=pending.run;pending=null;busy=false;final=null;
 $("enter").reset();message("school","");remember();startRound()
}
function onMessage(m){
 lastBeat=Date.now();if(!m||!m.type)return;
 if(m.type==="wait"){access(B.seatLabel(seat)+" · 확인 번호 "+pin+" · 운영자 승인 대기");return}
 if(m.type==="welcome"){welcome(m);return}
 if(["rejected","taken","released"].includes(m.type)){
  const note=m.type==="taken"?"사용 중인 자리예요. 좌석 번호를 확인하세요.":m.type==="released"?"연결이 해제됐어요.":"연결 요청이 거절됐어요.";
  if(m.type==="released"){sessionStorage.removeItem(cache);location.reload();return}
  lost(note);return
 }
 if(m.type==="registration"&&pending&&m.run===pending.run){
  if(m.result==="accepted"){accepted();return}
  pending=null;busy=false;$("join").disabled=false;
  err(m.result==="duplicate"?"이미 참여한 학번 또는 이름이에요. 같은 이름도 중복으로 처리돼요.":"이 자리에서 진행 중인 도전이 있어요. 운영자에게 알려 주세요.")
 }
 if(m.type==="receipt")receiveReceipt(m)
}
function lost(note="연결이 끊겼어요. 같은 방으로 다시 연결해 주세요."){
 connected=false;clearTimeout(watch);wire=null;attempt++;
 visible("enter",false);visible("pair",true);visible("recover",!!selectedLevel);
 $("seat").disabled=!!run||!!pending;$("connect").disabled=false;
 access(note);if(selectedLevel)message("saveStatus",note);
 if(finished&&!submitted)message("delivery","아직 점수가 전송되지 않았어요. 다시 연결해 주세요.")
}
function attach(ch,gen){
 if(attempt!==gen||wire){ch.close();return}
 clearTimeout(watch);wire=ch;lastBeat=Date.now();
 ch.receive=m=>{if(wire===ch)onMessage(m)};
 ch.closed=()=>{if(wire===ch)lost()};
 send({type:"hello",level:route,seat,device,pin})
}
function prepare(manual){
 if(wire)return;
 const n=Number($("seat").value),code=cleanCode($("code").value);
 if(B.levelOf(n)!==route){err("배정된 좌석 번호를 확인해 주세요.");return}
 if(!manual&&!/^[A-Z2-9]{8}$/.test(code)){err("방 코드 8자리를 확인하세요.");return}
 if((run||pending)&&!manual&&room&&code!==room){err("기존 퀴즈방으로 연결해 주세요.");return}
 const gen=++attempt;localLink?.destroy();peerLink?.destroy();manualLink?.destroy();clearTimeout(watch);
 pin=B.makeCode(5);seat=n;room=code;err("");access("운영자 연결 중…");
 $("seat").disabled=true;$("connect").disabled=true;
 return gen
}
function linkRoom(){
 const gen=prepare(false);if(!gen)return;
 const use=ch=>attach(ch,gen);
 localLink=B.local(room,false,use);
 watch=setTimeout(()=>{if(attempt===gen&&!wire)lost("연결할 수 없어요. 방 코드와 네트워크를 확인하거나 초대문으로 연결하세요.")},16000);
 setTimeout(async()=>{
  if(attempt!==gen||wire)return;
  try{
   const p=await B.peer(room,false,use,state=>{if(attempt===gen&&!wire&&state==="failed")lost("간편 연결 실패 · 방 코드를 확인하거나 직접 연결을 이용하세요.")});
   if(attempt===gen)peerLink=p;else p.destroy()
  }catch{if(attempt===gen&&!wire)lost("간편 연결을 사용할 수 없어요. 초대문으로 직접 연결하세요.")}
 },600)
}
$("pair").onsubmit=e=>{e.preventDefault();linkRoom()};
$("answer").onclick=async()=>{
 const gen=prepare(true);if(!gen)return;
 try{
  manualLink=B.manual(false,ch=>attach(ch,gen),()=>{if(gen===attempt)lost()});
  await manualLink.apply($("invite").value);$("output").value=await manualLink.make();access("응답문을 운영자에게 전달하세요.");
  $("connect").disabled=false
 }catch{lost("새 초대문을 받아 다시 시도하세요.")}
};
$("reconnect").onclick=()=>{
 if(room)linkRoom();
 else{$("pair").querySelector("details").open=true;$("recover").append($("pair"),$("access"),$("joinError"));visible("pair",true)}
};
setInterval(()=>{
 if(wire){
  if(Date.now()-lastBeat>90000){lost();return}
  send({type:"beat"});if(connected&&pending)send(pending);if(connected&&final!==null)sendScore()
 }
},6000);
$("sid").oninput=()=>{
 const id=$("sid").value.trim(),[g,b,n]=splitID(id);
 message("school",validID(id)?g+"학년 "+b+"반 "+n+"번":"학년 1자리 · 반 2자리 · 번호 2자리")
};
$("enter").onsubmit=async e=>{
 e.preventDefault();
 if(busy||!connected||selectedLevel)return;
 const id=$("sid").value.trim(),name=B.normalName($("pname").value);
 if(!validID(id)){err("학번 다섯 자리를 확인해 주세요.");return}
 if(!/^[가-힣a-z]{1,24}$/.test(name)){err("이름을 한글이나 영문으로 써 주세요.");return}
 if(!confirm("입력한 학번과 이름을 확인했나요? 한 번만 참여할 수 있어요."))return;
 err("");busy=true;$("join").disabled=true;unlockAudio();
 try{
  const [idTag,nameTag]=await Promise.all([B.token(salt,"id",id),B.token(salt,"name",name)]);
  $("enter").reset();message("school","");pending={type:"register",id:idTag,name:nameTag,run:B.uuid()};send(pending)
 }catch{busy=false;$("join").disabled=false;err("중복 확인을 시작하지 못했어요. HTTPS 주소로 접속해 주세요.")}
};
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
window.addEventListener("pagehide",()=>{stopClock();dismiss();$("enter").reset();wire?.close()});
if(room)linkRoom();
