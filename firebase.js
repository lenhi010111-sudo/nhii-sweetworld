import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAQoDJnmdtO6Gf_bKALy5_rw3vvoha_ANE",
  authDomain: "nhii-sweetworld-bbbc3.firebaseapp.com",
  projectId: "nhii-sweetworld-bbbc3",
  storageBucket: "nhii-sweetworld-bbbc3.firebasestorage.app",
  messagingSenderId: "366507325317",
  appId: "1:366507325317:web:24b293353da5d0c1f436ec",
  measurementId: "G-YWS53TCF5W"
};

export const ADMIN_UID = "Wy8YDpa4Z6aQEN8mCNdkELDq6lO2";

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
