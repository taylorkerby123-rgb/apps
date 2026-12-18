/* KeepMe data layer.
   LOCAL mode: everything in this browser's localStorage (tabs stay in sync). Good for demos and single-device testing.
   FIREBASE mode: uses the Ate Your Homework Firebase project (config.js reads /courses/assets/ayh-config.js),
   syncing across devices through Firestore under snapgapClasses/{code}. Add ?demo=1 to the URL to force local mode. */
(function(g){
"use strict";
const KEY='snapgap:db:v1';
const COLS=['classes','students','tasks','messages','done'];
function uid(n){ const a='abcdefghijkmnpqrstuvwxyz23456789'; let s=''; const r=crypto.getRandomValues(new Uint8Array(n||12)); for(const x of r) s+=a[x%a.length]; return s; }
function code6(){ const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s=''; const r=crypto.getRandomValues(new Uint8Array(6)); for(const x of r) s+=a[x%a.length]; return s; }

/* ---------- local ---------- */
const Local = {
  mode:'local',
  _read(){ try{ const d=JSON.parse(localStorage.getItem(KEY)||'{}'); COLS.forEach(c=>d[c]=d[c]||{}); return d; }catch(e){ const d={}; COLS.forEach(c=>d[c]={}); return d; } },
  _write(d){ localStorage.setItem(KEY, JSON.stringify(d)); this._bc && this._bc.postMessage('changed'); this._fire(); },
  _subs:new Set(),
  _fire(){ this._subs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } }); },
  async init(){
    try{ this._bc=new BroadcastChannel('snapgap'); this._bc.onmessage=()=>this._fire(); }catch(e){}
    window.addEventListener('storage', e=>{ if(e.key===KEY) this._fire(); });
    return this;
  },
  async get(col,id){ return this._read()[col][id]||null; },
  async put(col,obj){ const d=this._read(); d[col][obj.id]=obj; this._write(d); return obj; },
  async patch(col,id,p){ const d=this._read(); if(!d[col][id]) return null; Object.assign(d[col][id],p); this._write(d); return d[col][id]; },
  async del(col,id){ const d=this._read(); delete d[col][id]; this._write(d); },
  async list(col,classCode){ return Object.values(this._read()[col]).filter(x=>x.classCode===classCode); },
  subscribe(classCode,fn){ this._subs.add(fn); return ()=>this._subs.delete(fn); },
  async wipe(){ localStorage.removeItem(KEY); this._fire(); }
};

/* ---------- firebase (Firestore + Auth, compat SDK) ----------
   Uses the Ate Your Homework Firebase project, so KeepMe shares sign-in with the Teacher and Student Portals.
   Layout: snapgapClasses/{code}  (ownerUid = the teacher's AYH account)
             /students/{uid}      (one per student account; app id is CODE_uid)
             /tasks/{id}  /messages/{id}  /done/{id}                                         */
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>rej(new Error('load '+src)); document.head.appendChild(s); }); }
const FB_VER='10.12.2';
const SUBS=['students','tasks','messages','done'];
const clean=o=>JSON.parse(JSON.stringify(o));
const Fire = {
  mode:'firebase', db:null, auth:null, user:null, _code:{}, _owner:{},
  async init(cfg){
    if(!(g.firebase && firebase.auth && firebase.firestore)){
      await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app-compat.js`);
      await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth-compat.js`);
      await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-firestore-compat.js`);
    }
    if(!firebase.apps.length) firebase.initializeApp(cfg);
    if(g.KM_PREPARE_AUTH) g.KM_PREPARE_AUTH(firebase.app()); // App Store app: iOS-safe auth setup (see native.js)
    this.auth=firebase.auth(); this.db=firebase.firestore();
    if(g.SNAPGAP_EMULATOR){ this.db.useEmulator(g.SNAPGAP_EMULATOR.host, g.SNAPGAP_EMULATOR.firestore); this.auth.useEmulator(g.SNAPGAP_EMULATOR.auth); }
    // Wait for the saved session (an AYH portal sign-in on this site carries over).
    this.user=await new Promise(res=>{ const off=this.auth.onAuthStateChanged(u=>{ off(); res(u); }); });
    this.auth.onAuthStateChanged(u=>{ this.user=u; this._owner={}; });
    return this;
  },
  /* ----- accounts ----- */
  uidNow(){ return this.user? this.user.uid : null; },
  account(){ const u=this.user; return u? {uid:u.uid, anonymous:u.isAnonymous, name:u.displayName||'', email:u.email||''} : null; },
  async ensureUser(){ if(!this.user){ const r=await this.auth.signInAnonymously(); this.user=r.user; } return this.account(); },
  /* Google or Apple. Website: a pop-up. App: the native sign-in sheet (native.js), handed to this SDK as a credential.
     A this-device-only student is linked, so the creature comes along; if that Google/Apple account already
     has its own account, sign in to that one instead. */
  _provider(kind){
    if(kind==='apple'){ const p=new firebase.auth.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); return p; }
    const p=new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'}); return p;
  },
  async _nativeCredential(kind){
    const r=await g.KMNative.oauth(kind); // {idToken, accessToken, nonce}
    return kind==='apple'
      ? new firebase.auth.OAuthProvider('apple.com').credential({idToken:r.idToken, rawNonce:r.nonce})
      : firebase.auth.GoogleAuthProvider.credential(r.idToken, r.accessToken||null);
  },
  async oauth(kind){
    const native=!!g.KM_NATIVE;
    const cred=native? await this._nativeCredential(kind) : null, p=native? null : this._provider(kind);
    if(this.user && this.user.isAnonymous){
      try{ const r=native? await this.user.linkWithCredential(cred) : await this.user.linkWithPopup(p); this.user=r.user; return this.account(); }
      catch(e){ if(e.code!=='auth/credential-already-in-use' || !e.credential) throw e;
        const r=await this.auth.signInWithCredential(e.credential); this.user=r.user; return this.account(); }
    }
    const r=native? await this.auth.signInWithCredential(cred) : await this.auth.signInWithPopup(p); this.user=r.user; return this.account();
  },
  google(){ return this.oauth('google'); },
  async email(email, pw, create){
    const r = create? await this.auth.createUserWithEmailAndPassword(email,pw) : await this.auth.signInWithEmailAndPassword(email,pw);
    this.user=r.user; return this.account();
  },
  async resetPassword(email){ await this.auth.sendPasswordResetEmail(email); },
  /* Keep a this-device-only creature by turning the anonymous account into an email account (same uid). */
  async linkEmail(email, pw){
    const cred=firebase.auth.EmailAuthProvider.credential(email,pw);
    if(this.user && this.user.isAnonymous){ const r=await this.user.linkWithCredential(cred); this.user=r.user; return this.account(); }
    return this.email(email,pw,true);
  },
  provider(){ const u=this.user; if(!u || u.isAnonymous) return 'anonymous'; const ids=(u.providerData||[]).map(p=>p.providerId);
    return ids.includes('apple.com')? 'apple' : ids.includes('password')? 'password' : 'google'; },
  // Firebase only lets an account delete itself a few minutes after signing in.
  needsReauth(){ const u=this.user; if(!u || u.isAnonymous) return false; const t=Date.parse((u.metadata||{}).lastSignInTime||0); return !t || Date.now()-t > 4*60*1000; },
  async reauth(pw){
    const u=this.user; if(!u) return;
    const kind=this.provider();
    if(kind==='password') await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pw));
    else if(g.KM_NATIVE) await u.reauthenticateWithCredential(await this._nativeCredential(kind));
    else await u.reauthenticateWithPopup(this._provider(kind));
  },
  /* Apple's rule: deleting an account that signed in with Apple also cancels that Apple sign-in. */
  async _revokeApple(accessToken){
    const a=this.auth._delegate;
    if(a && typeof a.revokeAccessToken==='function') return a.revokeAccessToken(accessToken);
    const idToken=await this.user.getIdToken();
    await fetch('https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key='+encodeURIComponent(firebase.app().options.apiKey),
      {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({providerId:'apple.com', tokenType:'ACCESS_TOKEN', token:accessToken, idToken})});
  },
  /* Deletes this account and its KeepMe data: the creature in classCode (if given) with its results,
     and every class this account owns with all its students, tasks, messages and results. */
  async deleteAccount(opts){
    opts=opts||{}; const u=this.user; if(!u) return;
    // 1. confirm who this is (Firebase wants a recent sign-in), and for Apple, cancel the Apple sign-in.
    //    Nothing is deleted until this step succeeds.
    let nativeDelete=false;
    if(this.provider()==='apple'){
      if(g.KM_NATIVE){ await g.KMNative.appleRevoke(); nativeDelete=true; } // native sign-in, revoke; the native session deletes the account below
      else { const r=await u.reauthenticateWithPopup(this._provider('apple')); const t=r.credential && r.credential.accessToken; if(t) await this._revokeApple(t); }
    } else if(this.needsReauth()) await this.reauth(opts.password);
    const zap=async q=>{ const s=await q.get(); for(const d of s.docs) await d.ref.delete(); };
    if(opts.classCode){
      const c=this.cls(opts.classCode);
      try{ await zap(c.collection('done').where('uid','==',u.uid)); }catch(e){ console.warn('delete results', e.code||e); }
      try{ await c.collection('students').doc(u.uid).delete(); }catch(e){ console.warn('delete creature', e.code||e); }
    }
    if(!u.isAnonymous){
      const mine=await this.db.collection('snapgapClasses').where('ownerUid','==',u.uid).get();
      for(const cd of mine.docs){ for(const col of SUBS) await zap(cd.ref.collection(col)); await cd.ref.delete(); }
    }
    if(nativeDelete){ await g.KMNative.deleteNativeUser(); try{ await this.auth.signOut(); }catch(e){} }
    else await u.delete();
    this.user=null; this._owner={}; this._code={};
  },
  async signOut(){ await this.auth.signOut(); this.user=null; this._owner={}; },
  /* ----- paths ----- */
  cls(code){ return this.db.collection('snapgapClasses').doc(code); },
  docId(col,id){ return col==='students' && id.includes('_') ? id.slice(id.indexOf('_')+1) : id; },
  codeOf(col,id,obj){ return (obj&&obj.classCode) || this._code[col+'/'+id] || (id.includes('_')? id.slice(0,id.indexOf('_')) : null); },
  ref(col,id,obj){
    if(col==='classes') return this.cls(id);
    const code=this.codeOf(col,id,obj); if(!code) throw new Error('KeepMe: unknown class for '+col+'/'+id);
    return this.cls(code).collection(col).doc(this.docId(col,id));
  },
  remember(col,obj){ if(obj && obj.id && obj.classCode) this._code[col+'/'+obj.id]=obj.classCode; if(col==='classes' && obj) this._owner[obj.id]= !!this.user && obj.ownerUid===this.user.uid; return obj; },
  isOwner(code){ return this._owner[code]===true; },
  /* ----- data ----- */
  async get(col,id){
    if(!id) return null;
    try{ const s=await this.ref(col,id).get(); return s.exists? this.remember(col,s.data()) : null; }
    catch(e){ if(e.code==='permission-denied') return null; throw e; }
  },
  async put(col,obj){
    const o=clean(obj);
    if((col==='students'||col==='done') && !o.uid && this.user) o.uid=this.user.uid;
    await this.ref(col,o.id,o).set(o); this.remember(col,o); return obj;
  },
  async patch(col,id,p){ await this.ref(col,id).set(clean(p),{merge:true}); return this.get(col,id); },
  async del(col,id){ await this.ref(col,id).delete(); },
  query(col,code){
    let q=this.cls(code).collection(col);
    if(col==='done' && !this.isOwner(code)) q=q.where('uid','==',this.uidNow()||'-');
    return q;
  },
  async list(col,code){
    if(col==='students' && !this.isOwner(code)) return [];
    const q=await this.query(col,code).get(); return q.docs.map(d=>this.remember(col,d.data()));
  },
  async listMyClasses(){
    if(!this.user || this.user.isAnonymous) return [];
    const q=await this.db.collection('snapgapClasses').where('ownerUid','==',this.user.uid).get();
    return q.docs.map(d=>this.remember('classes',d.data()));
  },
  subscribe(code,fn){
    let t=null; const ping=()=>{ clearTimeout(t); t=setTimeout(fn,150); };
    // each listener skips its own first snapshot, since the screen has just loaded that data
    const watch=(ref,label)=>{ let seen=false; return ref.onSnapshot(()=>{ if(seen) ping(); seen=true; }, e=>console.warn('snapgap '+label, e.code||e)); };
    const cols=SUBS.filter(c=>c!=='students' || this.isOwner(code));
    const offs=cols.map(col=>watch(this.query(col,code), col));
    offs.push(watch(this.cls(code), 'class'));
    return ()=>offs.forEach(o=>o());
  },
  async wipe(){}
};

const DEMO = /[?&]demo=1\b/.test(location.search);
const Store = {
  impl:Local,
  get mode(){ return this.impl.mode; },
  get demo(){ return DEMO; },
  async init(){
    const cfg=g.SNAPGAP_FIREBASE;
    if(cfg && cfg.apiKey && !DEMO){
      try{ this.impl=await Fire.init(cfg); return this; }catch(e){ console.warn('Firebase unavailable, using local mode', e); }
    }
    this.impl=await Local.init(); return this;
  },
  uid, code6,
  /* accounts (Firebase mode only; local mode has no sign-in) */
  account(){ return this.impl.account? this.impl.account() : null; },
  ensureUser(){ return this.impl.ensureUser? this.impl.ensureUser() : Promise.resolve(null); },
  google(){ return this.impl.google(); },
  email(e,p,c){ return this.impl.email(e,p,c); },
  resetPassword(e){ return this.impl.resetPassword(e); },
  linkEmail(e,p){ return this.impl.linkEmail(e,p); },
  oauth(k){ return this.impl.oauth(k); },
  provider(){ return this.impl.provider? this.impl.provider() : 'local'; },
  needsReauth(){ return this.impl.needsReauth? this.impl.needsReauth() : false; },
  reauth(p){ return this.impl.reauth(p); },
  deleteAccount(o){ return this.impl.deleteAccount? this.impl.deleteAccount(o) : Promise.resolve(); },
  signOut(){ return this.impl.signOut? this.impl.signOut() : Promise.resolve(); },
  // New student ids: random in local mode; CLASSCODE_uid in Firebase mode (one creature per account per class).
  studentIdFor(code){ const a=this.account(); return (this.mode==='firebase' && a)? code+'_'+a.uid : uid(); },
  // classes keyed by join code
  async createClass({name, teacher}){
    let code=code6(); while(await this.impl.get('classes',code)) code=code6();
    const c={id:code, code, classCode:code, name, teacher, created:Date.now(), settings:{reminderHour:16, canFaint:true}};
    if(this.mode==='firebase'){ const a=this.account(); c.ownerUid=a.uid; c.ownerEmail=a.email||''; }
    else c.teacherKey=code6();
    await this.impl.put('classes',c); return c;
  },
  listMyClasses(){ return this.impl.listMyClasses? this.impl.listMyClasses() : Promise.resolve([]); },
  isOwner(cls){ if(!cls) return false; if(this.mode!=='firebase') return true; const a=this.account(); return !!a && cls.ownerUid===a.uid; },
  getClass(code){ return this.impl.get('classes',(code||'').toUpperCase().trim()); },
  patchClass(code,p){ return this.impl.patch('classes',code,p); },
  listStudents(code){ return this.impl.list('students',code); },
  getStudent(id){ return this.impl.get('students',id); },
  putStudent(s){ return this.impl.put('students',s); },
  patchStudent(id,p){ return this.impl.patch('students',id,p); },
  delStudent(id){ return this.impl.del('students',id); },
  listTasks(code){ return this.impl.list('tasks',code); },
  putTask(t){ return this.impl.put('tasks',t); },
  delTask(id){ return this.impl.del('tasks',id); },
  listMessages(code){ return this.impl.list('messages',code); },
  putMessage(m){ return this.impl.put('messages',m); },
  delMessage(id){ return this.impl.del('messages',id); },
  listDone(code){ return this.impl.list('done',code); },
  putDone(d){ return this.impl.put('done',d); },
  subscribe(code,fn){ return this.impl.subscribe(code,fn); },
  wipe(){ return this.impl.wipe(); }
};
g.SGStore = Store;
})(window);
