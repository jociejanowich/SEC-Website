# SEC at Towson: club website

Website for the Software Engineering Club at Towson University.

- **Public:** about the club, upcoming and past meetings (calendar, countdown, add-to-calendar), project showcase, and a Join button that goes to SEC on Involved@TU.
- **Members (after board approval):** announcements, slides and starter files from each meeting, club links like Discord, and RSVPs.
- **Board admins:** approve/deny sign-ups, make other admins, export the member list, and edit every piece of content from the site.

Plain HTML/CSS/JS (no build step) on GitHub Pages, with Firebase Authentication + Cloud Firestore for logins and data.
**Setup instructions: [SETUP.md](SETUP.md).**

| File | What it is |
|---|---|
| `index.html` | Page shell (nav, footer) |
| `css/style.css` | All styling (colors at the top) |
| `js/config.js` | Firebase keys, Involved@TU link. The only file you normally edit |
| `js/app.js` | Pages, login, admin tools |
| `firestore.rules` | Database security rules (paste into Firebase) |
| `files/` | Workshop files linked from Resources |
