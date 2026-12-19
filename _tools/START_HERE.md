# Teacher tools: steps to the App Store

Nine tools are packaged, one app each, iPhone and iPad, no ads, no accounts:
Calcupix, Be Sharp, Kneebone, Note Hop, Strung, GrammaGo, Iris, Practiced, Notekin.

Each app is the tool from ateyourhomework.com, copied into the app so it works offline, with the website
header and menu removed. Links to other website pages (Teacher Hub, KeepMe, Retro Review...) open in an
in-app Safari window, downloads open the share sheet, and Print uses AirPrint. Share links (Note Hop,
Iris, Practiced, Notekin) point to ateyourhomework.com, so students and parents open them on the website.

## For each tool (same steps as Tempo, minus AdMob)
1. **developer.apple.com > Identifiers > +**: App IDs > App, explicit bundle ID from the table. No capabilities.
2. **App Store Connect > Apps > + New App**: iOS, the store name and SKU from the table, Full Access.
   Make the record before the first build.
3. **Codemagic > Start new build**: branch main, workflow "<Tool> iOS to TestFlight".
4. **TestFlight**: install and try the main features (checklist below).
5. **Listing**: paste from the table and the descriptions below; screenshots are in `<tool>/store/screenshots`
   (iphone-1.png is 1206 x 2622, ipad-1.png is 2064 x 2752). One screenshot per size is the minimum; add more
   from TestFlight on your iPhone and iPad if you like (Claude can resize them).
6. Submit with review notes and a screen recording from a real iPhone (lessons from Tempo).

| Tool | Bundle ID | Store name | SKU | Subtitle |
|---|---|---|---|---|
| Calcupix | com.ateyourhomework.calcupix | Calcupix: Math Visuals | ayh-calcupix | Build and present math figures |
| Be Sharp | com.ateyourhomework.besharp | Be Sharp: Music Visuals | ayh-besharp | Staffs, symbols and theory art |
| Kneebone | com.ateyourhomework.kneebone | Kneebone: Anatomy Drawings | ayh-kneebone | Anatomy diagrams from parts |
| Note Hop | com.ateyourhomework.notehop | Note Hop: Read Music Notes | ayh-notehop | Learn the treble, bass and alto staff |
| Strung | com.ateyourhomework.strung | Strung: String Trainer | ayh-strung | Chords, notes and tuning by ear |
| GrammaGo | com.ateyourhomework.grammago | GrammaGo: Grammar Practice | ayh-grammago | Grammar mastery, then a game |
| Iris | com.ateyourhomework.iris | Iris: Leveled Readers | ayh-iris | French, German, Spanish, Mandarin |
| Practiced | com.ateyourhomework.practiced | Practiced: Music Practice Log | ayh-practiced | Assign, log and sign home practice |
| Notekin | com.ateyourhomework.notekin | Notekin: Flashcards & Games | ayh-notekin | Cards from your documents |

If a store name is taken, App Store Connect says so; add or change the words after the colon.

## Same for every tool
- **Category:** Education (primary). Secondary: Games > Educational for Note Hop and GrammaGo, Music for Be Sharp,
  Strung, Note Hop and Practiced, Productivity for the rest.
- **Age rating:** answer None / No to everything, including **Advertising: No**. Result 4+.
- **App Privacy:** Privacy URL https://ateyourhomework.com/privacy/ then **Data Not Collected**, and click **Publish**.
  (Everything stays on the device. Strung's microphone audio is analyzed on the device and never sent anywhere.)
- **Pricing:** Free. Remove China mainland. Uncheck Apple Silicon Mac and Vision Pro.
- **Support URL:** https://ateyourhomework.com/support/ . **Marketing URL:** https://ateyourhomework.com/tools/<tool>/
  (Strung: /tools/strung/). **Copyright:** 2026 Taylor Kerby. **Sign-in required:** No.
- **Review notes** (adjust the middle line per tool): "A free teacher tool from Ate Your Homework. No account is
  needed and nothing is collected. [What to try first.] Buttons that mention the Teacher Hub, KeepMe or other
  Ate Your Homework tools open our website in an in-app browser."

## Descriptions and what to check in TestFlight

**Calcupix.** Build math visuals from adjustable parts: set an angle to any degree, type an equation and watch it
graph, shade a fraction, or turn your own numbers into a bar graph or box plot. Label it, turn it into a worksheet,
or present it and draw on it live while you teach.
Check: drag a part onto the page, Present mode, Export image > Copy image.

**Be Sharp.** Type notes like C4q D4q E4h and Be Sharp writes them on a staff with the clef, key and time signature
you choose, with letter names, solfège or counts underneath. Add dynamics, repeats, a keyboard, chord charts or the
circle of fifths, then hand it out or present it and draw on it live.
Check: the music symbols draw (bundled font), Present mode.

**Kneebone.** Build anatomy and biology diagrams from ready-made parts, from cells and neurons to hearts, lungs and
bones. Label it, turn it into a worksheet, or present it and draw on it live while you teach.
Check: drag parts, labels, Present mode.

**Note Hop.** A note appears on the staff and students name it with letter buttons, a piano keyboard or the A to G
keys. Right answers play the note and move the frog along; wrong answers bring a memory trick. Treble, bass and
alto clef, ledger lines, and a 60-second challenge.
Check: sound plays, Copy a link with these settings.

**Strung.** Strung listens through the microphone while students play. Guitar, bass and ukulele players get chords
to play and tab songs scored note by note. Violin, viola, cello and double bass players read notes on their own
clef, and can import a piece, play it, and see every note marked for accuracy and intonation. A tuner covers all
seven instruments.
Check: the microphone prompt appears and a chord is heard, the tuner, Print a progress report (AirPrint).

**GrammaGo.** A short placement check finds where each student starts. Practice fills a mastery bar that rises
with right answers and falls with misses, and a full bar unlocks the Sentence Storm, an arcade game where broken
sentences drift down and students fix them. 16 skills, with standards-aligned reports.
Check: placement check, one practice round, the Sentence Storm.

**Iris.** Twenty-four leveled readings in French, German, Spanish and Mandarin, from a first self-introduction to
argument and history. Students tap any word for its meaning, part of speech and dictionary form (with pinyin in
Mandarin), then answer comprehension questions. Teachers choose how much support students get.
Check: open a reading, tap a word, the read-aloud voice, Print.

**Practiced.** List what to practice and set a minutes goal. Students log each day, a parent or guardian signs
with a finger, and the signed log comes back to the teacher by link.
Check: Copy the student link (it should start with https://ateyourhomework.com/practiced/), Print a paper log.

**Notekin.** Drop in a study guide, a reading or a slide deck (Word, PowerPoint, PDF or text) and Notekin finds
the terms and definitions for you to keep or fix. Then study with five games, from classic flip cards to
Dig-A-Match, where you tunnel underground to the buried match.
Check: Cards from a document with a PDF from Files, play Dig-A-Match, save a deck file (share sheet).

## Hand-offs between tools
"Send to" buttons that hand something to another AYH tool (a Notekin deck to KeepMe, pictures to Hand-it-Out,
an Iris reading to KeepMe) open that tool on the website with the hand-off added to the link, and the website
picks it up (courses/assets/ayh-carry.js on the website). Website functions the tools call, like Biblioteca's
link titles at /api/link-title, go to ateyourhomework.com.
- Updating a tool: see `_tools/README.md`.

---

# Apps with accounts: Classroom, SierraTest, Biblioteca

| App | Bundle ID | Store name | SKU | Subtitle |
|---|---|---|---|---|
| Classroom (Teacher Portal, Student Portal, Call the Roll) | com.ateyourhomework.classroom | Ate Your Homework: Classroom | ayh-classroom | Classes, assignments, roll call |
| SierraTest | com.ateyourhomework.sierratest | SierraTest: Test Builder | ayh-sierratest | State-test-style practice tests |
| Build-A-Biblioteca | com.ateyourhomework.biblioteca | Build-A-Biblioteca | ayh-biblioteca | A class bookcase from Google Drive |

They use the same Ate Your Homework accounts as the website (Google, Apple, or email), with the iPhone's own Google
and Apple sign-in sheets. Each has **Delete account** (Apple requires it): Classroom in teacher and student Settings,
SierraTest next to Sign out, Biblioteca on the bookcase list. Apple accounts also end their Sign in with Apple when deleted.

**Classroom** opens on a start screen with three choices: I'm a teacher (Teacher Portal), I'm a student (Student
Portal), and **Sign in to class**, which is Call the Roll's quick sign-in: type the 6-letter code, tap your name, sign.
The presenter screen (big QR) works from the Teacher Portal's roll call. QR codes, join links and "go to ..." text all
point to ateyourhomework.com, so students can scan with any phone. Colloquy and the Worksheet Generator are inside the
Teacher Portal.

## Extra steps for each of these three (on top of the steps above)
1. **developer.apple.com > Identifiers > +**: register the bundle ID and check **Sign In with Apple**. Click Edit next to
   it and choose **Group with an existing primary App ID: KeepMe** (people who approved one AYH app aren't asked again).
2. **Firebase > Project settings > Add app > iOS**: the bundle ID, nickname like "SierraTest iOS". Download its
   **GoogleService-Info.plist** and upload it on GitHub to `<app>/ios/App/App/` (replacing the placeholder), or send it
   to Claude. The Codemagic build stops with a message until the real file is there.
3. App Store Connect listing:
   - **Sign-in required: Yes.** Give the demo teacher account (the same one as KeepMe's review notes works).
   - **Age rating:** Advertising No; everything else None/No (class posts go only to a teacher's own class).
   - **App Privacy** (all linked to the user, App Functionality only, no tracking): Name, Email Address, User ID,
     Other User Content (assignments, posts, tests, answers); Classroom also Photos or Videos and Audio Data (work
     students turn in); Biblioteca: Name, Email Address, User ID only (Drive files are read, never stored by us).
   - Review notes: what the app does, the demo account, where Delete account is, and that Google sign-in in
     Biblioteca also asks for read-only Google Drive access because the bookcase shows files from the teacher's Drive.

## What to check in TestFlight
- **Classroom:** Teacher > Continue with Apple, then with Google; create a class; start a roll call and open the
  presenter screen. Then on a second device, **Sign in to class** with the code. Student > join with the class code.
  Delete a throwaway account.
- **SierraTest:** sign in, add the sample test, give it to yourself with the code (Student View), check Results.
- **Biblioteca:** sign in, New bookcase, connect a Drive folder (Google asks for Drive access), open the student link.
