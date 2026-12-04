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
    apiKey: "PASTE_YOUR_API_KEY",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "PASTE_YOUR_APP_ID"
  },

  clubName: "Software Engineering Club",
  shortName: "SEC",
  school: "Towson University",

  // Verified 2026-12-02: SEC's official page on Involved@TU (Towson's org portal).
  joinUrl: "https://involved.towson.edu/organization/softwareengineeringclub",

  // Shown in the footer for everyone. Members-only links (like Discord) are managed in the Admin page instead.
  publicContactUrl: "https://involved.towson.edu/organization/softwareengineeringclub",

  // Time zone used for "Add to calendar" links.
  timeZone: "America/New_York"
};
