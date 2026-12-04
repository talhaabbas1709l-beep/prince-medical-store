PRINCE MEDICAL STORE — INSTALL / SETUP GUIDE
By Talha Abbas

IMPORTANT: This is a prepared starter package, not a live deployed service.
The Firebase project and sign-in must be configured before cloud sync works.

WHAT IS INCLUDED
- index.html, styles.css, app.js, app-v2.js: pharmacy web app and additional modules
- medicine-data.js: medicine catalogue supplied with your files
- logo-original.webp, logo.webp, icon-192.webp, icon-512.webp: store branding / app icons
- manifest.json and sw.js: installable PWA settings and offline app-shell caching
- firestore.rules: Firebase access rules

CURRENT APP FEATURES (V2)
All starter features plus purchase entry (updates stock), customer records, supplier
records, daily/weekly/monthly sales and gross-profit reports, barcode camera scan where
supported, full-box or loose-unit POS billing, staff login creation, JSON backup,
local automatic backup and daily cloud backup for the owner account.

OWNER / STAFF SETUP (REQUIRED)
1. Sign in to Firebase Console > Firestore Database.
2. Create collection: users.
3. Create a document whose document ID is the owner's Firebase Authentication UID.
4. Add fields: name (string), email (string), role (string: owner).
5. For staff, create Authentication users, or use the app's Staff Accounts page
   after owner profile is configured. Staff profiles are created automatically.
6. Publish the included firestore.rules. Do not keep the old open-to-all rules.
7. Staff roles: owner can manage staff and backups; staff/cashier can use the
   pharmacy records allowed by the rules. Test each role before live use.

FREE-OF-COST DESIGN
- PWA install: no Play Store fee; install from browser on Android and laptop.
- GitHub Pages can host static files free (public repository).
- Firebase Spark plan offers free quotas, but limits can change and usage may
  exceed free quotas. No zero-cost service can guarantee unlimited usage.
- Firestore persistence queues writes while offline after the app has been
  opened online and the user has signed in on that device.
- When internet returns, Firestore syncs queued changes to the cloud.
- The laptop does NOT need to remain switched on for the mobile to save data.
  Each device saves locally; cloud sync happens when it reconnects.

SETUP REQUIRED (ONE TIME)
1. Open https://console.firebase.google.com/ and select project "prince-ms-app".
2. In Project settings > General > Your apps, confirm the Web App config:
   apiKey, authDomain, projectId, appId and storageBucket.
   The current package uses projectId prince-ms-app and authDomain
   prince-ms-app.firebaseapp.com. If Firebase shows a different authDomain,
   update firebaseConfig.authDomain in app.js to the exact value shown.
3. Authentication > Sign-in method > enable Email/Password.
4. Authentication > Users > Add user. Create your owner email/password.
   Do not share the password. Do not store it in a public file.
5. Firestore Database > Create database. Then open Rules and publish the
   contents of firestore.rules. Keep account creation restricted to you.
6. Upload this folder to a GitHub repository. Enable Settings > Pages >
   Deploy from branch > main / root. GitHub Pages gives an HTTPS address.
7. Open that HTTPS address on the laptop, sign in once, wait for the medicine
   list to finish importing/syncing, then open the same address on Android
   Chrome and sign in with the same account.
8. On Android Chrome: menu (⋮) > Add to Home screen / Install app.
   On laptop Chrome/Edge: use the install icon in the address bar or
   browser menu > Install page as app.

IMPORTANT DATA SAFETY
- First run the CSV export and keep a backup before using real stock.
- Test with sample data and a sample bill before real transactions.
- Offline changes sync when reconnected. Do not edit/sell the same stock
  simultaneously on two disconnected devices: both can have stale stock
  and competing changes. This starter uses the existing app's batch writes,
  not a full conflict-resolution ledger.
- The first online load needs internet to download Firebase SDK files.
- Do not use file:// to run the app. Service workers require HTTPS or localhost.
- Firestore free quota is limited. Check Firebase billing/usage dashboard.
- This is inventory/billing software, not a medicine-prescribing system.
- Your original app had an invalid Firebase authDomain and placeholder
  gstatic.com script URLs. These have been corrected. The old fake biometric
  button stored a reversible password in browser storage; that was removed.

V2 TEST CHECKLIST
[ ] Create owner profile in Firestore users/{ownerUID} with role=owner
[ ] Publish the included Firestore rules
[ ] Create a staff account and test staff login
[ ] Test a purchase with boxes + loose units
[ ] Test both full-box and single-unit bills and confirm stock deduction
[ ] Confirm profit report uses saved cost snapshots for new sales
[ ] Test camera barcode scanning on a supported HTTPS browser
[ ] Confirm daily cloud backup appears under backups/{YYYY-MM-DD}
[ ] Sign in on laptop
[ ] Confirm medicine list appears
[ ] Add a TEST medicine and edit it
[ ] Make a TEST bill and confirm stock deduction
[ ] Export CSV backup
[ ] Install on Android and sign in
[ ] Turn off internet and confirm previously loaded data is visible
[ ] Add a clearly named TEST entry offline, reconnect, and verify it syncs
[ ] Remove test entries after verifying

Never assume offline sync is a substitute for backups. Keep regular CSV backups.


IMPORTANT V2 NOTES
- This is a prepared app package, not a deployed/live hosted website.
- The first owner profile must be created manually in Firestore before the
  stricter rules are published. Use the exact Firebase Auth UID as document ID.
- Daily cloud backup runs only for an owner profile and needs internet.
- Local automatic backup runs in this browser profile. Download JSON backups
  regularly and store a copy somewhere safe.
- Gross profit is available for sales created by V2 because item cost is stored
  with each sale. Historic sales without cost snapshots cannot be reconstructed.
- Barcode camera scanning depends on browser support and camera permission.
- Full-box POS sales deduct packSize units from loose-unit inventory.
- This package has passed static JavaScript syntax checks, but live Firebase
  authentication, Firestore rules, offline sync, camera permissions and actual
  device-to-device sync must be tested in your Firebase project before live use.


DECEMBER 2026 UPDATE NOTES
- Cursor spotlight that followed the pointer has been removed. Click ripple/glow is only triggered by an actual click/tap.
- Low-stock and expiry filter table rendering corrected.
- Customer records now support running udhaar balance, dated ledger entries, partial/full payment recording, history view, and archive after balance reaches zero. Archiving preserves the customer record and history.
- Reports include daily, last-7-days weekly, current-month monthly, and all-loaded-sales views. Sales are no longer limited to the latest 100 records in the live report listener.
- Owner can deactivate/reactivate staff profiles. Deactivation keeps the Firebase Auth identity and all historic sales/purchases intact, but blocks store-data access through the included Firestore rules and signs the staff out.
- Barcode scan / exact barcode lookup adds a matched medicine directly to the POS bill. Unknown barcode can be carried into Add Medicine.
- Same-tab refresh restores the authenticated app session without showing login or asking for the PIN again; closing the tab or logging out still requires normal sign-in/PIN next time.

IMPORTANT: For staff deactivation to enforce access at the database level, publish the included firestore.rules in Firebase Console > Firestore Database > Rules, then click Publish. GitHub Pages does not publish Firestore rules. Existing user profiles without an active field remain active; newly created staff profiles are saved with active=true.


URDU FONT
- Urdu / Arabic-script text uses Jameel Noori Nastaleeq; English letters keep
  the existing Manrope font.
- The font is fetched from the jsDelivr public font repository on first load.
  The service worker attempts to cache it for offline use; if the CDN is
  unavailable on the first load, Urdu text falls back to the existing system
  fonts until the font can be downloaded.
- Font source: https://github.com/tariq-abdullah/urdu-web-font-CDN
