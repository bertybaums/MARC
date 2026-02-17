// Auth — Admin authentication state management

let currentUser = null;
let isAdmin = false;

/**
 * Initialize auth state listener
 */
function initAuth(onAuthChange) {
    if (!isFirebaseConfigured() || typeof auth === 'undefined') {
        console.warn('Auth not available — Firebase not configured');
        if (onAuthChange) onAuthChange(null, false);
        return;
    }

    auth.onAuthStateChanged(async (user) => {
        currentUser = user;
        if (user) {
            isAdmin = await checkIsAdmin(user.uid);
        } else {
            isAdmin = false;
        }
        if (onAuthChange) onAuthChange(user, isAdmin);
    });
}

/**
 * Sign in with email and password
 */
async function signIn(email, password) {
    if (!isFirebaseConfigured()) throw new Error('Firebase not configured');
    const cred = await auth.signInWithEmailAndPassword(email, password);
    return cred.user;
}

/**
 * Sign out
 */
async function signOut() {
    if (auth) await auth.signOut();
    currentUser = null;
    isAdmin = false;
}

/**
 * Check if a UID is in the admins collection
 */
async function checkIsAdmin(uid) {
    if (!isFirebaseConfigured() || !db) return false;
    try {
        const doc = await db.collection('admins').doc(uid).get();
        return doc.exists;
    } catch (e) {
        console.error('Error checking admin status:', e);
        return false;
    }
}

/**
 * Get current auth state
 */
function getAuthState() {
    return { user: currentUser, isAdmin };
}
