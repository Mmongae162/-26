const isPractice=document.body.dataset.practice==="yes";
const configured=!!(CONFIG.apiKey&&CONFIG.projectId&&CONFIG.databaseURL);
const fbReady=(async()=>{
 if(isPractice||!configured)return null;
 const cdn="https://www.gstatic.com/firebasejs/13.5.1/firebase-";
 const [app,A,D]=await Promise.all(["app","auth","database"].map(x=>import(cdn+x+".js")));
 const inst=app.initializeApp(CONFIG,document.body.dataset.admin?"admin":"station"),db=D.getDatabase(inst),auth=A.getAuth(inst);
 await auth.authStateReady();
 return {A,D,db,auth,ref:p=>D.ref(db,"festival/"+p)};
})();
fbReady.catch(()=>{});
const getEl=id=>document.getElementById(id);
function bindOnline(c,callback){return c.D.onValue(c.D.ref(c.db,'.info/connected'),s=>callback(s.val()===true))}
function ktime(ms){return ms?new Date(ms+9*3600000).toISOString().slice(0,19).replace('T',' '):'—'}
