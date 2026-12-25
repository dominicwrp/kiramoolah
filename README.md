# KiraMoolah

Personal and household expense tracker. Live at https://kiramoolah-7302f.web.app

- Any change on `main` updates the live app by itself (see the Actions tab).
- `src/` is the readable code. `public/` is the built app that goes online. After changing `src/`, run `npm install && npm run build` and commit both.
- `firestore.rules` (who can see what) is NOT updated by itself. To update it, paste the whole file into Firebase > Firestore > Rules and click Publish.
- Never put the deploy key or any password in this repository. The key is stored as the Actions secret `FIREBASE_KEY`.
