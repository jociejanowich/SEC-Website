# Putting the SEC website live (about 30 minutes, all free)

The site is plain HTML/CSS/JavaScript. It is hosted for free on **GitHub Pages**, and logins plus
data (members, meetings, resources) live in a free **Firebase** project. Nobody needs to install
anything; every step happens in the browser.

> Tip: create the GitHub account and the Firebase project with a **club Gmail account**
> (for example a shared SEC board Gmail), not someone's personal one, so the site survives when
> officers graduate. Then add the other board members as owners.

---

## Step 1. Put the files on GitHub Pages

1. Sign in at https://github.com and click **New repository**.
   - Name: `sec-website` (any name works). Visibility: **Public** (GitHub Pages is free for public repos).
2. On the new repo page, click **uploading an existing file**. Drag in **everything inside** the
   `sec-website` folder (`index.html`, `SETUP.md`, `firestore.rules`, and the `css`, `js`, `img`, `files` folders).
   Click **Commit changes**.
3. Go to **Settings > Pages**. Under *Build and deployment*, set Source = **Deploy from a branch**,
   Branch = **main**, folder = **/ (root)**, and click **Save**.
4. After a minute, the page shows your address, like `https://YOUR-USERNAME.github.io/sec-website/`.
   Open it: you'll see an "Almost there" page. That is expected until Step 2 is done.

## Step 2. Create the Firebase project (logins + database)

1. Go to https://console.firebase.google.com and click **Create a project**. Name it `sec-towson`.
   You can turn **off** Google Analytics. It stays on the free *Spark* plan; no card needed.
2. **Turn on logins:** left menu **Build > Authentication > Get started**.
   - Enable **Email/Password**.
3. **Allow your website to use logins:** Authentication > **Settings > Authorized domains > Add domain**,
   and add `YOUR-USERNAME.github.io` (just the domain, no `https://` or path).
4. **Create the database:** **Build > Firestore Database > Create database**.
   Pick location **nam5 (United States)** and start in **production mode**.
5. **Add the security rules:** in Firestore, open the **Rules** tab, delete what's there, paste the whole
   contents of `firestore.rules`, and click **Publish**. These rules are what keep members-only content
   private and stop people from approving themselves.
6. **Connect the website:** click the gear icon > **Project settings**. Under *Your apps*, click the
   web icon `</>`, give it a nickname (`sec-website`), skip Firebase Hosting, and click **Register app**.
   You'll see a `firebaseConfig = { apiKey: ..., ... }` block.
7. Back on GitHub, open `js/config.js`, click the pencil (Edit), and replace the six values inside
   `firebase: { ... }` with the ones Firebase showed you. Click **Commit changes**.

   These values are safe to be public; that's how Firebase web apps work. The rules from step 5 are the
   real lock. Never paste a *service account* key or password into the site.

Wait a minute for GitHub Pages to update, then reload the site. You should see the full homepage.

## Step 3. Make yourself the first admin

1. On the live site, click **Member login > Request member access** and sign up with your Towson email (only @students.towson.edu and @towson.edu addresses can sign up).
   You'll see "Waiting for board approval".
2. In Firebase: **Firestore Database > Data > users >** click your document. Change
   - `status` from `pending` to `approved`
   - `role` from `member` to `admin`
3. Reload the website. You now have an **Admin** tab.

You only do this once. From now on, approve people and make other board members admins from
**Admin > People** on the website.

## Step 4. Load the club content

1. **Admin > Meetings** and click **Load SEC starter content**. This adds the AppSheet Internship Tracker and
   GitHub Pages portfolio workshops (with their slides, starter files and script), the Discord and
   Involved@TU links, a welcome announcement, and three showcase projects.
2. Edit each meeting to add its real **date, time and room**. Meetings without a date show as "Date TBA".
   Once a meeting's date has passed it moves to **Past**, where its recap appears.
3. Check that the Canva links for slides are set to *Anyone with the link can view* in Canva, or members won't be able to open them.

## Step 5. Turn on contact form emails

Contact page messages always land in **Admin > Inbox**. To also get them by email:
1. On the live site, open **Contact** and send yourself a test message.
2. FormSubmit emails the address in `js/config.js` (`contactFormEndpoint`) an **activation link**. Click it. Check spam if you don't see it.
3. Optional: FormSubmit's confirmation gives you a random alias. Replace your email in `contactFormEndpoint` with it so your address isn't in the site's code.

## Everyday use (no code needed)

| I want to... | Go to |
|---|---|
| Approve or deny a new member | Admin > People > Pending |
| Give another officer admin access | Admin > People > Approved > Make admin |
| Add a meeting / post a recap | Admin > Meetings |
| Share slides after a meeting | Admin > Resources (paste the Canva/Drive link, pick the meeting) |
| Change the Discord link | Admin > Club links |
| Post news for members | Admin > Announcements (tick "Pin to top" for important ones) |
| Read Contact page messages | Admin > Inbox |
| Feature a member's project | Admin > Projects |
| Get a member list | Admin > People > Export CSV |

**Uploading a file instead of linking:** put it in the repo's `files/` folder on GitHub, then add a
resource with the link `files/your-file-name.ext`. Note that anything in `files/` can be downloaded by
anyone who knows the address, so keep private material in Google Drive with sharing limited instead.

## Good to know

- **Cost:** Firebase Spark + GitHub Pages are free. Spark allows 50,000 database reads per day, far more than a club site uses.
- **Password reset emails** come from `noreply@sec-towson.firebaseapp.com` and may land in spam the first time.
- **Who can manage the Firebase project:** Firebase > gear > *Users and permissions* > add board members as *Owner*. Do the same on GitHub (repo Settings > Collaborators).
- **Custom domain (optional):** GitHub repo Settings > Pages > Custom domain. Add the new domain to Firebase *Authorized domains* too.
