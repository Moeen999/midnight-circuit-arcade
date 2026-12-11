# Midnight Circuit Arcade — Friend handoff (easy)

**GitHub (pull code from here):**  
https://github.com/Moeen999/midnight-circuit-arcade

**Play package:** `com.midnightcircuit.arcade`  
**Org / Expo:** `zbdev-arcade` · project `midnight-circuit-arcade`  
**Play Console (closed testing Alpha):**  
https://play.google.com/console/u/0/developers/5461642414849795102/app/4974752122577223748/tracks/4700851615408909406

---

## What you got

| Item | Where |
|------|--------|
| Full source code | GitHub (always pull latest) |
| Latest Play AAB (v1.0.0 · versionCode **9**) | `store/builds/mca-1.0.0-9.aab` in this zip |
| Store screenshots / feature graphic / icon | `store/assets/` |
| Listing copy | `store/listing.txt` |
| Release notes for vc9 | `store/release-notes-vc9.txt` |
| Console checklist + links | `store/console-details.txt` |
| Data safety CSV (no collection) | `store/data-safety-no-collection.csv` |

**Do not set up Play Games services** — this app does not use them. Hide/skip that page.

---

## 1) Get the code (2 minutes)

```bash
git clone https://github.com/Moeen999/midnight-circuit-arcade.git
cd midnight-circuit-arcade
npm install
```

Already cloned? Just pull:

```bash
git pull origin main
npm install
```

Run locally:

```bash
npm start
```

---

## 2) Upload the new build to Closed testing

1. Open Play Console → **Testing → Closed testing → Alpha**
2. **Create new release**
3. Upload: `store/builds/mca-1.0.0-9.aab`
4. Release name: `9 (1.0.0)`
5. Paste release notes from `store/release-notes-vc9.txt` (English block)
6. **Next → Review → Start rollout to Alpha**
7. If **Publishing overview** asks → **Send changes for review**

Join link (after release is live):  
https://play.google.com/apps/testing/com.midnightcircuit.arcade

---

## 3) Things you may still need to add / finish

- [ ] Upload listing graphics from `store/assets/` (phone screenshots + feature graphic) if not already done
- [ ] Confirm contact email / privacy URL saved in Store settings
- [ ] Confirm testers list includes the org testers you want
- [ ] After Google approves → open join link on a test device and install
- [ ] Smoke-test: clear a round → score card shows stars + Next/Home (not blank/stuck)
- [ ] Smoke-test: in-game **Home** + **Settings** icons work

Privacy policy (already hosted):  
https://Moeen999.github.io/midnight-circuit-arcade/privacy.html

---

## 4) New Android build later (optional)

```bash
npx eas-cli login
npx eas-cli build --platform android --profile production --non-interactive
```

`autoIncrement` bumps versionCode. Download AAB when finished, put in `store/builds/`, upload to Alpha again.

---

## What’s already fixed in this code (vc9)

- Round-complete score card no longer sticks blank
- Home + Settings on the play HUD
- Back from result → home

Questions → open an issue:  
https://github.com/Moeen999/midnight-circuit-arcade/issues
