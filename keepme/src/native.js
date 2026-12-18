/* KeepMe native bridge. On the website this does nothing (KM_NATIVE is false).
   In the App Store app (Capacitor), it swaps browser-only features for native ones:
   local notifications for creature reminders, the share sheet for exported files,
   and an iOS-safe Firebase Auth setup. Plugins are reached through Capacitor.Plugins,
   so the web files need no build step. */
(function(){
"use strict";
const CAP=window.Capacitor;
const NATIVE=!!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
window.KM_NATIVE=NATIVE;
const P=()=> (CAP && CAP.Plugins) || {};
const REMINDER_ID=1001;

const KMNative={
  native:NATIVE,

  /* ----- notifications ----- */
  async notifPerm(){
    const LN=P().LocalNotifications; if(!LN) return 'unsupported';
    try{ const r=await LN.checkPermissions(); return r.display==='granted'?'granted':r.display==='denied'?'denied':'default'; }catch(e){ return 'unsupported'; }
  },
  async notifRequest(){
    const LN=P().LocalNotifications; if(!LN) return 'unsupported';
    try{ const r=await LN.requestPermissions(); return r.display==='granted'?'granted':'denied'; }catch(e){ return 'denied'; }
  },
  async notifyNow(title, body){
    const LN=P().LocalNotifications; if(!LN) return;
    try{ await LN.schedule({notifications:[{id:Math.floor(Math.random()*1e6)+2000, title, body, schedule:{at:new Date(Date.now()+1000)}}]}); }catch(e){ console.warn('notify', e); }
  },
  /* One daily reminder at the student's reminder hour: today if that time is still ahead, otherwise tomorrow. */
  async scheduleReminder(hour, title, body){
    const LN=P().LocalNotifications; if(!LN) return;
    try{
      if((await KMNative.notifPerm())!=='granted') return;
      await LN.cancel({notifications:[{id:REMINDER_ID}]});
      const at=new Date(); at.setHours(hour,0,0,0);
      if(at.getTime()<=Date.now()+60*1000) at.setDate(at.getDate()+1);
      await LN.schedule({notifications:[{id:REMINDER_ID, title, body, schedule:{at, allowWhileIdle:true}}]});
    }catch(e){ console.warn('reminder', e); }
  },
  async cancelReminders(){
    const LN=P().LocalNotifications; if(!LN) return;
    try{ await LN.cancel({notifications:[{id:REMINDER_ID}]}); }catch(e){}
  },

  /* ----- Google and Apple sign-in (native sheet; the web SDK signs in with the result) ----- */
  async oauth(kind){
    const FA=P().FirebaseAuthentication; if(!FA) throw new Error('Sign-in is not available.');
    const r= kind==='apple'? await FA.signInWithApple({skipNativeAuth:true}) : await FA.signInWithGoogle({skipNativeAuth:true});
    const c=(r&&r.credential)||{};
    if(!c.idToken) throw new Error('Sign-in did not finish.');
    return {idToken:c.idToken, accessToken:c.accessToken, nonce:c.nonce};
  },
  /* Account deletion for Apple accounts: sign in natively (this also counts as the recent sign-in),
     then cancel the Apple sign-in, as Apple requires. deleteNativeUser() then deletes the account. */
  async appleRevoke(){
    const FA=P().FirebaseAuthentication; if(!FA) throw new Error('Sign-in is not available.');
    const r=await FA.signInWithApple({skipNativeAuth:false});
    const code=r&&r.credential&&r.credential.authorizationCode;
    if(code) await FA.revokeAccessToken({token:code});
  },
  async deleteNativeUser(){
    const FA=P().FirebaseAuthentication; if(!FA) return;
    await FA.deleteUser();
    try{ await FA.signOut(); }catch(e){}
  },

  /* ----- files: returns true when the share sheet handled it ----- */
  async saveFile(name, text){
    const FS=P().Filesystem, SH=P().Share;
    if(!NATIVE || !FS || !SH) return false;
    try{
      const r=await FS.writeFile({path:name, data:text, directory:'CACHE', encoding:'utf8'});
      await SH.share({title:name, files:[r.uri]});
    }catch(e){ if(!/cancel/i.test(String(e&&e.message))) console.warn('share', e); }
    return true;
  }
};
window.KMNative=KMNative;

/* Firebase Auth in an iOS web view: keep the session in IndexedDB and skip the popup
   helper (it loads an iframe that never answers inside the app). The app bundle
   provides KM_FIREBASE_AUTH_INIT; on the website it's absent and nothing changes. */
window.KM_PREPARE_AUTH=function(app){
  if(NATIVE && typeof window.KM_FIREBASE_AUTH_INIT==='function'){
    try{ window.KM_FIREBASE_AUTH_INIT(app); }catch(e){ console.warn('auth init', e); }
  }
};
})();
