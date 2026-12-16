// Sends an iPhone push notification whenever the parent publishes a ranking change.
// A "move" notice goes to the kid it's about; a "crown" (new #1) notice goes to every linked kid.
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();

const DEAD = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument']);

exports.notifyKids = onDocumentCreated('families/{fid}/notices/{nid}', async (event) => {
  const n = event.data && event.data.data();
  if (!n || !n.text) return;
  const db = getFirestore();

  const claims = await db.collection(`families/${event.params.fid}/claims`).get();
  const uids = claims.docs.filter((d) => n.kind === 'crown' || d.data().kid === n.kid).map((d) => d.id);
  if (!uids.length) return;

  const users = await db.getAll(...uids.map((u) => db.doc(`users/${u}`)));
  const pairs = [];
  users.forEach((u) => ((u.exists && u.data().tokens) || []).forEach((t) => pairs.push([u.id, t])));
  if (!pairs.length) return;

  const title = n.kind === 'crown' ? 'New #1' : (n.to < n.from ? 'You moved up' : 'You moved down');
  for (let i = 0; i < pairs.length; i += 500) {
    const batch = pairs.slice(i, i + 500);
    const res = await getMessaging().sendEachForMulticast({
      tokens: batch.map((p) => p[1]),
      notification: { title, body: n.text },
      apns: { payload: { aps: { sound: 'default' } } },
    });
    await Promise.all(res.responses.map((r, j) => (!r.success && r.error && DEAD.has(r.error.code))
      ? db.doc(`users/${batch[j][0]}`).update({ tokens: FieldValue.arrayRemove(batch[j][1]) })
      : null));
  }
});
