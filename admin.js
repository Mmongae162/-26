const $=getEl;
const header=['학번','학년','반','번호','이름','난이도','풀이 수','정답 수','총 문항','결과','시작 시각 (한국)','완료 시각 (한국)'];
let c,entries={},requests={},devices={},filtered=[],online=false,live=false;
function text(id,v){$(id).textContent=v}
function renderDevices(){
 const ids=[...new Set([...Object.keys(devices),...Object.keys(requests)])];
 const active=Object.keys(devices).length;
 text("deviceSummary","노트북 연결 · 승인 "+active+"대 / 12대 · 대기 "+(ids.length-active)+"대");
 const list=$("devices");list.replaceChildren();
 for(const uid of ids.sort((a,b)=>Number(!!devices[a])-Number(!!devices[b]))){
  const cur=devices[uid],k=cur||requests[uid].level;
  const row=document.createElement("div"),code=document.createElement("code"),btn=document.createElement("button");
  row.className="device";code.textContent=uid.slice(-9);
  row.append(levels[k]+" · ",code,cur?"승인됨":"대기 중",btn);
  btn.textContent=cur?"연결 해제":"승인";btn.className=cur?"secondary":"primary";
  btn.onclick=async()=>{
   if(!online)return alert("서버에 연결된 뒤 시도하세요.");
   if(!cur&&Object.values(devices).filter(x=>x===k).length>=4)return alert("이미 이 난이도에 4대가 연결됐어요.");
   if(!confirm(levels[k]+" · "+code.textContent+" "+btn.textContent+"할까요?"))return;
   btn.disabled=true;
   try{await c.D.update(c.ref(""),{["devices/"+uid]:cur?null:k,["requests/"+uid]:null})}catch{alert("승인 정보를 저장하지 못했어요.");btn.disabled=false}
  };list.append(row);
 }
}
function line(data,tag="td"){
 const tr=document.createElement("tr");
 data.forEach(v=>{const td=document.createElement(tag);td.textContent=v;if(v==="성공")td.className="good";if(v==="실패")td.className="bad";tr.append(td)});return tr
}
function reportRows(records){
 return Object.entries(records).map(([id,row])=>{
  const count=Object.keys(row.answers||{}).length,score=scoreOf(row);
  return [id,...splitID(id),row.name,levels[row.level],count,score,10,count===10?(score>=7?"성공":"실패"):"진행 중",ktime(row.started),ktime(row.answers?.[9]?.at)]
 }).sort((a,b)=>b[10].localeCompare(a[10])||a[0].localeCompare(b[0]))
}
function render(){
 const rows=reportRows(entries);
 text("total",rows.length);text("done",rows.filter(r=>r[6]===10).length);text("passes",rows.filter(r=>r[9]==="성공").length);
 const term=$("find").value.trim().toLowerCase(),l=levels[$("levelFilter").value],state=$("stateFilter").value;
 filtered=rows.filter(r=>(!l||r[5]===l)&&(!state||r[9]===state)&&(r[0].includes(term)||r[4].toLowerCase().includes(term)));
 text("count","현재 "+filtered.length+"명 / 전체 "+rows.length+"명");
 $("columns").replaceChildren(line(header,"th"));$("rows").replaceChildren(...filtered.map(r=>line(r)));
 $("download").disabled=!filtered.length||!online||!live;
}
function signOut(){if(c)c.A.signOut(c.auth).finally(()=>location.replace("admin.html"))}
function banner(){text("status",online&&live?"● 실시간 연결됨":"연결 확인 중 · 표시된 기록이 최신이 아닐 수 있습니다");render()}
async function login(e){
 e.preventDefault();text("loginError","");$("signIn").disabled=true;
 try{
  c=await fbReady;
  if(!c)throw Error();
  await c.A.setPersistence(c.auth,c.A.inMemoryPersistence);
  await c.A.signInWithEmailAndPassword(c.auth,$("mail").value.trim(),$("pw").value);
  await c.D.get(c.ref("devices"));
  $("login").classList.add("hidden");$("dashboard").classList.remove("hidden");
  bindOnline(c,v=>{online=v;banner()});
  for(const p of ["devices","requests","entries"])c.D.onValue(c.ref(p),s=>{
   const x=s.val()||{};
   if(p==="entries"){entries=x;live=true;text("stamp","최근 갱신 "+ktime(Date.now()));banner()}
   else{if(p==="devices")devices=x;else requests=x;renderDevices()}
  },signOut);
 }catch{if(c)await c.A.signOut(c.auth).catch(()=>{});text("loginError","로그인과 관리자 권한, 인터넷 연결을 확인하세요.")}
 finally{$("pw").value="";$("signIn").disabled=false}
}
$("login").onsubmit=login;$("logout").onclick=signOut;
$("find").oninput=$("levelFilter").onchange=$("stateFilter").onchange=render;
$("download").onclick=()=>{
 if(!online||!live||!filtered.length)return;
 const a=document.createElement("a");a.download="부원제_과학퀴즈_"+ktime(Date.now()).slice(0,10)+".xlsx";
 a.href=URL.createObjectURL(workbook([header,...filtered]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
};
if(!configured){text("loginError","행사 서버 설정 전입니다. 연결 설정을 먼저 완료해 주세요.");$("signIn").disabled=true}
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
