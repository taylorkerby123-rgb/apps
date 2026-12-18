// Firebase for the KeepMe app, bundled so the app never loads it from the web.
// KeepMe's data layer (src/store.js) uses the compat SDK, the same as the website.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import { initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';

window.firebase = firebase;
// Called by native.js right after initializeApp: sets up Auth without the popup helper,
// which hangs inside an iOS web view. The compat Auth then reuses this instance.
window.KM_FIREBASE_AUTH_INIT = (app) => initializeAuth(app._delegate || app, { persistence: indexedDBLocalPersistence });
