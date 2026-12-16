# Favored: steps to the App Store

Your Apple account, the "AYH App Store Connect" key and Codemagic signing are already set up, so this is shorter than a first app.
Favored differs from the games in two ways: no ads, and it needs Firebase push notifications. It also runs on iPad, so the frame display works on an iPad on the wall.

## 1. Apple (developer.apple.com)
1. **Identifiers > +** > App IDs > App. Description "Favored", explicit bundle ID `com.ateyourhomework.favored`.
   Under Capabilities, check **Push Notifications**. Register.
2. **Keys > +**: name "Favored push", check **Apple Push Notifications service (APNs)**. Register, download the `.p8`
   (one download only), and note its **Key ID** and your **Team ID** (top right).

## 2. App Store Connect
**Apps > + New App**: iOS, name "Favored: Family Rankings", bundle ID `com.ateyourhomework.favored`, SKU `favored`, Full Access.

## 3. Firebase (project "favored")
1. Upgrade to the **Blaze** plan (needed for push). Set a $5 budget alert; a family app stays in the free allowance.
2. **Project settings > General > Add app > iOS**: bundle ID `com.ateyourhomework.favored`. Skip the download and SDK steps.
   Copy the **App ID** (`1:710536597237:ios:...`) and paste it into `FIREBASE_IOS_APP_ID` in the favored workflow in `codemagic.yaml` (or send it to Claude).
3. **Project settings > Cloud Messaging > Apple app configuration**: upload the APNs `.p8` with its Key ID and Team ID.
4. Deploy the push function and security rules from Google Cloud Shell (shell.cloud.google.com, same Google account):
   ```
   git clone https://github.com/taylorkerby123-rgb/apps && cd apps/favored/firebase
   npm install --prefix functions
   npx -y firebase-tools@latest login --no-localhost
   npx -y firebase-tools@latest deploy --only functions,firestore:rules
   ```
   (Cloud Shell will ask you to sign in to GitHub because the repo is private; use a personal access token as the password.)

## 4. Build
Codemagic > Applications > apps > **Start new build**: branch main, workflow **Favored iOS to TestFlight**.

## 5. TestFlight
Install from TestFlight. Sign up as a parent on one device and as a kid on another (family code from the parent's menu).
Publish a change and check that the kid's phone gets a push.

## 6. Listing and review
Everything to paste is in `store/LISTING.md`; screenshots are in `store/screenshots` (iPhone 6.9-inch and iPad 13-inch).
Use Favored's own privacy and support pages (listed there), not the AYH ones: Favored collects account data that the AYH pages don't cover.
Create the two demo accounts named in the review notes before you submit.

## Updating later
The app is `src/index.html` (the same file as the website). Edit it, commit, and run the workflow again.
