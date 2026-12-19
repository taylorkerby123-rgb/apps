/* Ate Your Homework hub data layer.
   One API, two backends:
   - Firebase (Auth + Firestore + Storage) when /courses/assets/ayh-config.js has a firebase config
   - Demo mode (this browser only: localStorage for records, IndexedDB for videos) otherwise
   Paths look like Firestore paths: "hubClasses/ABC/assignments". */
(function(){
  const FB_VER = '10.12.2';
  const cfg = (window.AYH_CONFIG && window.AYH_CONFIG.firebase) || null;
  const LS_KEY = 'ayhhub:db:v1';
  let role = 'teacher';
  let user = null;
  const listeners = [];
  let fb = null; // {auth, fs, st}

  /* ---------- helpers ---------- */
  const loadScript = src => new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s);});
  const newId = () => UI.uid(16);
  const split = p => { const parts=p.split('/'); return {col:parts.slice(0,-1).join('/'), id:parts[parts.length-1]}; };
  const emit = () => listeners.forEach(f=>{try{f(user);}catch(e){console.error(e);}});

  /* ---------- demo backend ---------- */
  const mem = {
    load(){ try{return JSON.parse(localStorage.getItem(LS_KEY))||{};}catch(e){return {};} },
    save(d){ try{localStorage.setItem(LS_KEY,JSON.stringify(d));}catch(e){UI.toast('This browser is out of storage space for demo data.');} },
  };
  const idb = {
    db:null,
    open(){ if(this.db) return Promise.resolve(this.db);
      return new Promise((res,rej)=>{const r=indexedDB.open('ayhhub-blobs',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>{this.db=r.result;res(this.db);};r.onerror=()=>rej(r.error);}); },
    async put(k,blob){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('b','readwrite');t.objectStore('b').put(blob,k);t.oncomplete=res;t.onerror=()=>rej(t.error);});},
    async get(k){const db=await this.open();return new Promise((res,rej)=>{const r=db.transaction('b').objectStore('b').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});},
    async del(k){const db=await this.open();return new Promise(res=>{const t=db.transaction('b','readwrite');t.objectStore('b').delete(k);t.oncomplete=res;});}
  };
  const urlCache = {};

  function matches(doc,where){
    if(!where) return true;
    const ws = Array.isArray(where[0])?where:[where];
    return ws.every(([f,op,v])=>{
      const x=doc[f];
      if(op==='==') return x===v;
      if(op==='!=') return x!==v;
      if(op==='array-contains') return Array.isArray(x)&&x.includes(v);
      if(op==='in') return v.includes(x);
      if(op==='>=') return x>=v; if(op==='<=') return x<=v; if(op==='>') return x>v; if(op==='<') return x<v;
      return true;
    });
  }

  const demo = {
    async get(path){const {col,id}=split(path);const d=mem.load();const c=d[col]||{};return c[id]?{id,...c[id]}:null;},
    async set(path,data,merge){const {col,id}=split(path);const d=mem.load();d[col]=d[col]||{};d[col][id]=merge?{...(d[col][id]||{}),...data}:{...data};mem.save(d);return id;},
    async add(col,data){const id=newId();await demo.set(col+'/'+id,data);return id;},
    async update(path,patch){return demo.set(path,patch,true);},
    async del(path){const {col,id}=split(path);const d=mem.load();if(d[col]){delete d[col][id];}
      // remove subcollections
      Object.keys(d).forEach(k=>{if(k.startsWith(path+'/'))delete d[k];});mem.save(d);},
    async list(col,opts={}){const d=mem.load();const c=d[col]||{};let out=Object.entries(c).map(([id,v])=>({id,...v})).filter(x=>matches(x,opts.where));
      if(opts.orderBy){const [f,dir]=Array.isArray(opts.orderBy)?opts.orderBy:[opts.orderBy,'asc'];out.sort((a,b)=>((a[f]>b[f])?1:(a[f]<b[f])?-1:0)*(dir==='desc'?-1:1));}
      if(opts.limit) out=out.slice(0,opts.limit);return out;},
    async putBlob(path,blob){await idb.put(path,blob);return 'idb:'+path;},
    async blobURL(ref){if(!ref)return '';if(urlCache[ref])return urlCache[ref];if(ref.startsWith('idb:')){const b=await idb.get(ref.slice(4));if(!b)return '';return urlCache[ref]=URL.createObjectURL(b);}return ref;},
    async delBlob(ref){if(ref&&ref.startsWith('idb:'))await idb.del(ref.slice(4));}
  };

  /* ---------- firebase backend ---------- */
  const fire = {
    ref(path){ return path.split('/').length%2===0? fb.fs.doc(path) : fb.fs.collection(path); },
    async get(path){const s=await fb.fs.doc(path).get();return s.exists?{id:s.id,...s.data()}:null;},
    async set(path,data,merge){await fb.fs.doc(path).set(data,merge?{merge:true}:{});return split(path).id;},
    async add(col,data){const r=await fb.fs.collection(col).add(data);return r.id;},
    async update(path,patch){await fb.fs.doc(path).set(patch,{merge:true});},
    async del(path){await fb.fs.doc(path).delete();},
    async list(col,opts={}){let q=fb.fs.collection(col);
      if(opts.where){const ws=Array.isArray(opts.where[0])?opts.where:[opts.where];ws.forEach(([f,op,v])=>q=q.where(f,op,v));}
      const s=await q.get();let out=s.docs.map(d=>({id:d.id,...d.data()}));
      if(opts.orderBy){const [f,dir]=Array.isArray(opts.orderBy)?opts.orderBy:[opts.orderBy,'asc'];out.sort((a,b)=>((a[f]>b[f])?1:(a[f]<b[f])?-1:0)*(dir==='desc'?-1:1));}
      if(opts.limit) out=out.slice(0,opts.limit);return out;},
    async putBlob(path,blob){const r=fb.st.ref(path);await r.put(blob,{contentType:blob.type||'application/octet-stream'});return 'gs:'+path;},
    async blobURL(ref){if(!ref)return '';if(urlCache[ref])return urlCache[ref];if(ref.startsWith('gs:')){try{return urlCache[ref]=await fb.st.ref(ref.slice(3)).getDownloadURL();}catch(e){return '';}}return ref;},
    async delBlob(ref){if(ref&&ref.startsWith('gs:')){try{await fb.st.ref(ref.slice(3)).delete();}catch(e){}}}
  };

  let backend = demo;
  let readyP = null;

  async function init(opts={}){
    role = opts.role||'teacher';
    if(readyP) return readyP;
    readyP = (async()=>{
      if(cfg){
        const base=`https://www.gstatic.com/firebasejs/${FB_VER}/`;
        if(!(window.firebase&&firebase.firestore&&firebase.storage)){ // the iPhone app bundles its own copy
          await loadScript(base+'firebase-app-compat.js');
          await Promise.all(['firebase-auth-compat.js','firebase-firestore-compat.js','firebase-storage-compat.js'].map(f=>loadScript(base+f)));
        }
        const app = firebase.apps.length?firebase.app():firebase.initializeApp(cfg);
        fb={auth:firebase.auth(),fs:firebase.firestore(),st:firebase.storage()};
        backend=fire;
        await new Promise(res=>{let first=true;fb.auth.onAuthStateChanged(async u=>{
          if(u){
            const prof = await fire.get((role==='teacher'?'hubTeachers/':'hubStudents/')+u.uid).catch(()=>null);
            user={uid:u.uid,email:u.email||'',name:(prof&&prof.name)||u.displayName||'',anonymous:u.isAnonymous,profile:prof||{}};
          } else user=null;
          emit(); if(first){first=false;res();}
        });});
      } else {
        backend=demo;
        const saved = localStorage.getItem('ayhhub:'+role);
        user = saved?JSON.parse(saved):null;
      }
    })();
    return readyP;
  }

  /* ---------- auth ---------- */
  async function saveProfile(extra){
    if(!user) return;
    const col = role==='teacher'?'hubTeachers':'hubStudents';
    const data={name:user.name,email:user.email||'',updatedAt:Date.now(),...extra};
    await backend.set(col+'/'+user.uid,data,true);
    user.profile={...(user.profile||{}),...data};
    if(!cfg) localStorage.setItem('ayhhub:'+role,JSON.stringify(user));
  }
  /* Google sign-in for teachers and students. If this browser is already signed in
     anonymously (a student who joined with a code, or signed the roll), the Google account
     is linked to that same account so classes and work carry over. */
  async function teacherGoogle(){ return oauthSignIn('google'); }
  async function appleSignIn(){ return oauthSignIn('apple'); }
  /* Google or Apple. Apple accounts made in the KeepMe iPhone app sign in here the same way. */
  async function oauthSignIn(kind){
    let p;
    if(kind==='apple'){ p=new firebase.auth.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); }
    else { p=new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'}); }
    const cur=fb.auth.currentUser; let r;
    if(cur&&cur.isAnonymous){
      try{ r=await cur.linkWithPopup(p); }
      catch(e){
        // This Google account already has its own Ate Your Homework account: sign in to that one.
        if(e.code==='auth/credential-already-in-use'&&e.credential) r=await fb.auth.signInWithCredential(e.credential);
        else throw e;
      }
    } else r=await fb.auth.signInWithPopup(p);
    const u=r.user;
    const prof=await fire.get((role==='teacher'?'hubTeachers/':'hubStudents/')+u.uid).catch(()=>null);
    user={uid:u.uid,email:u.email||'',name:(prof&&prof.name)||u.displayName||u.email||'',anonymous:false,profile:prof||{}};
    await saveProfile({});emit();return user;
  }
  async function teacherEmail(email,password,name,create){
    const r = create? await fb.auth.createUserWithEmailAndPassword(email,password) : await fb.auth.signInWithEmailAndPassword(email,password);
    if(create&&name) await r.user.updateProfile({displayName:name});
    const prof = await fire.get('hubTeachers/'+r.user.uid).catch(()=>null);
    user={uid:r.user.uid,email,name:(prof&&prof.name)||name||r.user.displayName||email,profile:prof||{}};
    await saveProfile({});emit();return user;
  }
  async function demoSignIn(name,email,extra={}){
    const key='ayhhub:'+role;
    user={uid:(role==='teacher'?'t_':'s_')+UI.uid(10),name,email:email||'',profile:{}};
    localStorage.setItem(key,JSON.stringify(user));
    await saveProfile(extra);emit();return user;
  }
  async function studentSignIn(name,email,studentId){
    if(cfg){
      let u=fb.auth.currentUser;
      if(!u){const r=await fb.auth.signInAnonymously();u=r.user;}
      user={uid:u.uid,name,email:email||'',anonymous:true,profile:{}};
      await saveProfile({studentId:studentId||''});emit();return user;
    }
    return demoSignIn(name,email,{studentId:studentId||''});
  }
  /* Silent sign-in for public pages (roll call). Firebase: anonymous auth. Demo: nothing needed. */
  async function anon(){
    if(cfg){ if(!fb.auth.currentUser) await fb.auth.signInAnonymously(); return fb.auth.currentUser.uid; }
    let id=localStorage.getItem('ayhhub:anon'); if(!id){id='a_'+UI.uid(10);localStorage.setItem('ayhhub:anon',id);} return id;
  }
  async function signOut(){
    if(cfg){await fb.auth.signOut();}
    localStorage.removeItem('ayhhub:'+role);user=null;emit();
  }

  /* ---------- delete account (App Store rule: accounts made in an app can be deleted in it) ----------
     Removes everything this account owns, then the sign-in itself:
     teacher: classes (posts, assignments, announcements, submissions, members, join codes), roll calls,
              library; student: class memberships, submissions, saved work, practice, uploaded files.
     opts.password: needed for an email account that signed in more than a few minutes ago.
     Apple accounts also end their Sign in with Apple (Apple's rule). Returns the number of items that
     could not be removed (0 = everything). */
  function accountKind(u){ if(!u||u.isAnonymous) return 'anonymous'; const ids=(u.providerData||[]).map(p=>p.providerId);
    return ids.includes('apple.com')?'apple':ids.includes('password')?'password':'google'; }
  async function revokeApple(accessToken){
    const a=fb.auth._delegate; if(a&&typeof a.revokeAccessToken==='function') return a.revokeAccessToken(accessToken);
    const idToken=await fb.auth.currentUser.getIdToken();
    await fetch('https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key='+encodeURIComponent(cfg.apiKey),
      {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({providerId:'apple.com',tokenType:'ACCESS_TOKEN',token:accessToken,idToken})});
  }
  async function deleteAccount(opts={}){
    if(!cfg){ // demo mode: forget this browser's account
      localStorage.removeItem('ayhhub:'+role); localStorage.removeItem('ayhhub:anon'); user=null; emit(); return 0; }
    const u=fb.auth.currentUser; if(!u) return 0;
    const uid=u.uid, kind=accountKind(u), native=!!window.AYHNativeAuth;
    const t=Date.parse((u.metadata||{}).lastSignInTime||0), stale=!t||Date.now()-t>4*60*1000;
    // 1. confirm it's them (and for Apple, end the Apple sign-in). Nothing is deleted until this works.
    let nativeDelete=false;
    if(kind==='apple'){
      if(native){ await window.AYHNativeAuth.appleRevoke(); nativeDelete=true; }
      else { const p=new firebase.auth.OAuthProvider('apple.com'); const r=await u.reauthenticateWithPopup(p);
        const tok=r.credential&&r.credential.accessToken; if(tok) await revokeApple(tok); }
    } else if(stale && kind==='password') await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, opts.password||''));
    else if(stale && kind==='google') await u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
    // 2. the data
    let missed=0;
    const del=async path=>{ try{ await fire.del(path); }catch(e){ missed++; console.warn('delete',path,e.code||e); } };
    const each=async (col,where)=>{ let rows=[]; try{ rows=await fire.list(col,where?{where}:{}); }catch(e){ missed++; console.warn('list',col,e.code||e); } return rows; };
    const zapFolder=async path=>{ try{ const r=await fb.st.ref(path).listAll(); for(const f of r.items) await f.delete().catch(()=>{missed++;}); for(const d of r.prefixes) await zapFolder(d.fullPath); }catch(e){} };
    const prof=await fire.get('hubTeachers/'+uid).catch(()=>null), sprof=await fire.get('hubStudents/'+uid).catch(()=>null);
    // teacher side
    for(const c of await each('hubClasses',['ownerUid','==',uid])){
      for(const sub of ['posts','assignments','announcements','submissions','members'])
        for(const d of await each(`hubClasses/${c.id}/${sub}`)) await del(`hubClasses/${c.id}/${sub}/${d.id}`);
      for(const d of await each('codes',['classId','==',c.id])) await del('codes/'+d.id);
      await zapFolder('hubFiles/'+c.id); await zapFolder('hubVideos/'+c.id);
      await del('hubClasses/'+c.id);
    }
    for(const s of await each('hubRollSessions',['ownerUid','==',uid])){
      for(const sub of ['signins','sigs']) for(const d of await each(`hubRollSessions/${s.id}/${sub}`)) await del(`hubRollSessions/${s.id}/${sub}/${d.id}`);
      await del('hubRollSessions/'+s.id);
    }
    for(const col of ['hubRollCodes','hubRollLive','hubRoll']) for(const d of await each(col,['ownerUid','==',uid])) await del(col+'/'+d.id);
    if(prof){ for(const d of await each(`hubTeachers/${uid}/library`)) await del(`hubTeachers/${uid}/library/${d.id}`); await del('hubTeachers/'+uid); }
    // student side
    for(const cid of ((sprof&&sprof.classIds)||[])){
      await del(`hubClasses/${cid}/members/${uid}`);
      for(const d of await each(`hubClasses/${cid}/submissions`,['uid','==',uid])) await del(`hubClasses/${cid}/submissions/${d.id}`);
      await zapFolder(`hubFiles/${cid}/${uid}`); await zapFolder(`hubVideos/${cid}/${uid}`);
    }
    if(sprof){ for(const sub of ['saved','practice']) for(const d of await each(`hubStudents/${uid}/${sub}`)) await del(`hubStudents/${uid}/${sub}/${d.id}`); await del('hubStudents/'+uid); }
    // 3. the sign-in
    if(nativeDelete) await window.AYHNativeAuth.deleteNativeUser(); else await u.delete();
    try{ await fb.auth.signOut(); }catch(e){}
    localStorage.removeItem('ayhhub:'+role); user=null; emit();
    return missed;
  }
  function accountProvider(){ return cfg? accountKind(fb.auth.currentUser) : 'demo'; }

  window.DB = {
    init, deleteAccount, accountProvider, get mode(){return cfg?'firebase':'demo';}, get user(){return user;}, get role(){return role;},
    onAuth(f){listeners.push(f);},
    anon, teacherGoogle, google:teacherGoogle, apple:appleSignIn, teacherEmail, demoSignIn, studentSignIn, signOut, saveProfile,
    get:(p)=>backend.get(p), set:(p,d,m)=>backend.set(p,d,m), add:(c,d)=>backend.add(c,d),
    update:(p,d)=>backend.update(p,d), del:(p)=>backend.del(p), list:(c,o)=>backend.list(c,o),
    putBlob:(p,b)=>backend.putBlob(p,b), blobURL:(r)=>backend.blobURL(r), delBlob:(r)=>backend.delBlob(r),
    newId
  };
})();
