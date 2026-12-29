"use strict";
const $=id=>document.getElementById(id),B=Booth,book=B.ledger();
const salt=B.uuid(),room=B.makeCode();
const approved=new Map(),pending=new Map();
let localBus,host,manual,ended=false,started=false;
function say(t){$("status").textContent=t}
function show(el,yes){$(el).classList.toggle("hidden",!yes)}
function number(n){return String(n).padStart(2,"0")}
function refresh(){
 const list=$("requests");list.replaceChildren();
 show("queue",pending.size>0);
 for(const [w,p] of pending){
  const item=document.createElement("div");item.className="device";
  const ok=document.createElement("button"),no=document.createElement("button");
  ok.className="primary";ok.textContent="승인";no.className="secondary";no.textContent="거절";
  item.append(B.seatLabel(p.seat)+" · "+levels[B.levelOf(p.seat)]+"　확인 번호 "+p.pin,ok,no);list.append(item);
  no.onclick=()=>deny(w,"rejected");
  ok.onclick=()=>{
   if(!pending.has(w))return;
   const old=approved.get(p.seat);
   if(old&&old.device!==p.device){deny(w,"taken");return}
   authorize(w,p)
  }
 }
 let count=0;
 for(let i=1;i<=12;i++){
  const rec=approved.get(i),cell=$("seat"+i),state=book.state(i);
  const live=!!rec?.w;
  if(live)count++;
  cell.classList.toggle("online",live);
  cell.querySelector("small").textContent=!rec?"연결 대기":!live?"연결 끊김":state.active?"풀이 중":"연결됨";
  cell.querySelector("strong").textContent=state.score===undefined?"—":state.score+" / 10";
  cell.querySelector("button").classList.toggle("hidden",!rec)
 }
 $("online").textContent=count+" / 12대 연결";
 $("total").textContent=book.scores.length+"명 완료";
 $("history").replaceChildren();
 if(!book.scores.length)$("history").textContent="제출이 끝나면 점수가 여기에 표시돼요.";
 for(const row of book.scores.slice().reverse()){
  const tr=document.createElement("div"),score=document.createElement("b");
  tr.className="scoreline";score.textContent=row.score+" / 10";tr.append(B.seatLabel(row.seat)+"  ·  "+levels[B.levelOf(row.seat)],score);$("history").append(tr)
 }
}
function disconnect(w){
 if(!w||w.dead)return;
 w.dead=true;pending.delete(w);
 if(approved.get(w.seat)?.w===w)approved.get(w.seat).w=null;
 refresh()
}
function deny(w,why){w.send({type:why});disconnect(w);setTimeout(()=>w.close(),400)}
function authorize(w,p){
 pending.delete(w);const old=approved.get(p.seat);
 if(old?.w&&old.w!==w){old.w.close();disconnect(old.w)}
 w.seat=p.seat;approved.set(p.seat,{w,device:p.device});
 w.send({type:"welcome",salt,active:book.state(p.seat).active||null});refresh()
}
function accept(w){
 w.last=Date.now();w.closed=()=>disconnect(w);
 w.receive=m=>{
  if(ended||w.dead||!m||typeof m!=="object")return;
  w.last=Date.now();
  if(m.type==="beat"){w.send({type:"alive"});return}
  if(!w.seat){
   if(m.type!=="hello"||pending.has(w)||!B.levelOf(m.seat)||B.levelOf(m.seat)!==m.level||
      typeof m.device!=="string"||!/^[a-f0-9-]{36}$/.test(m.device)||typeof m.pin!=="string"||!/^[A-Z2-9]{5}$/.test(m.pin))return;
   const prev=approved.get(m.seat);
   if(prev){if(prev.device===m.device)authorize(w,m);else deny(w,"taken");return}
   if(pending.size>=24){deny(w,"rejected");return}
   pending.set(w,{pin:m.pin,device:m.device,seat:m.seat});w.send({type:"wait"});refresh();return
  }
  if(approved.get(w.seat)?.w!==w)return;
  if(m.type==="register"){
   const result=book.claim(w.seat,m.run,m.id,m.name);
   w.send({type:"registration",run:m.run,result});refresh()
  }
  if(m.type==="finish"){
   const ok=book.finish(w.seat,m.run,m.score);
   w.send({type:"receipt",run:m.run,ok});refresh()
  }
 }
}
function release(i){
 const record=approved.get(i);if(!record)return;
 if(!confirm(B.seatLabel(i)+" 연결을 해제할까요? 진행 중인 도전은 종료되며 기존 중복 제한은 유지돼요."))return;
 approved.delete(i);book.abandon(i);if(record.w)deny(record.w,"released");refresh()
}
for(let i=1;i<=12;i++){
 const cell=document.createElement('article');cell.className="seat";cell.id="seat"+i;
 const label=document.createElement('span'),action=document.createElement('button');
 label.textContent=number(i)+" · "+levels[B.levelOf(i)];
 action.className="secondary hidden";action.textContent="해제";action.onclick=()=>release(i);
 cell.append(label,document.createElement("strong"),document.createElement('small'),action);$("seats").append(cell)
}
function note(state){
 if(ended)return;
 say(state==="ready"?"간편 연결 준비 완료":state==="taken"?"코드가 사용 중이에요. 새 방을 만들어 주세요.":"간편 연결 대기 중 · 아래 직접 연결도 가능해요.")
}
async function quick(){
 if(host)host.destroy();
 say("연결 서비스 확인 중…");
 try{host=await B.peer(room,true,accept,note)}catch{note("failed")}
}
$("start").onclick=()=>{
 if(started)return;started=true;show("setup",false);show("board",true);
 $("room").textContent=room.slice(0,4)+" "+room.slice(4);
 localBus=B.local(room,true,accept);refresh();
 if($("quick").checked)quick();else say("직접 연결 전용 · 같은 브라우저에서는 코드로 연결 가능")
};
$("offer").onclick=async()=>{
 $("offer").disabled=true;
 try{
  manual=B.manual(true,accept,note);$("reply").value="";$("offerText").value=await manual.make();
  $("manualMsg").textContent="초대문을 좌석에 전달하고, 그 자리에서 만든 응답문을 여기에 붙여 넣으세요."
 }catch{$("manualMsg").textContent="브라우저의 WebRTC 지원 여부를 확인해 주세요."}finally{$("offer").disabled=false}
};
$("apply").onclick=async()=>{
 try{await manual.apply($("reply").value);$("manualMsg").textContent="연결 요청을 기다리고 있어요. 두 화면의 확인 번호를 비교하세요."}
 catch{$("manualMsg").textContent="같은 초대문에서 생성한 응답문인지 확인하세요."}
};
$("end").onclick=()=>{
 if(!confirm("모든 연결을 종료하고 중복 확인 값과 점수를 지울까요? 복원할 수 없어요."))return;
 ended=true;for(const r of approved.values())r.w?.send({type:"released"});
 setTimeout(()=>location.reload(),300)
};
window.addEventListener("beforeunload",e=>{if(started&&!ended&&(approved.size||book.hasEntries())){e.preventDefault();e.returnValue=""}});
setInterval(()=>{
 const wires=[...pending.keys(),...Array.from(approved.values(),r=>r.w).filter(Boolean)];
 for(const w of wires)if(Date.now()-w.last>105000){disconnect(w);w.close()}
},10000);
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
