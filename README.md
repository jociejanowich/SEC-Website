# SEC at Towson: club website

Website for the **Software Engineering Club at Towson University**.

**Live site: https://jociejanowich.github.io/SEC-Website/**
**Join SEC:** [Involved@TU](https://involved.towson.edu/organization/softwareengineeringclub)

## What's on the site

- **Public:** about the club, upcoming and past meetings (list, calendar, countdown, add to Google Calendar or .ics), Instagram posts from past meetings, a project showcase, a Contact page for students and recruiters, and a Join button that goes to SEC on Involved@TU.
- **Members (after board approval):** announcements, slides and starter files from each meeting, club links like Discord, and RSVPs.
- **Board admins:** approve or deny sign-ups, make other officers admins, export the member list as CSV, and edit all content from the site.

## For board members: everyday tasks

Sign in at **Member login**, then use the **Admin** tab. No code needed.

| I want to... | Go to |
|---|---|
| Approve or deny a new member | Admin > People > Pending |
| Give another officer admin access | Admin > People > Approved > Make admin |
| Add a meeting, set its date and room, or post a recap | Admin > Meetings |
| Show Instagram posts from a past meeting | Admin > Meetings > Edit > paste links in "Instagram post links" (one per line, public posts only) |
| Share slides or files after a meeting | Admin > Resources (paste the Canva or Drive link, pick the meeting) |
| Change the Discord or other club links | Admin > Club links |
| Post news for members | Admin > Announcements (tick "Pin to top" for important ones) |
| Read and answer Contact page messages | Admin > Inbox (each message is also emailed to the address in `js/config.js`) |
| Feature a project | Admin > Projects |
| Download the member list | Admin > People > Export CSV |

Meetings move from **Upcoming** to **Past** automatically once their date has passed. Recaps and Instagram posts show on the Events page under **Past**.

## How it works

Plain HTML, CSS and JavaScript with no build step, hosted free on **GitHub Pages**. Logins and data use the free Spark plan of the Firebase project **`sec-towson`**: Firebase Authentication for email/password sign-in (Towson emails only), and Cloud Firestore for the data.

- Pushing to `main` updates the live site within a minute or two.
- The Firebase keys in `js/config.js` are meant to be public. What protects the data is `firestore.rules`, which is published in the Firebase console. If you change that file, paste it into **Firestore > Rules** and click Publish again.
- Never commit passwords, service account keys or other secrets.
- Full setup steps (for a new Firebase project or a new board) are in **[SETUP.md](SETUP.md)**.

## Files

| File | What it is |
|---|---|
| `index.html` | Page shell (nav, footer) |
| `css/style.css` | All styling (colors at the top) |
| `js/config.js` | Firebase keys and the Involved@TU link. The only file you normally edit |
| `js/app.js` | Pages, login, admin tools |
| `firestore.rules` | Database security rules (paste into Firebase) |
| `img/` | SEC logo, favicon and the circuit tiger |
| `files/` | Workshop files linked from Resources (anyone with the link can download these) |

## Handing over to the next board

Add new officers as **Owners** in Firebase (gear > Users and permissions) and as collaborators on this repo (Settings > Collaborators). Then make them admins on the site from Admin > People.
