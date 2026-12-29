/* All game messages pass over an ordered data channel. The public broker only negotiates connections. */
const Booth=(()=>{
 const makeCode=(size=8)=>Array.from(crypto.getRandomValues(new Uint8Array(size)),v=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v%32]).join("");
 const levelOf=s=>Number.isInteger(s)&&s>=1&&s<=12?["sprout","tree","fruit"][Math.floor((s-1)/4)]:null;
 const seatLabel=s=>String(s).padStart(2,"0")+"번";
 const uuid=()=>crypto.randomUUID();
 const normalName=n=>n.normalize('NFKC').toLowerCase().replace(/[\s·'’-]/gu,"");
 async function token(salt,scope,value){
  const bytes=new TextEncoder().encode([salt,scope,value].join("|"));
  const h=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,"0")).join("");
 }
 function ledger(){
  const usedIDs=new Set(),usedNames=new Set(),slots=new Map(),scores=[];
  function claim(seat,run,id,name){
   if(!levelOf(seat)||typeof run!=="string"||!/^[a-f0-9-]{36}$/.test(run)||![id,name].every(x=>typeof x==="string"&&/^[0-9a-f]{64}$/.test(x)))return "invalid";
   const state=slots.get(seat);
   if(state?.active)return state.active===run?"accepted":"busy";
   if(state?.done===run||usedIDs.has(id)||usedNames.has(name))return "duplicate";
   usedIDs.add(id);usedNames.add(name);
   slots.set(seat,{active:run});return "accepted"
  }
  function finish(seat,run,score){
   const state=slots.get(seat);
   if(!state||!run||!Number.isInteger(score)||score<0||score>10)return false;
   if(state.done===run)return state.score===score;
   if(state.active!==run)return false;
   slots.set(seat,{done:run,score});scores.push({seat,score});return true
  }
  return {claim,finish,scores,state:seat=>slots.get(seat)||{},abandon:seat=>slots.delete(seat),hasEntries:()=>usedIDs.size>0};
 }
 const prefix="winter-booth-v3-";
 let lib;
 function loadPeer(){
  if(window.Peer)return Promise.resolve();
  if(lib)return lib;
  lib=new Promise((ok,fail)=>{
   let s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
   s.crossOrigin="anonymous";s.referrerPolicy="no-referrer";s.onload=()=>window.Peer?ok():fail();s.onerror=fail;
   document.head.append(s)
  }).catch(()=>{lib=null;throw Error("연결 도구를 불러오지 못했어요.")});
  return lib
 }
 async function peer(room,host,accept,notice){
  await loadPeer();
  const node=new Peer(host?prefix+room:undefined,{debug:0,config:{iceServers:[{urls:"stun:stun.l.google.com:19302"}]}});
  function wrap(conn){
   const wire={send:m=>{if(conn.open)conn.send(m)},close:()=>conn.close()};
   conn.on('open',()=>accept(wire));
   conn.on('data',m=>wire.receive?.(m));
   conn.on('close',()=>wire.closed?.());conn.on('error',()=>wire.closed?.());
  }
  node.on('open',()=>{
   notice("ready");
   if(!host)wrap(node.connect(prefix+room,{reliable:true,serialization:'json'}))
  });
  if(host)node.on('connection',wrap);
  node.on('error',e=>notice(e.type==="unavailable-id"?"taken":"failed"));
  node.on('disconnected',()=>{notice("failed");if(host)setTimeout(()=>{if(!node.destroyed&&node.disconnected)node.reconnect()},3500)});
  return node
 }
 // Same-browser route for testing without Internet or a public broker.
 function local(room,host,accept){
  if(!window.BroadcastChannel)return;
  const bus=new BroadcastChannel(prefix+room);
  const id=host?"host":uuid(),links=new Map();
  const send=(to,kind,data)=>bus.postMessage({from:id,to,kind,data});
  function link(to){
   const wire={send:m=>send(to,"data",m),close:()=>{send(to,"bye");links.delete(to)}};
   links.set(to,wire);accept(wire)
  }
  bus.onmessage=({data:d})=>{
   if(!d||d.to!==id||typeof d.from!=="string")return;
   if(host&&d.kind==="ping"){if(!links.has(d.from))link(d.from);send(d.from,"pong")}
   if(!host&&d.kind==="pong"&&!links.has("host"))link("host");
   if(d.kind==="data")links.get(d.from)?.receive?.(d.data);
   if(d.kind==="bye"){links.get(d.from)?.closed?.();links.delete(d.from)}
  };
  if(!host)send("host","ping");
  return {destroy(){for(const w of links.values())w.close();bus.close()}}
 }
 // Optional LAN pairing via offer/answer text; no external signaling or STUN.
 function manual(host,accept,notice){
  const pc=new RTCPeerConnection({iceServers:[]});
  function wrap(ch){
   const wire={send:m=>{if(ch.readyState==="open")ch.send(JSON.stringify(m))},close:()=>pc.close()};
   ch.onopen=()=>accept(wire);
   ch.onmessage=e=>{try{wire.receive?.(JSON.parse(e.data))}catch{}};
   ch.onclose=()=>wire.closed?.();ch.onerror=()=>wire.closed?.();
  }
  if(host)wrap(pc.createDataChannel("winter"));else pc.ondatachannel=e=>wrap(e.channel);
  pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed")notice("failed")};
  async function make(){
   await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer());
   if(pc.iceGatheringState!=="complete")await new Promise(ok=>{
    const timer=setTimeout(ok,5000);
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==="complete"){clearTimeout(timer);ok()}}
   });
   return btoa(JSON.stringify(pc.localDescription));
  }
  return {make,apply:async str=>{
    const remote=JSON.parse(atob(str.trim()));
    if(remote.type!==(host?"answer":"offer")||typeof remote.sdp!=="string"||remote.sdp.length>24000||/m=(audio|video)/.test(remote.sdp))throw Error();
    await pc.setRemoteDescription(remote)
   },destroy:()=>pc.close()}
 }
 return {makeCode,levelOf,seatLabel,uuid,normalName,token,ledger,peer,local,manual};
})();
