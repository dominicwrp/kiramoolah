# KiraMoolah setup

Do this once, on a laptop. No card is needed. If Google asks for one, stop: you've left the free plan.

1. **Create the project.** Go to console.firebase.google.com, sign in with your Google account and create a project. Turn Google Analytics off. Note the project ID (for example `kiramoolah-1a2b3`). Your web address will be `https://PROJECT-ID.web.app`.
2. **Turn on sign-in.** Authentication > Get started > Email/Password > Enable > Save. Leave "Email link" off.
3. **Create the database.** Firestore Database > Create database. Choose Standard edition, location `asia-southeast1` (Singapore) and production mode. The location can't be changed later.
4. **Register the web app.** Project settings (gear icon) > Your apps > the web icon `</>`. Name it KiraMoolah and register. You can skip the code it shows you.
5. **Put the app online.** Go to shell.cloud.google.com with the same Google account. Use the three-dot menu > Upload to add `kiramoolah.zip`, then run these one at a time, with your own project ID in the last one:

       unzip -o kiramoolah.zip && cd kiramoolah
       npx -y firebase-tools@latest login --no-localhost
       npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project PROJECT-ID

   The second command gives you a link to approve and a code to paste back.
6. **Create both accounts.** Open your web address and create your account, then your partner's on their phone. Use a new password for each. You tap Household > Start a household and send the code. They tap Household > I have a code.
7. **Close the door.** In Firebase: Authentication > Settings > User actions. Untick "Enable create (sign-up)" and save. Now nobody else can make an account.
8. **Check privacy before adding real figures.** You each add one Personal and one Household entry. Each of you should see both Household entries and only your own Personal one.

## Good to know

- Export a backup about once a month from Settings. The free plan has no automatic backups.
- Each person restores their own backup file.
- To update the app later, upload the new zip and repeat step 5. Your entries stay put.
- Whoever owns the Firebase account can read all the data in the Firebase console, including the other person's personal entries.
- `src/` holds the readable code. `public/` is the ready-to-run app. To rebuild: `npm install && node build.mjs`.
