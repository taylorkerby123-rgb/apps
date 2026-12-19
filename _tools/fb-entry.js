// Firebase for the teacher tool apps that use accounts (tools.json "firebase": true), bundled to www/_app/fb.js
// and loaded before the page's own scripts. The website code then finds Firebase already loaded and uses it as is.
// Inside the app (Capacitor) it also:
//  - sets up Auth for an iOS web view (IndexedDB, no pop-up helper, which hangs in the app)
//  - turns Google and Apple pop-up sign-in into the native sign-in sheets (@capacitor-firebase/authentication),
//    including any extra Google scopes (Drive, Classroom) and their access token
//  - exposes AYHNativeAuth for Apple's account-deletion rule (revoke the Apple sign-in, delete natively)
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';
import { initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';

window.firebase = firebase;
const CAP = window.Capacitor;
const NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());

if (NATIVE) {
  const FA = () => {
    const p = CAP.Plugins && CAP.Plugins.FirebaseAuthentication;
    if (!p) throw Object.assign(new Error('Sign-in is not available.'), { code: 'auth/operation-not-supported-in-this-environment' });
    return p;
  };

  const init = firebase.initializeApp.bind(firebase);
  firebase.initializeApp = function (...args) {
    const app = init(...args);
    try { initializeAuth(app._delegate || app, { persistence: indexedDBLocalPersistence }); } catch (e) { /* already set up */ }
    return app;
  };

  async function nativeCredential(provider) {
    const id = provider && provider.providerId;
    if (id === 'apple.com') {
      const r = await FA().signInWithApple({ skipNativeAuth: true });
      const c = (r && r.credential) || {};
      return new firebase.auth.OAuthProvider('apple.com').credential({ idToken: c.idToken, rawNonce: c.nonce });
    }
    if (id === 'google.com') {
      const scopes = (provider.getScopes ? provider.getScopes() : []).filter(s => /^https:/.test(s));
      const r = await FA().signInWithGoogle({ skipNativeAuth: true, scopes });
      const c = (r && r.credential) || {};
      return firebase.auth.GoogleAuthProvider.credential(c.idToken, c.accessToken || null);
    }
    throw Object.assign(new Error('This sign-in is not available in the app.'), { code: 'auth/operation-not-supported-in-this-environment' });
  }
  // Callers read result.credential.accessToken for Drive and Classroom; keep the token we got.
  const withCred = (r, cred) => { if (r && (!r.credential || !r.credential.accessToken)) { try { r.credential = cred; } catch (e) {} } return r; };

  const A = firebase.auth.Auth.prototype;
  A.signInWithPopup = async function (p) { const c = await nativeCredential(p); return withCred(await this.signInWithCredential(c), c); };
  A.signInWithRedirect = A.signInWithPopup;
  const U = firebase.User && firebase.User.prototype;
  if (U) {
    U.linkWithPopup = async function (p) { const c = await nativeCredential(p); return withCred(await this.linkWithCredential(c), c); };
    U.reauthenticateWithPopup = async function (p) { const c = await nativeCredential(p); return withCred(await this.reauthenticateWithCredential(c), c); };
    U.linkWithRedirect = U.linkWithPopup;
    U.reauthenticateWithRedirect = U.reauthenticateWithPopup;
  }

  window.AYHNativeAuth = {
    // Apple's rule: deleting an account that used Sign in with Apple also ends that Apple sign-in.
    // Signs in natively (this also counts as the recent sign-in Firebase wants), then revokes.
    async appleRevoke() {
      const r = await FA().signInWithApple({ skipNativeAuth: false });
      const code = r && r.credential && r.credential.authorizationCode;
      if (code) await FA().revokeAccessToken({ token: code });
    },
    async deleteNativeUser() { await FA().deleteUser(); try { await FA().signOut(); } catch (e) {} },
  };
}
