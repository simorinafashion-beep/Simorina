// Firebase: Google লগইন ও Analytics (web config গোপন কিছু নয়)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';
import { getAnalytics, isSupported } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-analytics.js';

const app = initializeApp({
  apiKey: 'AIzaSyBJo0mhUsPR0fNbkV6YHMFKZEW_1SowYdE',
  authDomain: 'simorina-6694f.firebaseapp.com',
  projectId: 'simorina-6694f',
  storageBucket: 'simorina-6694f.firebasestorage.app',
  messagingSenderId: '215750897901',
  appId: '1:215750897901:web:6b72ca2a43a288d660dce4',
  measurementId: 'G-MRVBRGTK3P'
});
isSupported().then(ok => ok && getAnalytics(app)).catch(() => {});

window.googleIdToken = async () => {
  const auth = getAuth(app);
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  const token = await user.getIdToken();
  await signOut(auth); // সেশন সাইটের নিজের কুকিতে থাকে
  return token;
};
