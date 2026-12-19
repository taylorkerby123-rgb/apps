/* Ate Your Homework: Courses settings.
 *
 * FIREBASE: paste the web app config from Firebase console > Project settings > Your apps.
 * Leave it as null to run in DEMO MODE: classes, posts, and recaps are saved only in this
 * browser, which is fine for trying things out but not for real classes.
 */
window.AYH_CONFIG = {
  firebase: {
    apiKey: "AIzaSyDJr7Ouytyozn4A_FPWxZBEAahR4Y6yZQg",
    authDomain: "ate-your-homework.firebaseapp.com",
    databaseURL: "https://ate-your-homework-default-rtdb.firebaseio.com",
    projectId: "ate-your-homework",
    storageBucket: "ate-your-homework.firebasestorage.app",
    messagingSenderId: "641512444747",
    appId: "1:641512444747:web:aa2be958e2d4e510744ece",
    measurementId: "G-T4KXY3EBVG"
  },
  /* firebase: {
    apiKey: "…",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "…",
    appId: "…"
  }, */

  // Where each course's Retro Review tab points. ?course=<id> is added automatically.
  retroBase: "https://retrostudy.netlify.app/",

  // Default score needed to count as "mastered" on a Lecture Recap (instructors can change per class).
  masteryPercent: 80,

  // Default number of auto-graded questions on a student-built Lecture Recap.
  recapQuestions: 10,

  // Slide Pulse (live polls and quizzes on slide decks). Each course's "Open in Slide Pulse"
  // button sends ?deck=<pptx path>&title=<course name> to this address.
  slidePulse: "/slidepulse/",

  // Checkout links for the Pricing & Plans page (Paddle, Lemon Squeezy, or Stripe payment links).
  // Leave a link empty and its button emails admin@ateyourhomework.com instead.
  checkout: { passYearly: "", passMonthly: "", pro: "" },

  // Course shells for Canvas, Moodle, and Blackboard (the /teach/ course finder).
  // Paste a checkout link for each license. The course id is added to the link as
  // ?client_reference_id=<course> (Stripe payment links); change courseParam for another provider.
  // Leave a link empty and its button emails admin@ateyourhomework.com with the order instead.
  // bundle = Instructor Pro for a year plus one course shell ($129). Instructor Pro itself uses checkout.pro above.
  lmsShells: { single: "", pro: "", department: "", bundle: "", courseParam: "client_reference_id" },

  // Shown on student receipts when they are not in a class.
  supportEmail: "admin@ateyourhomework.com"
};
