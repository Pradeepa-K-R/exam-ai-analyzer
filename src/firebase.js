import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Replace this config with YOUR EXACT CONFIG from Firebase Console
  const firebaseConfig = {
    apiKey: "AIzaSyCu-OFB4EeIyLj8pp5zVSD_18DAQjsL3X8",
    authDomain: "exam-analyzer-3b77b.firebaseapp.com",
    projectId: "exam-analyzer-3b77b",
    storageBucket: "exam-analyzer-3b77b.firebasestorage.app",
    messagingSenderId: "90788243306",
    appId: "1:90788243306:web:a29bef105ecb2332c52713"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
export const auth = getAuth(app);