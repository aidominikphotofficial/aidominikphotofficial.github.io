# AI Development

Static site in English (`/`), Lithuanian (`/lt/`) and Russian (`/ru/`), with a Firebase backend for the project form.
No framework, no frontend dependencies, no cookies, no analytics.

## Layout

| Path | What it is |
|---|---|
| `STRUCTURE_RU.md` | Folder-by-folder explanation in Russian. |
| `locales/*.json` | All page text. Edit here. |
| `src/build.mjs` | Page templates. Turns the text into HTML. |
| `public/` | The website. Everything here is published. HTML files are generated: do not edit them by hand. |
| `public/js/schema.js`, `validation.js` | Form rules shared by browser and server. |
| `public/js/config.js` | The form endpoint. |
| `functions/` | `submitProject` (receives the form) and `deleteExpired` (daily clean-up). |
| `firestore.rules` | Blocks all direct access to the database. |

After editing text or templates: `node src/build.mjs`. The build fails if a translation is missing.
Preview: `cd public && python3 -m http.server 8000`, then open http://localhost:8000 (opening the files directly will not work).

Email texts are in `functions/emails.js`.

## 1. Publish the site (GitHub Pages)

1. Create a repository and push this folder to `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Pages → Custom domain: `ai.dominikphotofficial.lt`.
4. At your DNS provider add `CNAME ai → YOUR-GITHUB-USERNAME.github.io`.
5. When the certificate is ready, turn on **Enforce HTTPS**.

GitHub Pages on a free account needs a public repository.

## 2. Turn on the form (Firebase)

Needs the Blaze plan. Run from this folder.

```sh
npm install -g firebase-tools
firebase login
firebase use --add                      # pick your project
(cd functions && npm install && npm test)
openssl rand -hex 32                    # copy the output
firebase functions:secrets:set RATE_SALT   # paste it
firebase deploy --only functions
```

**Before deploying rules:** `firebase deploy --only firestore:rules` replaces *all* rules in the database.
If the project is shared with another site, do not run it. Add these to your existing rules instead, and make sure no broader rule grants access, because any matching `allow` wins:

```
match /submissions/{id} { allow read, write: if false; }
match /rateLimits/{id}  { allow read, write: if false; }
match /mail/{id}        { allow read, write: if false; }
```

Then paste the `submitProject` URL into `public/js/config.js`, run `node src/build.mjs`, commit and push.

Until then the form says online sending is off and offers an email draft instead.

### Email

The function writes to the `mail` collection, which your Trigger Email extension should watch.
If yours uses another name, create `functions/.env` containing `MAIL_COLLECTION=yourname` and redeploy.
Check that the extension has a default FROM address.

Firebase Extensions is deprecated and shuts down on 31 March 2027. Google says installed extensions keep running,
but management features go away. Plan to move the sending step to your own function or Google's replacement.
See https://firebase.google.com/docs/extensions

`ai@dominikphotofficial.lt` must be able to receive mail through a real mailbox or forwarding. Nothing here receives email.

### Test after deploying

- Send one real submission from the live site.
- Check the `submissions` document, the notification to you and the confirmation to the sender.
- Set a Google Cloud budget alert.

## Day to day

- Submissions: Firebase console → Firestore → `submissions`.
- **Accepted project:** remove or extend its `expireAt`, or it is deleted after 6 months.
- Deletion request: see the top of `functions/scripts/delete-person.js`. Also delete the emails in your mailbox.
- Restrict console access to yourself and use two-factor authentication.

## Handover checklist (for each finished project)

The owner does these themselves; you never see or store passwords or codes.

- [ ] Owner creates the email account, password, recovery options and two-factor authentication.
- [ ] Owner creates a GitHub account, **or uses the one they already have** (GitHub allows one free personal account per person).
- [ ] Repository is transferred to the owner and they accept.
- [ ] Owner registers or keeps the domain in their own name.
- [ ] Deployment and domain instructions handed over.
- [ ] Your own access is removed.
- [ ] Written record of what was transferred, with the date, confirmed by both.

## Before launch

- [ ] Fill every `[bracketed]` item in the Privacy Policy and Terms (all three languages).
- [ ] Have the legal texts checked. They are drafts, not a statement of GDPR compliance.
- [ ] Confirm the policy decisions in them: 6 and 12 month retention, no maintenance, portfolio only with permission, under-16 rule.
- [ ] If you change the Privacy Policy materially, update `CONSENT_VERSION` in `public/js/schema.js`, rebuild and redeploy both parts.
- [ ] Replace the placeholders (screenshots, project descriptions, portrait).
- [ ] Have a native speaker read the Lithuanian and Russian text.

## Known limits

- Spam protection is a honeypot, a timing check and rate limits (5 per hour per address, 3 per day per email, 60 per day in total). A determined attacker could use up the daily total. Add Firebase App Check or Turnstile if that happens.
- The confirmation email goes to whatever address is typed, within those limits. It contains no user-written text.
- No Firebase Authentication or admin panel: the Firebase console is the admin view.
- Not end-to-end encrypted.

Fonts: Literata and Manrope, SIL Open Font License (`public/fonts/`).
