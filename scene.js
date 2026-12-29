const $=id=>document.getElementById(id);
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
