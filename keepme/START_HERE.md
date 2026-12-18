# KeepMe: steps to the App Store

KeepMe is SnapGap renamed. The app is the same code as ateyourhomework.com/keepme (copied into `src/`), with a few app-only swaps in `native.js`:
- No ads (students use it), so the Age Rating answer for Advertising is **No**.
- iPhone and iPad. The handheld and welcome screen scale up on iPad.
- No Google sign-in in the app. Apple requires Sign in with Apple next to any Google button, so the app uses email and password instead. Teachers sign in with their Ate Your Homework email account. Students can join with no account ("this device only") or add an email to keep their creature on every device.
- Reminders are local notifications that the phone schedules (no push setup, no Firebase Blaze).
- Accounts can be deleted inside the app (Apple requires this): students under Settings > DELETE MY ACCOUNT, teachers under Account on the class list or in a class's Settings tab.
- Exports (results CSV, class JSON) open the share sheet.

## 1. Apple (developer.apple.com)
**Identifiers > +** > App IDs > App. Description "KeepMe", explicit bundle ID `com.ateyourhomework.keepme`. No extra capabilities. Register.

## 2. App Store Connect
**Apps > + New App**: platform iOS, name **KeepMe: Study Buddy** (plain "KeepMe" may already be taken), bundle ID `com.ateyourhomework.keepme`, SKU `ayh-keepme`, Full Access.
Make this record before the first build (Codebreaker's first build failed without it).

## 3. Firebase (project "ate-your-homework")
Nothing new to set up. KeepMe uses the site's project and the same `snapgapClasses` data, so classes made on the website open in the app and the other way around.
Check one thing in **Firestore > Rules**: account deletion needs a student to be able to delete their own `students/{uid}` doc and their own `done` docs, and a teacher to delete everything under a class they own. If a delete is refused, the app shows "Couldn't delete everything" and leaves the account in place.

## 4. Build
Codemagic > Applications > apps > **Start new build**: branch main, workflow **KeepMe iOS to TestFlight**.

## 5. TestFlight
Install on your iPhone and check:
1. Teacher: sign in with your AYH email, create a class, add a care task.
2. Student (a second device, or sign out): join with the class code, hatch a creature, finish a task.
3. Settings > LET [NAME] MESSAGE ME, then SEND A TEST. A notification should appear.
4. Delete a throwaway student account and a throwaway teacher account.

## 6. Listing and review
Everything to paste is in `store/LISTING.md`. Screenshots are in `store/screenshots` (iPhone 1206 x 2622 and iPad 2064 x 2752).
Before you submit, make the demo accounts named in the review notes and record the iPhone screen recording (start it inside the app; trim before any share sheet).

## Updating later
Change the app on the website (`site/keepme` in the ateyourhomework repo), copy that folder into `keepme/src` here, and run the workflow again. Keep `src/ayh-config.js` (the site's Firebase settings).
