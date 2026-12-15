// Saves contact-form enquiries to Firestore (collection "enquiries").
// The Firebase SDK is loaded only when someone actually sends a message.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

let dbPromise;
function getDb() {
  dbPromise ??= (async () => {
    const [{ initializeApp }, fs] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-firestore.js'),
    ]);
    const app = initializeApp(firebaseConfig);
    const db = fs.getFirestore(app);
    if (isLocal && firebaseConfig.apiKey === 'REPLACE_ME') {
      fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    }
    return { db, fs };
  })();
  return dbPromise;
}

/** True until a real Firebase project's config is pasted into firebase-config.js. */
export const isPrototype = firebaseConfig.apiKey === 'REPLACE_ME' && !isLocal;

export async function sendEnquiry({ name, email, phone, topic, message, lang }) {
  if (isPrototype) {
    const err = new Error('Contact form is not connected to Firebase yet.');
    err.code = 'prototype';
    throw err;
  }
  const { db, fs } = await getDb();
  const doc = {
    name, email, message, topic, lang,
    createdAt: fs.serverTimestamp(),
  };
  if (phone) doc.phone = phone;
  await fs.addDoc(fs.collection(db, 'enquiries'), doc);
}
