// Puzzle Utilities — validation, JSON parsing, grid helpers

/**
 * Normalize a puzzle from various JSON formats to a standard internal format.
 * Handles: string vs number cell values, missing id fields, etc.
 */
function normalizePuzzle(raw) {
    const puzzle = { ...raw };

    // Normalize train/test pairs
    ['train', 'test'].forEach(section => {
        if (puzzle[section]) {
            puzzle[section] = puzzle[section].map((pair, idx) => ({
                id: pair.id ?? idx,
                input: normalizeGrid(pair.input),
                output: normalizeGrid(pair.output),
            }));
        }
    });

    return puzzle;
}

/**
 * Ensure grid values are integers (some puzzles use strings)
 */
function normalizeGrid(grid) {
    if (!grid || !grid.length) return [[]];
    return grid.map(row => row.map(v => parseInt(v) || 0));
}

/**
 * Create a blank grid filled with zeros
 */
function createBlankGrid(rows, cols) {
    return Array.from({ length: rows }, () => Array(cols).fill(0));
}

/**
 * Resize a grid, preserving existing data where possible
 */
function resizeGrid(grid, newRows, newCols) {
    const result = createBlankGrid(newRows, newCols);
    const copyRows = Math.min(grid.length, newRows);
    const copyCols = Math.min(grid[0]?.length || 0, newCols);
    for (let r = 0; r < copyRows; r++) {
        for (let c = 0; c < copyCols; c++) {
            result[r][c] = grid[r][c];
        }
    }
    return result;
}

/**
 * Compare two grids for equality
 */
function gridsEqual(a, b) {
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    for (let r = 0; r < a.length; r++) {
        if (a[r].length !== b[r].length) return false;
        for (let c = 0; c < a[r].length; c++) {
            if (parseInt(a[r][c]) !== parseInt(b[r][c])) return false;
        }
    }
    return true;
}

/**
 * Validate puzzle structure
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validatePuzzle(puzzle) {
    const errors = [];

    if (!puzzle.train || !puzzle.train.length) {
        errors.push('Puzzle must have at least one training pair');
    }
    if (!puzzle.test || !puzzle.test.length) {
        errors.push('Puzzle must have at least one test pair');
    }

    ['train', 'test'].forEach(section => {
        (puzzle[section] || []).forEach((pair, i) => {
            if (!pair.input || !pair.input.length || !pair.input[0]?.length) {
                errors.push(`${section}[${i}] has an empty input grid`);
            }
            if (!pair.output || !pair.output.length || !pair.output[0]?.length) {
                errors.push(`${section}[${i}] has an empty output grid`);
            }
        });
    });

    if (!puzzle.metaphor || !puzzle.metaphor.trim()) {
        errors.push('Puzzle must have a metaphor/title');
    }

    return { valid: errors.length === 0, errors };
}

/**
 * Calculate difficulty based on solve rate
 */
function getDifficulty(solveCount, attemptCount) {
    if (attemptCount === 0) return { label: 'New', class: 'bg-gray-600' };
    const rate = solveCount / attemptCount;
    if (rate >= 0.5) return { label: 'Easy', class: 'badge-easy' };
    if (rate >= 0.2) return { label: 'Medium', class: 'badge-medium' };
    return { label: 'Hard', class: 'badge-hard' };
}

/**
 * Generate a simple session ID for anonymous tracking
 */
function getSessionId() {
    let id = localStorage.getItem('marc_session_id');
    if (!id) {
        id = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('marc_session_id', id);
    }
    return id;
}

/**
 * Convert puzzle to the standard JSON export format
 */
function puzzleToJSON(puzzle) {
    return {
        metaphor: puzzle.metaphor || '',
        description: puzzle.description || '',
        scene_description: puzzle.scene_description || 'none',
        literal_instruction: puzzle.literal_instruction || 'none',
        train: (puzzle.train || []).map(p => ({
            input: p.input,
            output: p.output,
        })),
        test: (puzzle.test || []).map(p => ({
            input: p.input,
            output: p.output,
        })),
    };
}
