/**
 * Assign existing Firestore data to one user (and optionally create that user's login).
 *
 * The app ties data to a user through the user's LOWERCASE EMAIL:
 *   workspaceHubWorkspaces / workspaceHubProjects / documentNexusWorkspaces / documentNexusDocuments -> owner
 *   highlights / annotations                                                                        -> userId
 *   bookmarks / favorites / follows                                                                 -> userEmail
 * Child collections (pages, doc_pages, doc_indices, drafts ...) hang off a project via projectId /
 * listingId, so they follow their project automatically and need no change.
 *
 * Usage (from the repo root):
 *   npx tsx backend/scripts/assignDataToUser.ts --email you@gmail.com --key ./serviceAccountKey.json            # dry run
 *   NEW_USER_PASSWORD='strong-pass' npx tsx backend/scripts/assignDataToUser.ts --email you@gmail.com \
 *        --key ./serviceAccountKey.json --create-user --apply                                                    # write
 *
 * Flags:
 *   --apply        actually write (default is a dry run that only prints counts)
 *   --create-user  create/overwrite users/<email> with a bcrypt hash of $NEW_USER_PASSWORD
 *   --force-all    reassign EVERY document, even ones already owned by another existing user
 *                  (default: only documents with no owner, or whose owner has no users/<owner> doc)
 *   --key <file>   service-account JSON (or set GOOGLE_APPLICATION_CREDENTIALS)
 */
import fs from "fs";
import bcrypt from "bcryptjs";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

const email = (opt("email") || "").trim().toLowerCase();
if (!email.includes("@")) { console.error("Missing/invalid --email"); process.exit(1); }
const APPLY = flag("apply");
const FORCE = flag("force-all");

const keyPath = opt("key") || process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (keyPath) {
  initializeApp({ credential: cert(JSON.parse(fs.readFileSync(keyPath, "utf8"))) });
} else if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
  initializeApp({ credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  }) });
} else {
  initializeApp({ credential: applicationDefault() });
}
const db = getFirestore();

const TARGETS: { col: string; field: string }[] = [
  { col: "workspaceHubWorkspaces", field: "owner" },
  { col: "workspaceHubProjects", field: "owner" },
  { col: "documentNexusWorkspaces", field: "owner" },
  { col: "documentNexusDocuments", field: "owner" },
  { col: "highlights", field: "userId" },
  { col: "annotations", field: "userId" },
  { col: "bookmarks", field: "userEmail" },
  { col: "favorites", field: "userEmail" },
  { col: "follows", field: "userEmail" },
];

async function main() {
  console.log(`Project: ${(db as any)._settings?.projectId ?? "(from credentials)"}  | target user: ${email} | ${APPLY ? "APPLY" : "DRY RUN"}${FORCE ? " | force-all" : ""}`);

  // 1. login account
  if (flag("create-user")) {
    const pw = process.env.NEW_USER_PASSWORD;
    if (!pw || pw.length < 6) { console.error("Set NEW_USER_PASSWORD (min 6 chars) when using --create-user"); process.exit(1); }
    if (APPLY) {
      await db.collection("users").doc(email).set({
        email, password: await bcrypt.hash(pw, 10), role: "user", isSocial: false,
        createdAt: new Date().toISOString(),
      }, { merge: true });
      console.log(`users/${email}: created/updated with the given password`);
    } else console.log(`users/${email}: would be created/updated`);
  }

  // 2. which owners are "real" (have a users/<email> doc)?
  const userIds = new Set((await db.collection("users").listDocuments()).map(d => d.id.toLowerCase()));
  userIds.add(email);

  // 3. backup + reassign
  const backup: Record<string, Record<string, any>> = {};
  let total = 0;
  for (const { col, field } of TARGETS) {
    const snap = await db.collection(col).get();
    const toChange = snap.docs.filter(d => {
      const cur = d.get(field);
      if (cur === email) return false;
      if (FORCE) return true;
      return !cur || cur === "anonymous" || !userIds.has(String(cur).toLowerCase());
    });
    console.log(`${col.padEnd(26)} ${String(snap.size).padStart(5)} docs, ${String(toChange.length).padStart(5)} to assign (${field})`);
    total += toChange.length;
    if (!toChange.length) continue;
    backup[col] = Object.fromEntries(toChange.map(d => [d.id, { [field]: d.get(field) ?? null }]));
    if (!APPLY) continue;
    for (let i = 0; i < toChange.length; i += 400) {
      const batch = db.batch();
      toChange.slice(i, i + 400).forEach(d => batch.update(d.ref, { [field]: email }));
      await batch.commit();
    }
  }

  if (APPLY && total) {
    const f = `assign-backup-${Date.now()}.json`;
    fs.writeFileSync(f, JSON.stringify(backup, null, 2));
    console.log(`Done. ${total} documents reassigned. Previous values saved to ${f} (use it to undo).`);
  } else if (!APPLY) {
    console.log(`Dry run only. ${total} documents would change. Re-run with --apply to write.`);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
