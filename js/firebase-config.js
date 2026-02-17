// Firebase Configuration for MARC Puzzle Website
// Replace these values with your actual Firebase project config

const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
let app, db, auth;

function initFirebase() {
    if (typeof firebase === 'undefined' || !isFirebaseConfigured()) {
        console.warn('Firebase not available — running in offline mode');
        return false;
    }

    try {
        app = firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        // Auth is optional — only available on pages that include the auth SDK
        if (firebase.auth) {
            auth = firebase.auth();
        }
        console.log('Firebase initialized');
        return true;
    } catch (e) {
        console.warn('Firebase init failed — running in offline mode:', e);
        return false;
    }
}

// Check if Firebase is configured (not placeholder values)
function isFirebaseConfigured() {
    return firebaseConfig.apiKey !== "YOUR_API_KEY";
}
