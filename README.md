# Planner 2027 — web-slinger edition

A personal planner dashboard: a daily view, a weekly calendar, yearly goals, notes and settings. It uses a red and blue theme with a spider-web look.
It is designed for a 16-inch MacBook Pro at its default resolution (1728×1117), where the Today tab fits on one screen without scrolling. It also adapts to tablets and phones.
It is plain HTML, CSS and JavaScript with no build step. All data is saved in your browser's `localStorage`, so there's no login and no server.

## Run it

**Quickest:** double-click `index.html` to open it in your browser.

**Better (closer to how it runs online):** start a small local server from this folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

On first launch the app fills itself with sample data. To start empty, open **Me → Clear sample data**.

## Deploy to GitHub Pages

1. Create a new repository on GitHub (for example `planner`).
2. From this folder:
   ```bash
   git init
   git add .
   git commit -m "Planner 2027"
   git branch -M main
   git remote add origin https://github.com/<your-username>/planner.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then **main** and **/ (root)**, and click Save.
4. After a minute or so the site is live at `https://<your-username>.github.io/planner/`.

All paths are relative, so it works from any sub-folder.

## Sync across devices (Supabase)

The planner can keep the same data on your MacBook, phone and any other device. It uses a free Supabase project that you own. You sign in with a one-tap email link, so there's no password.

1. **Create the project.** At [supabase.com](https://supabase.com), sign up and click **New project**. Pick the region closest to you and save the database password somewhere safe.
2. **Create the table.** Open **SQL Editor → New query**, paste everything from `supabase-setup.sql`, then click **Run**.
3. **Allow the sign-in links.** Open **Authentication → URL Configuration**:
   - Set **Site URL** to your GitHub Pages address, for example `https://<username>.github.io/planner/`.
   - Under **Redirect URLs**, add that same address and `http://localhost:8000/`.
4. **Connect the app.** Open **Project Settings → API**. Copy the **Project URL** and the **anon public** key into `js/config.js`. The anon key is designed to be public, because row-level security lets each person reach only their own data.
5. **Sign in.** Publish the site, open it, go to **Me → Sync across devices** and enter your email. Click the link in the email, then do the same on each of your other devices.

After that, every change saves to the cloud within a couple of seconds. Other open devices update live.
- **Offline:** changes are kept on the device and upload when you're back online.
- **Edits on two devices at once:** they're merged. If both change the exact same field, the newer edit wins.
- **Optional lock-down:** once your own devices are signed in, turn off **Authentication → Sign In / Providers → Email → Allow new users to sign up**. Then nobody else can create an account in your project.

Sync needs the online version or `http://localhost`. It can't run from a double-clicked `index.html`.

## Your data

- Each browser keeps a local copy under the key `webPlanner.v1`. With sync turned on, the cloud copy in Supabase is the one that matters. Without sync, clearing your browser's site data erases everything.
- To back up or move to another device, use **Me → Export all data (JSON)**, then **Import from JSON** on the other device.

## Tips

- **Clear your head:** write one thought per line, then press **Sort it →**.
  - Lines with a day and a time, such as `dentist tue 4pm` or `lunch tomorrow 1pm for 90 min`, become calendar events.
  - Lines with `every …`, such as `gym every mon wed fri 7am`, `daily` or `weekdays`, become repeating events.
  - Everything else becomes a to-do. Click ↑ on a to-do to move it into your Top 3.
- **Week:**
  - Drag an event to move it, or drag its bottom edge to change its length.
  - Tap an event to rename it, mark it important or delete it.
  - Double-click an empty slot to add an event.
  - You can also type an event into the box below the calendar, for example `Movie Thursday at 7pm`.
- **Habits:** click the pencil to add, rename or delete habits. You can also do this in the Me tab.
- **Streaks:** counts go up by themselves each day. Click ↺ to reset one if you slip.

## Files

```
index.html     page shell
css/style.css  theme and layout
js/app.js      all the app logic
js/sync.js     cloud sync (Supabase)
js/config.js   your Supabase URL and anon key
supabase-setup.sql  run once in Supabase
favicon.svg    tab icon
```

The fonts (Inter and Bebas Neue) load from Google Fonts. Without a connection, the app falls back to system fonts.
