import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const uid = process.argv[2];
if (!uid) {
  console.error("Usage: node scripts/set-admin-claim.js <USER_UID>");
  process.exit(1);
}

admin.auth().setCustomUserClaims(uid, { admin: true })
  .then(() => {
    console.log("Admin claim granted for UID:", uid);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
