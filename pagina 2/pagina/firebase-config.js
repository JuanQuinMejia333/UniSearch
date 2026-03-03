// Firebase configuration
// TODO: Replace with your Firebase project config
// Get this from Firebase Console > Project Settings > Add app > Web
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase
let db = null;
let firebaseReady = false;

try {
  const app = firebase.initializeApp(firebaseConfig);
  const { getFirestore } = window;
  db = firebase.firestore();
  firebaseReady = true;
} catch (err) {
  console.warn('Firebase not available:', err);
  firebaseReady = false;
}
