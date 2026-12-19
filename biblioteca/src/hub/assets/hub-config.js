/* Ate Your Homework hub settings.
   Firebase settings are NOT here: the hubs read them from /courses/assets/ayh-config.js
   (window.AYH_CONFIG.firebase), so the whole site uses one Firebase project.
   Edit the values below to point at your apps and checkout links. */
window.AYH_HUB = {
  // Where each tool lives. Change these when an app moves onto ateyourhomework.com.
  links: {
    sierraTest:   "/sierratest/",                             // SierraTest (quizzes and tests)
    slidePulse:   "/slidepulse/",                              // presenter (teachers)
    slidePulseJoin:"/slidepulse/?join=1",                      // audience join screen (students)
    retroParty:   "/retroparty/",                              // Retro Party: whole-class arcade review, its own page (sets also insert into Slide Pulse decks)
    snapGap:      "/keepme/",                                 // KeepMe teacher portal
    snapGapStudent:"/keepme/?student=1",                      // KeepMe student view
    kneebone:     "/kneebone/",
    calcupix:     "/calcupix/",                                // Calcupix math visuals and live drawing                                // Kneebone anatomy diagrams and live drawing
    besharp:      "/besharp/",                                 // Be Sharp music visuals and live drawing
    chordflash:   "/strung/",                              // Strung: guitar, bass, ukulele, and orchestra strings
    notehop:      "/notehop/",                                 // Note Hop note-reading game
    practiced:    "/practiced/",                               // Practiced: home practice logs with a parent signature
    notekin:      "/notekin/",                                 // Notekin flashcards, cards from documents, study games
    biblioteca:   "/biblioteca/",                              // Build-A-Biblioteca: Google Drive folders as class bookcases
    research:     "https://ayh-research-digest.netlify.app/",  // Teacher Research Digest (later: /research/)
    researchFeed: "https://ayh-research-digest.netlify.app/feed.xml",
    market:       "/teachersmarket/",                                  // Teacher Market (community store)
    retroReview:  "/courses/retro-review/",
    courses:      "/courses/",
    instructor:   "/courses/instructor/",                      // Lecture Recaps, Blackboard and Moodle exports
    pd:           "/professional-prep/",
    testPrep:     "/professional-prep/#test-prep",
    pricing:      "/pricing/"
  },

  // Ate Your Homework curriculum packs. One price for every course pack to start;
  // add a per-course price in packPrices if you want ("psych101": 49).
  packPrice: 39,
  packPrices: {},
  // Checkout links (Paddle, Lemon Squeezy, or Stripe Payment Links). Leave "" to show
  // "Request this pack" (emails you) instead of a Buy button.
  packCheckout: {},          // e.g. { "psych101": "https://buy.stripe.com/..." }
  allPacksCheckout: "",      // one link for the full catalog bundle
  allPacksPrice: 249,
  instructorProCheckout: "", // falls back to AYH_CONFIG.checkout.pro

  // Teacher Market (community listings). Seller payout shown on the "Sell" form.
  marketPayoutPercent: 80,

  // Video discussions
  videoMaxSeconds: 180,      // longest recording a student can make
  videoMaxMB: 150,           // largest uploaded video file

  // Google Classroom grade sync (optional). Create an OAuth client ID (type: Web application) in
  // Google Cloud with the Classroom API turned on and ateyourhomework.com as an authorized origin,
  // then paste it here. Leave "" to use only the free "Share to Classroom" button.
  googleClientId: "",

  // Build-A-Biblioteca reads shared Google Drive folders with this Google API key. Leave "" to use the
  // Firebase web key from ayh-config.js. Either way, turn on the Google Drive API for the key's project.
  googleApiKey: "",

  supportEmail: "admin@ateyourhomework.com"
};

/* Course list fallback (used when /courses/assets/catalog.js is not on the page). */
window.AYH_HUB_CATALOG = [
  {title:"Psychology",courses:[["psych101","Introduction to Psychology"],["developmental","Developmental Psychology"],["abnormal","Abnormal Psychology"],["socpsych","Social Psychology"],["positive","Positive Psychology"],["orgpsych","Organizational Psychology"],["gender","Gender and Sexuality"],["consciousness","Consciousness"],["brain","Major Brain Structures"],["compbrain","Comparative Brains"]]},
  {title:"Health Sciences",courses:[["anatomy","Anatomy and Physiology"],["healthcare","American Healthcare and Informatics"],["sociology","Sociology and Social Determinants of Health"]]},
  {title:"History and Government",courses:[["presidents","American Presidents"],["scandals","American Presidential Scandals"],["constitution","The Constitution"],["eurohist","European History"],["israel","Israel and Palestine"],["debt","The National Debt"]]},
  {title:"Religion and Philosophy",courses:[["philosophy","Introduction to Philosophy"],["worldrel","Introduction to World Religions"],["histrel","History of Religion"],["religion","American Religion"],["theology","Modern Theological Movements"],["bible","Books of the Bible"],["quran","The Quran"]]},
  {title:"Science and Math",courses:[["stats","Statistics"],["quantum","Quantum Physics"]]},
  {title:"Writing, Education, and the Arts",courses:[["composition","Composition and Communication"],["edu","Philosophy of Education"],["music","Music Theory"]]}
];
