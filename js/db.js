// Database — Firestore CRUD operations for puzzles and attempts

// ============ PUZZLE OPERATIONS ============

/**
 * Fetch all approved puzzles
 */
async function getApprovedPuzzles() {
    if (!isFirebaseConfigured()) return getLocalPuzzles();

    const snapshot = await db.collection('puzzles')
        .where('status', '==', 'approved')
        .orderBy('approvedAt', 'desc')
        .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

/**
 * Fetch a single puzzle by ID
 */
async function getPuzzle(puzzleId) {
    if (!isFirebaseConfigured()) return getLocalPuzzleById(puzzleId);

    const doc = await db.collection('puzzles').doc(puzzleId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
}

/**
 * Submit a new puzzle for review
 */
async function submitPuzzle(puzzleData) {
    if (!isFirebaseConfigured()) {
        return saveLocalPuzzle(puzzleData);
    }

    return await db.collection('puzzles').add({
        ...puzzleData,
        status: 'pending',
        submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
        approvedAt: null,
        reviewNote: null,
        solveCount: 0,
        attemptCount: 0,
    });
}

/**
 * Get pending puzzles (admin only)
 */
async function getPendingPuzzles() {
    if (!isFirebaseConfigured()) return [];

    const snapshot = await db.collection('puzzles')
        .where('status', '==', 'pending')
        .orderBy('submittedAt', 'desc')
        .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

/**
 * Get all puzzles (admin only)
 */
async function getAllPuzzles() {
    if (!isFirebaseConfigured()) return getLocalPuzzles();

    const snapshot = await db.collection('puzzles')
        .orderBy('submittedAt', 'desc')
        .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

/**
 * Approve a puzzle
 */
async function approvePuzzle(puzzleId, note = '') {
    if (!isFirebaseConfigured()) return;

    await db.collection('puzzles').doc(puzzleId).update({
        status: 'approved',
        approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
        reviewNote: note || null,
    });
}

/**
 * Reject a puzzle
 */
async function rejectPuzzle(puzzleId, note = '') {
    if (!isFirebaseConfigured()) return;

    await db.collection('puzzles').doc(puzzleId).update({
        status: 'rejected',
        reviewNote: note || null,
    });
}

/**
 * Delete a puzzle
 */
async function deletePuzzle(puzzleId) {
    if (!isFirebaseConfigured()) {
        removeLocalPuzzle(puzzleId);
        return;
    }

    await db.collection('puzzles').doc(puzzleId).delete();
}

/**
 * Update a puzzle
 */
async function updatePuzzle(puzzleId, updates) {
    if (!isFirebaseConfigured()) return;

    await db.collection('puzzles').doc(puzzleId).update(updates);
}

// ============ SOLVE ATTEMPTS ============

/**
 * Record a solve attempt
 */
async function recordAttempt(puzzleId, solved) {
    if (!isFirebaseConfigured()) {
        recordLocalAttempt(puzzleId, solved);
        return;
    }

    const batch = db.batch();

    // Add attempt record
    const attemptRef = db.collection('solveAttempts').doc();
    batch.set(attemptRef, {
        puzzleId,
        sessionId: getSessionId(),
        solved,
        attemptedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    // Update puzzle stats
    const puzzleRef = db.collection('puzzles').doc(puzzleId);
    batch.update(puzzleRef, {
        attemptCount: firebase.firestore.FieldValue.increment(1),
        ...(solved ? { solveCount: firebase.firestore.FieldValue.increment(1) } : {}),
    });

    await batch.commit();
}

// ============ ADMIN MANAGEMENT ============

/**
 * Add an admin by email (creates entry in admins collection)
 */
async function addAdmin(uid, email) {
    if (!isFirebaseConfigured()) return;
    await db.collection('admins').doc(uid).set({ email, addedAt: firebase.firestore.FieldValue.serverTimestamp() });
}

/**
 * Remove an admin
 */
async function removeAdmin(uid) {
    if (!isFirebaseConfigured()) return;
    await db.collection('admins').doc(uid).delete();
}

/**
 * Get all admins
 */
async function getAdmins() {
    if (!isFirebaseConfigured()) return [];
    const snapshot = await db.collection('admins').get();
    return snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
}

// ============ LOCAL/OFFLINE FALLBACK ============
// When Firebase isn't configured, use localStorage + bundled seed data

let _localPuzzles = null;

async function loadLocalPuzzles() {
    if (_localPuzzles) return _localPuzzles;

    // Try loading from localStorage first
    const stored = localStorage.getItem('marc_puzzles');
    if (stored) {
        _localPuzzles = JSON.parse(stored);
        return _localPuzzles;
    }

    // Load seed data
    try {
        const resp = await fetch('data/seed-puzzles.json');
        const puzzles = await resp.json();
        _localPuzzles = puzzles.map((p, i) => ({
            id: 'local_' + i,
            ...p,
            status: 'approved',
            solveCount: 0,
            attemptCount: 0,
        }));
        localStorage.setItem('marc_puzzles', JSON.stringify(_localPuzzles));
    } catch (e) {
        console.warn('Could not load seed puzzles:', e);
        _localPuzzles = [];
    }

    return _localPuzzles;
}

async function getLocalPuzzles() {
    const puzzles = await loadLocalPuzzles();
    return puzzles.filter(p => p.status === 'approved');
}

async function getLocalPuzzleById(id) {
    const puzzles = await loadLocalPuzzles();
    return puzzles.find(p => p.id === id) || null;
}

function saveLocalPuzzle(puzzleData) {
    loadLocalPuzzles().then(puzzles => {
        const newPuzzle = {
            id: 'local_' + Date.now(),
            ...puzzleData,
            status: 'approved', // Auto-approve in offline mode
            solveCount: 0,
            attemptCount: 0,
        };
        puzzles.push(newPuzzle);
        localStorage.setItem('marc_puzzles', JSON.stringify(puzzles));
        _localPuzzles = puzzles;
        return newPuzzle;
    });
}

function removeLocalPuzzle(id) {
    loadLocalPuzzles().then(puzzles => {
        _localPuzzles = puzzles.filter(p => p.id !== id);
        localStorage.setItem('marc_puzzles', JSON.stringify(_localPuzzles));
    });
}

function recordLocalAttempt(puzzleId, solved) {
    loadLocalPuzzles().then(puzzles => {
        const puzzle = puzzles.find(p => p.id === puzzleId);
        if (puzzle) {
            puzzle.attemptCount = (puzzle.attemptCount || 0) + 1;
            if (solved) puzzle.solveCount = (puzzle.solveCount || 0) + 1;
            localStorage.setItem('marc_puzzles', JSON.stringify(puzzles));
        }
    });
}
