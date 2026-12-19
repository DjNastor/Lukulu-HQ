# Lukulu HQ Firestore role-based access draft

This is a **proposed ruleset only**, committed on the development branch, **not deployed** to Firebase. It assumes these Firestore collection paths: `hq`, `recordings`, `academy`, `academy_enrollments/{uid}/courses`, `store_products`, `store_orders`, and `user_roles`. Match these to the real data model before publishing. The current app also uses IndexedDB, which Firestore rules do not protect.

## User role documents

Create a document at `/user_roles/<Firebase-Auth-UID>` using a verified bootstrap admin account or a trusted server. Example:

```json
{"recordings":"manager","academy":"instructor","store":"staff"}
```

Roles allowed: recordings `manager|staff`, academy `manager|instructor`, store `manager|staff`. Anyone without a role document gets no staff privileges. Students access only paths under their own UID. Store customers access only orders with matching `customerId`. Super administrators are the three verified emails hardcoded in the rules (replace with UID-based admin custom claims before production if possible).

## Deployment and integration

1. Back up the Firebase Console's current Firestore rules.
2. Check actual project ID, databases, collections and queries. Do not publish if the app uses different paths.
3. Set up Firebase Authentication sign-in and role records, and make sure your app actually uses Firestore, not just IndexedDB.
4. Test with the Firebase Emulator Suite: signed-out users; each of three admins; staff; instructor; own student records vs someone else's; public published vs draft products; own customer orders vs other orders; unauthorized role editing.
5. Deploy via Firebase Console > Firestore Database > Rules, or configure `firebase.json` for `firestore.rules` and run `firebase deploy --only firestore:rules` from a properly authenticated local CLI. Do not overwrite unrelated rules without review.

## Security caveats

- Recursive admin access to unclassified documents is intentional for migration, but check sensitive datasets.
- The recordings/academy staff grants are intentionally broad; narrow by collection before production.
- Do not accept customer-supplied prices, paid status, or inventory on store order creation. Perform checkout and order writes through a trusted backend with payment verification.
- Firestore Security Rules do not govern Firebase Admin SDK/server-side bypasses, Google Drive, Calendar, Gmail, Google Tasks, or IndexedDB data. Each needs separate IAM/OAuth permissions.
- A query for public products must enforce `published == true`; rules are not filters.
- Run rules compiler and emulator tests before production; this commit has **not** tested or activated the rules.
