# Midnight Circuit Arcade — START HERE (easy)

**GitHub:** https://github.com/Moeen999/midnight-circuit-arcade

This zip = full project + store files + Play AAB.  
No `.env` needed — app is 100% offline / local save (no API keys).

---

## Run the app (3 steps)

```bash
# 1) Unzip, then open folder in Terminal
cd midnight-circuit-arcade

# 2) Install (uses .npmrc legacy-peer-deps already)
npm install

# 3) Start
npm start
```

Phone pe Expo Go se QR scan (Android), ya emulator.

---

## Optional: sync with GitHub later

```bash
git init
git remote add origin https://github.com/Moeen999/midnight-circuit-arcade.git
git fetch origin
git checkout -B main origin/main
```

Or fresh clone instead of zip code:

```bash
git clone https://github.com/Moeen999/midnight-circuit-arcade.git
cd midnight-circuit-arcade
npm install
npm start
```

---

## Play Store (closed testing)

| File | Use |
|------|-----|
| `store/builds/mca-1.0.0-9.aab` | Upload to Alpha / closed testing |
| `store/release-notes-vc9.txt` | Paste as release notes |
| `store/assets/` | Screenshots + feature graphic + icon |
| `store/listing.txt` | Store listing text |
| `store/data-safety-no-collection.csv` | Data safety import if needed |
| `store/console-details.txt` | Console links + checklist |
| `FRIEND-HANDOFF.md` | Full handoff checklist |

**Release name:** `9 (1.0.0)`  
**Join link:** https://play.google.com/apps/testing/com.midnightcircuit.arcade  

**Skip Play Games services** — not used.

---

## EAS build (new AAB later)

```bash
npx eas-cli login
npx eas-cli build --platform android --profile production --non-interactive
```

Expo org: `zbdev-arcade` · project already in `app.json`.
