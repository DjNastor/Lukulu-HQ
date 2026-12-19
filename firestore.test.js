const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_nastor";
const BOB_UID = "bob_other";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (testEnv) await testEnv.clearFirestore();
});

test("Unauthenticated user cannot read or write any Lukulu collection", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const ts = new Date(Date.now() - 1000);
  await assertFails(unauthDb.collection(`users/${ALICE_UID}/radioPitches`).get());
  await assertFails(
    unauthDb.collection(`users/${ALICE_UID}/tracks`).doc("t1").set({
      userId: ALICE_UID,
      title: "Unauthorized Track",
      stage: "Planning",
      createdAt: ts,
      updatedAt: ts,
    })
  );
});

test("Authenticated owner: valid Workspace, RadioPitch, Approval, BrandDeal, and Track CRUD succeed", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const created = new Date(Date.now() - 5000);
  const updated = new Date(Date.now() - 1000);

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/workspaces`).doc("hq").set({
      userId: ALICE_UID,
      labelName: "Lukulu Recordings",
      ownerEmail: "nastor@expand.co.za",
      autoCreate: true,
      plannedRatePerDay: 28,
      frequency: "Daily",
      selectedOrgsCsv: "SAMRO Work,CAPASSO",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/radioPitches`).doc("rp-1").set({
      userId: ALICE_UID,
      track: "iPatte",
      outlet: "Metro FM Urban Beat",
      recipientEmail: "submissions@metrofm.co.za",
      status: "QC pending",
      followUpDate: "2026-10-20",
      notes: "AfroTech single",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/radioPitches`).doc("rp-1").update({
      status: "Sent",
      updatedAt: updated,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/approvals`).doc("ap-1").set({
      userId: ALICE_UID,
      title: "Digital Retro 3000x3000 Cover",
      area: "Release",
      owner: "DJ Nastor",
      dueDate: "2026-10-16",
      status: "Pending",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/brandDeals`).doc("deal-hollard").set({
      userId: ALICE_UID,
      brand: "Hollard",
      description: "84 mp3 60sec trim",
      status: "EXPIRED WeTransfer",
      actionNote: "Re-upload urgent",
      atRiskFlag: true,
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-1").set({
      userId: ALICE_UID,
      title: "Trooth",
      artist: "DJ Nastor",
      isrc: "GBWUL2651894",
      genre: "Afro House",
      releaseDate: "2026-10-16",
      stage: "Released",
      createdAt: created,
      updatedAt: created,
    })
  );

  // List queries succeed on user subcollections
  await assertSucceeds(aliceDb.collection(`users/${ALICE_UID}/radioPitches`).get());
  await assertSucceeds(aliceDb.collection(`users/${ALICE_UID}/approvals`).get());
});

test("Rejects @DocumentId id key, ghost fields, immutable createdAt mutation, future timestamp, and cross-user reads", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const created = new Date(Date.now() - 5000);

  // Reject explicit id key
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-bad").set({
      id: "tr-bad",
      userId: ALICE_UID,
      title: "Bad Track",
      stage: "Planning",
      createdAt: created,
      updatedAt: created,
    })
  );

  // Reject ghost field & future timestamp
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/approvals`).doc("ap-ghost").set({
      userId: ALICE_UID,
      title: "Ghost",
      area: "Rights",
      owner: "DJ Nastor",
      status: "Pending",
      isAdmin: true,
      createdAt: created,
      updatedAt: created,
    })
  );
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-future").set({
      userId: ALICE_UID,
      title: "Future",
      stage: "Planning",
      createdAt: new Date(Date.now() + 60000),
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-own").set({
      userId: ALICE_UID,
      title: "Alice Track",
      stage: "Planning",
      createdAt: created,
      updatedAt: created,
    })
  );

  // Reject immutable createdAt update
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-own").update({
      createdAt: new Date(Date.now() - 1000),
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Cross-user Bob blocked from Alice's data
  await assertFails(bobDb.collection(`users/${ALICE_UID}/tracks`).get());
  await assertFails(bobDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-own").get());
  await assertFails(
    bobDb.collection(`users/${ALICE_UID}/tracks`).doc("tr-own").update({
      stage: "Hijacked",
      updatedAt: new Date(Date.now() - 1000),
    })
  );
});

test("Vault collections enforce owner-only access, safe https URLs, reject plaintext password fields, and keep audit logs immutable", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const created = new Date(Date.now() - 5000);
  const updated = new Date(Date.now() - 1000);

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/vaultCategories`).doc("cat-radio").set({
      userId: ALICE_UID,
      name: "Radio & Music Promotion",
      description: "Promoly and radio submission portals",
      iconKey: "radio",
      isCustom: false,
      sortOrder: 2,
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/vaultPlatforms`).doc("vp-promoly").set({
      userId: ALICE_UID,
      platformName: "Promoly",
      websiteUrl: "https://promoly.com",
      categoryName: "Radio & Music Promotion",
      accountLabel: "Lukulu Label Promo",
      username: "lukulurecordings",
      email: "lukulurecordings@gmail.com",
      hasCredential: true,
      passwordStrength: "Strong",
      mfaEnabled: true,
      description: "DJ & radio promo portal",
      notes: "Use official browser sign-in",
      accountRef: "PROMO-1",
      isFavorite: true,
      lastAccessedIso: "2026-12-17",
      passwordUpdatedIso: "2026-12-17",
      createdIso: "2026-12-17",
      createdAt: created,
      updatedAt: created,
    })
  );

  // Reject storing plaintext password or extra keys in Firestore
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/vaultPlatforms`).doc("vp-bad-secret").set({
      userId: ALICE_UID,
      platformName: "BadPlatform",
      websiteUrl: "https://promoly.com",
      categoryName: "Radio & Music Promotion",
      hasCredential: true,
      passwordStrength: "Strong",
      mfaEnabled: false,
      isFavorite: false,
      password: "plaintext-should-fail",
      createdAt: created,
      updatedAt: created,
    })
  );

  // Reject unsafe javascript: URL
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/vaultPlatforms`).doc("vp-bad-url").set({
      userId: ALICE_UID,
      platformName: "Evil",
      websiteUrl: "javascript:alert(1)",
      categoryName: "Other Services",
      hasCredential: false,
      passwordStrength: "Unset",
      mfaEnabled: false,
      isFavorite: false,
      createdAt: created,
      updatedAt: created,
    })
  );

  // Audit logs allow create & read, deny update/delete and cross-user reads
  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/vaultAuditLogs`).doc("val-1").set({
      userId: ALICE_UID,
      platformId: "vp-promoly",
      platformName: "Promoly",
      actionType: "OPENED_WEBSITE",
      actorEmail: "googlepushplaymusic@gmail.com",
      detail: "Launched https://promoly.com",
      timestampEpochMs: Date.now(),
      createdAt: created,
      updatedAt: created,
    })
  );
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/vaultAuditLogs`).doc("val-1").update({
      detail: "Tampered",
      updatedAt: updated,
    })
  );
  await assertFails(aliceDb.collection(`users/${ALICE_UID}/vaultAuditLogs`).doc("val-1").delete());
  await assertFails(bobDb.collection(`users/${ALICE_UID}/vaultPlatforms`).get());
});
