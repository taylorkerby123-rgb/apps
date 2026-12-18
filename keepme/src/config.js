/* KeepMe configuration.
   On ateyourhomework.com, KeepMe uses the site's one Firebase project: index.html loads
   /courses/assets/ayh-config.js first, and the line below picks up window.AYH_CONFIG.firebase.
   Teachers sign in with their Ate Your Homework account (the same one as the Teacher Portal).
   If that file isn't there (a copy hosted somewhere else), KeepMe runs in single-device mode.
   To force single-device demo mode on the live site, open /keepme/?demo=1 */
window.SNAPGAP_FIREBASE = (window.AYH_CONFIG && window.AYH_CONFIG.firebase) || window.SNAPGAP_FIREBASE || null;
