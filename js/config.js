/*
 * SEC website settings. This is the ONLY file most board members ever need to edit.
 *
 * 1. Paste your Firebase web config below (Firebase console > Project settings > Your apps > Web app).
 *    These values are NOT secrets: Firebase web configs are meant to be public. What protects the data
 *    is firestore.rules, which you publish in the Firebase console (see SETUP.md).
 * 2. While apiKey still says "PASTE_...", the site shows a short "not connected yet" page.
 */
window.SEC_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCHDfKXoHhiH1vBS8WGVHZizx2gGRxYn88",
    authDomain: "sec-towson.firebaseapp.com",
    projectId: "sec-towson",
    storageBucket: "sec-towson.firebasestorage.app",
    messagingSenderId: "602546272777",
    appId: "1:602546272777:web:f15eaedefca476c80216d8"
  },

  clubName: "Software Engineering Club",
  shortName: "SEC",
  school: "Towson University",

  // Verified 2026-12-02: SEC's official page on Involved@TU (Towson's org portal).
  joinUrl: "https://involved.towson.edu/organization/softwareengineeringclub",

  // Shown in the footer for everyone. Members-only links (like Discord) are managed in the Admin page instead.
  publicContactUrl: "https://involved.towson.edu/organization/softwareengineeringclub",

  // Contact page: messages are emailed through FormSubmit (free) and also saved in Admin > Inbox.
  // After you activate FormSubmit, you can swap the email below for the random alias it gives you
  // so your address isn't in the site's code.
  contactFormEndpoint: "https://formsubmit.co/ajax/jjanowi2@students.towson.edu",

  // Time zone used for "Add to calendar" links.
  timeZone: "America/New_York"
};
