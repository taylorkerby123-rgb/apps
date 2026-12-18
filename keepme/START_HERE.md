# KeepMe: steps to the App Store

KeepMe is SnapGap renamed. The app is the same code as ateyourhomework.com/keepme (copied into `src/`), with a few app-only swaps in `native.js`:
- No ads (students use it), so the Age Rating answer for Advertising is **No**.
- iPhone and iPad. The handheld and welcome screen scale up on iPad.
- Sign-in: Google, Apple, or email, in the app and on the website (Apple requires Sign in with Apple wherever Google is offered). The app uses the native Google and Apple sheets and passes the result to the same Firebase project, so one account works everywhere: KeepMe, the Teacher Portal and the Student Portal. Students can still join with no account ("this device only") and connect one later in Settings.
- Reminders are local notifications that the phone schedules (no push setup, no Firebase Blaze).
- Accounts can be deleted inside the app (Apple requires this): students under Settings > DELETE MY ACCOUNT, teachers under Account on the class list or in a class's Settings tab. For an Apple account, deleting also ends its Sign in with Apple (another Apple rule); the app asks for Face ID / the Apple sheet once to do that.
- Exports (results CSV, class JSON) open the share sheet.

## 1. Apple (developer.apple.com > Certificates, Identifiers & Profiles)
1. **Identifiers > +** > App IDs > App. Description "KeepMe", explicit bundle ID `com.ateyourhomework.keepme`.
   Under Capabilities, check **Sign In with Apple** (leave it as a primary App ID). Register.
2. **Identifiers > +** > **Services IDs**. Description "Ate Your Homework sign-in", identifier `com.ateyourhomework.signin`. Register, then open it,
   check **Sign In with Apple**, click **Configure**:
   - Primary App ID: KeepMe (`com.ateyourhomework.keepme`)
   - Domains: `ate-your-homework.firebaseapp.com` and `ateyourhomework.com`
   - Return URL: `https://ate-your-homework.firebaseapp.com/__/auth/handler`
   Save, then Continue and Save again. (This is what lets the website show the Apple button.)
3. **Keys > +**: name "AYH Sign in with Apple", check **Sign In with Apple**, Configure > primary App ID KeepMe. Register and
   download the `.p8` (one download only). Note the **Key ID** and your **Team ID** (top right of the page).

## 2. App Store Connect
**Apps > + New App**: platform iOS, name **KeepMe: Study Buddy** (plain "KeepMe" may already be taken), bundle ID `com.ateyourhomework.keepme`, SKU `ayh-keepme`, Full Access.
Make this record before the first build (Codebreaker's first build failed without it).

## 3. Firebase (project "ate-your-homework")
KeepMe uses the site's project and the same `snapgapClasses` data, so classes made on the website open in the app and the other way around.
1. **Authentication > Sign-in method > Add new provider > Apple**. Enable it and fill in: Services ID `com.ateyourhomework.signin`,
   Apple team ID, Key ID, and the contents of the `.p8` file. Save. (Google and Email/Password are already on.)
2. **Project settings > General > Add app > iOS**: bundle ID `com.ateyourhomework.keepme`, nickname "KeepMe iOS".
   Download **GoogleService-Info.plist** and skip the remaining SDK steps.
3. Put that file in the repo in place of the placeholder: on GitHub, open `keepme/ios/App/App/` on the `keepme` branch
   (or `main` after you merge), **Add file > Upload files**, drop in GoogleService-Info.plist, and commit. Or send it to Claude.
   The build stops with a clear message until the real file is there.
Check one thing in **Firestore > Rules**: account deletion needs a student to be able to delete their own `students/{uid}` doc and their own `done` docs, and a teacher to delete everything under a class they own. If a delete is refused, the app shows "Couldn't delete everything" and leaves the account in place.

## 4. Merge the website PR
The Apple button on the website (KeepMe, Teacher Portal, Student Portal) and the updated privacy policy go live when you merge `keepme-rename`.

## 5. Build
Codemagic > Applications > apps > **Start new build**: branch main, workflow **KeepMe iOS to TestFlight**.

## 6. TestFlight
Install on your iPhone and check:
1. Teacher: sign in with Google, then sign out and try Apple; create a class, add a care task. Then sign in on ateyourhomework.com with the same Apple ID and open the class.
2. Student (a second device, or sign out): join with the class code, hatch a creature, finish a task.
3. Settings > LET [NAME] MESSAGE ME, then SEND A TEST. A notification should appear.
4. Delete a throwaway student account and a throwaway teacher account.

## 7. Listing and review
Everything to paste is in `store/LISTING.md`. Screenshots are in `store/screenshots` (iPhone 1206 x 2622 and iPad 2064 x 2752).
Before you submit, make the demo accounts named in the review notes and record the iPhone screen recording (start it inside the app; trim before any share sheet).

## Updating later
Change the app on the website (`site/keepme` in the ateyourhomework repo), copy that folder into `keepme/src` here, and run the workflow again. Keep `src/ayh-config.js` (the site's Firebase settings).
