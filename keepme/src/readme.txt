SNAPGAP · creature-care edition
================================
Each student adopts a study buddy (otter, frog, flamingo, or hummingbird), names it, and dresses it up.
The app treats it as a real animal living in the device. It stays healthy only when they pass the care tasks their teacher assigns.
Teachers get a dashboard for tasks, review runs, messages, and results.


WHAT'S IN THIS FOLDER
---------------------
index.html            The whole app (landing, student handheld, teacher dashboard)
app.js                Screens, games, dashboard
core.js               Schedules, creature care simulation, question picking, creature voice
langs.js              Spanish conjugation generator + Chinese HSK 1 drills
sprites.js            Pixel art for the 4 creatures, accessories, food
store.js              Data layer (this browser only, or Firebase sync)
config.js             <- the one file you edit to turn on cross-device sync
sw.js                 Offline support + background reminders + push-ready
packs/*.json          5,648 questions from the 33 KeepMe subjects
pack-index.json       Subject list for the teacher's task builder
manifest.webmanifest  Home-screen app info; icons/ has the otter app icons


DEPLOY ON NETLIFY (same as before)
----------------------------------
1. Unzip.
2. Netlify > your site > Deploys > drag the unzipped "keepme" FOLDER (not the zip) onto the page.
3. Open the site. Without step 4 it runs in single-device mode: perfect for trying it,
   but a teacher's class only exists in the browser that made it.


TURN ON CROSS-DEVICE SYNC (needed for real classes)
---------------------------------------------------
Uses Firebase, which you already use for the Retro Review leaderboard.
1. console.firebase.google.com > your project (or a new one) > Add app > Web. Copy the config object.
2. Build > Authentication > Sign-in method > enable "Anonymous".
3. Build > Firestore Database > Create database.
4. Paste the config into config.js:
     window.SNAPGAP_FIREBASE = { apiKey:"...", authDomain:"...", projectId:"...", appId:"..." };
5. Firestore > Rules. Starter rules (signed-in devices only; tighten before wide release):

   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /{col}/{id} {
         allow read, write: if request.auth != null && col.matches('sg_.*');
       }
     }
   }

   Before a public launch, move teacher actions (tasks, messages) behind real teacher accounts
   (Firebase email sign-in) so a student can't write to those collections.
6. Authentication > Settings > Authorized domains: add ateyourhomework.com and your netlify.app domain.
7. Redeploy.


NOTIFICATIONS: WHAT WORKS WHERE
-------------------------------
- App open or in a background tab (all browsers): the creature pops a banner and, if allowed,
  a system notification. Messages, nudges, and new tasks go out right away; reminders go out
  after the student's reminder time (teacher sets the default; students can change theirs).
- Android / desktop Chrome with KeepMe installed to the home screen: sw.js checks about hourly
  even when the app is closed and sends the creature's reminder (Periodic Background Sync).
- iPhone: Apple only delivers notifications to closed apps through server push. sw.js already
  handles push messages ({title, body, url}); the missing piece is a small scheduled sender
  (Firebase Cloud Messaging + a Netlify scheduled function). That's the next build step.


HOW THE CREATURE WORKS
----------------------
- Three meters: FOOD, PLAY, BATH. Each drops about 60% per school day.
- A "school day" is any day the class has a task assigned. Weekends and breaks are naps: no loss.
- Passing a task refills the meters that task gives (teacher picks; default by activity).
- Egg hatches on the first passed task. Baby after 1 care day, kid at 5, grown at 20.
- A full school day with every meter at zero = fainted (teacher can turn fainting off).
  Passing any task revives it. Nothing is ever lost or deleted.


TEACHER TOOLS
-------------
- Review runs: repeat on chosen weekdays between two dates (e.g., the whole semester).
  Questions rotate with spacing per student: missed ones first, then unseen ones.
- One-time tasks: open on a date, due on a date.
- Content: your own questions (multiple choice or typed, with bulk paste),
  the KeepMe library (33 subjects), Spanish conjugation, Chinese HSK 1.
- Activities: Quick Quiz, Snack Drop, Bubble Bath, Match Up.
- Messages: announcements and assignments land in MAIL, and the creature reads them aloud.
  "Nudge" sends a reminder only through creatures.
- Results: 7-day pass grid per task, CSV download, JSON export.

Paste formats for "My own questions":
  Question | right answer | wrong | wrong        (multiple choice)
  Prompt = answer ; another accepted answer      (typed)

Spanish: 48 verbs (regular, spelling-change, stem-changing, irregular) across Presente,
Pretérito, Imperfecto, Futuro, Condicional, Presente de subjuntivo. Accents can be forgiven
or required. Chinese: 149 HSK 1 words with meaning, character, tone-pick, and typed pinyin
(tone marks or numbers both work).


PUTTING IT INSIDE ATEYOURHOMEWORK.COM
-------------------------------------
Copy this folder into the AYH site as /keepme/ (ateyourhomework.com/keepme/).
All paths are relative, so it works from a subfolder with no changes.
Link "For Teachers" > KeepMe to /keepme/#/teacher and "For Students" to /keepme/#/student.
