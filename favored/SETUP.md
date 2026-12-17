# Favored: getting it onto the App Store (no Mac needed)

You'll do this once. It takes an afternoon, mostly waiting on Apple and Firebase screens.

## 1. Put this project on GitHub
1. Create a free account at github.com if you don't have one.
2. Create a new **private** repository named `favored-app` (leave "Add a README" unchecked).
3. Upload every file in this folder (drag the folder contents onto the repository page, then Commit).

## 2. Apple Developer portal (developer.apple.com/account)
1. **Certificates, Identifiers & Profiles > Identifiers > +** > App IDs > App.
   - Description: Favored. Bundle ID (Explicit): `com.taylorkerby.favored`.
   - Under Capabilities, check **Push Notifications**. Register.
2. **Keys > +**: name it "Favored push", check **Apple Push Notifications service (APNs)**, Continue, Register.
   Download the `.p8` file (you can only download it once) and note the **Key ID** and your **Team ID** (top right of the page).

## 3. App Store Connect (appstoreconnect.apple.com)
1. **Apps > + > New App**: Platform iOS, Name "Favored: Family Rankings", language English (U.S.),
   Bundle ID `com.taylorkerby.favored`, SKU `favored-ios`. Full access.
2. Open the app > **App Information** and copy the **Apple ID** number (about 10 digits).
3. **Users and Access > Integrations > App Store Connect API > Team Keys > +**: name "Codemagic", access **App Manager**.
   Download the `.p8` file and note the **Issuer ID** and **Key ID**.

## 4. Firebase (console.firebase.google.com, project "favored")
1. **Upgrade to the Blaze plan** (bottom left). Push notifications need Cloud Functions, which require Blaze.
   A family app this size stays inside the free allowance; set a budget alert of $5 to be safe.
2. **Project settings > General > Add app > iOS**: bundle ID `com.taylorkerby.favored`, nickname Favored.
   Skip the download and SDK steps. Copy the **App ID** it shows (looks like `1:710536597237:ios:...`).
3. **Project settings > Cloud Messaging > Apple app configuration > APNs Authentication Key > Upload**:
   the `.p8` from step 2.2, with its Key ID and your Team ID.
4. Deploy the push function and the updated security rules from Google Cloud Shell (runs in your browser):
   - Open shell.cloud.google.com and sign in with the same Google account.
   - Click the three-dot menu > **Upload**, and upload the `firebase` folder from this project (zip it first if needed, then `unzip`).
   - Run:
     ```
     cd firebase
     npm install --prefix functions
     npx -y firebase-tools@latest login --no-localhost
     npx -y firebase-tools@latest deploy --only functions,firestore:rules
     ```

## 5. Codemagic (codemagic.io, sign in with GitHub)
1. **Teams > Integrations > Developer Portal > Manage keys > Add key**: name it exactly `Favored ASC key`,
   and enter the Issuer ID, Key ID and `.p8` from step 3.3.
2. **Add application** > choose the `favored-app` repository > project type "Other" (it reads `codemagic.yaml`).
3. In GitHub, edit `codemagic.yaml` and fill in the two lines marked **FILL ME**:
   `APP_STORE_APPLE_ID` (step 3.2) and `FIREBASE_IOS_APP_ID` (step 4.2). Commit.
4. In Codemagic, **Start new build** > workflow "Favored iOS release". About 15 minutes later the build appears in
   App Store Connect > TestFlight.

## 6. Test on your iPhone with TestFlight
Install the TestFlight app, add yourself as an internal tester in App Store Connect > TestFlight, and install Favored.
Sign up as a parent on one phone and as a kid on another. Check that the kid gets a push when you publish a change.

## 7. Submit for review
Fill in the listing from `store/LISTING.md`, upload the screenshots in `store/screenshots`, pick the build, and submit.

## Updating the app later
Edit `src/index.html` (it's the same file as the website), commit to GitHub, and run the Codemagic build again.
Bump `MARKETING_VERSION` in Xcode settings only for big releases; build numbers go up automatically.
