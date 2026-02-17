// Grid Renderer — shared grid rendering and color logic for MARC puzzles

const COLORS = [
    { bg: '#1A202C', fg: '#E2E8F0', name: 'Black' },
    { bg: '#E53E3E', fg: '#FFFFFF', name: 'Red' },
    { bg: '#38A169', fg: '#FFFFFF', name: 'Green' },
    { bg: '#3182CE', fg: '#FFFFFF', name: 'Blue' },
    { bg: '#D69E2E', fg: '#FFFFFF', name: 'Yellow' },
    { bg: '#805AD5', fg: '#FFFFFF', name: 'Purple' },
    { bg: '#DD6B20', fg: '#FFFFFF', name: 'Orange' },
    { bg: '#319795', fg: '#FFFFFF', name: 'Teal' },
    { bg: '#E53E8A', fg: '#FFFFFF', name: 'Pink' },
    { bg: '#CBD5E0', fg: '#1A202C', name: 'Gray' },
];

/**
 * Render a read-only grid from a 2D array
 * @param {number[][]} gridData - 2D array of color values (0-9)
 * @param {object} opts - Options: { cellSize, showValues, container }
 * @returns {HTMLElement} The grid container element
 */
function renderGrid(gridData, opts = {}) {
    const cellSize = opts.cellSize || '2rem';
    const showValues = opts.showValues ?? false;
    const container = opts.container || document.createElement('div');

    container.innerHTML = '';
    container.className = 'grid-display';
    container.style.gridTemplateColumns = `repeat(${gridData[0]?.length || 0}, ${cellSize})`;

    gridData.forEach((row, r) => {
        row.forEach((rawVal, c) => {
            const val = parseInt(rawVal) || 0;
            const cell = document.createElement('div');
            cell.className = `grid-cell color-${val}`;
            cell.style.width = cellSize;
            cell.style.height = cellSize;
            if (showValues) cell.textContent = val;
            cell.dataset.row = r;
            cell.dataset.col = c;
            container.appendChild(cell);
        });
    });

    return container;
}

/**
 * Render an editable grid that the user can paint on
 * @param {number[][]} gridData - 2D array of color values (0-9)
 * @param {object} opts - Options: { cellSize, selectedColor, onChange, container }
 * @returns {{ element: HTMLElement, getData: Function, setData: Function }}
 */
function renderEditableGrid(gridData, opts = {}) {
    const cellSize = opts.cellSize || '2rem';
    const container = opts.container || document.createElement('div');
    let selectedColor = opts.selectedColor ?? 0;
    let isPainting = false;

    // Deep copy the grid data
    const data = gridData.map(row => row.map(v => parseInt(v) || 0));

    container.innerHTML = '';
    container.className = 'grid-display';
    container.style.gridTemplateColumns = `repeat(${data[0]?.length || 0}, ${cellSize})`;

    function paintCell(cell, r, c) {
        data[r][c] = selectedColor;
        cell.className = `grid-cell editable color-${selectedColor}`;
        cell.textContent = selectedColor;
        if (opts.onChange) opts.onChange(data, r, c, selectedColor);
    }

    data.forEach((row, r) => {
        row.forEach((val, c) => {
            const cell = document.createElement('div');
            cell.className = `grid-cell editable color-${val}`;
            cell.style.width = cellSize;
            cell.style.height = cellSize;
            cell.textContent = val;
            cell.dataset.row = r;
            cell.dataset.col = c;

            cell.addEventListener('mousedown', (e) => {
                e.preventDefault();
                isPainting = true;
                paintCell(cell, r, c);
            });

            cell.addEventListener('mouseenter', () => {
                if (isPainting) paintCell(cell, r, c);
            });

            container.appendChild(cell);
        });
    });

    document.addEventListener('mouseup', () => { isPainting = false; });

    return {
        element: container,
        getData: () => data.map(row => [...row]),
        setData: (newData) => {
            newData.forEach((row, r) => {
                row.forEach((val, c) => {
                    const v = parseInt(val) || 0;
                    data[r][c] = v;
                });
            });
            // Re-render
            const cells = container.querySelectorAll('.grid-cell');
            let i = 0;
            data.forEach((row, r) => {
                row.forEach((val, c) => {
                    cells[i].className = `grid-cell editable color-${val}`;
                    cells[i].textContent = val;
                    i++;
                });
            });
        },
        setSelectedColor: (color) => { selectedColor = color; },
        getSelectedColor: () => selectedColor,
    };
}

/**
 * Render a color palette for selecting paint colors
 * @param {Function} onSelect - Called with color index when selected
 * @param {number} initialColor - Initially selected color
 * @returns {HTMLElement}
 */
function renderPalette(onSelect, initialColor = 0) {
    const container = document.createElement('div');
    container.className = 'flex flex-wrap gap-2';

    COLORS.forEach((color, i) => {
        const btn = document.createElement('button');
        btn.className = `palette-color color-${i} ${i === initialColor ? 'selected' : ''}`;
        btn.textContent = i;
        btn.title = color.name;
        btn.addEventListener('click', () => {
            container.querySelectorAll('.palette-color').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            onSelect(i);
        });
        container.appendChild(btn);
    });

    return container;
}

/**
 * Render a mini preview grid (smaller cells, no interaction)
 * @param {number[][]} gridData
 * @param {string} cellSize
 * @returns {HTMLElement}
 */
function renderMiniGrid(gridData, cellSize = '0.75rem') {
    const container = document.createElement('div');
    container.className = 'grid-display';
    container.style.gridTemplateColumns = `repeat(${gridData[0]?.length || 0}, ${cellSize})`;

    gridData.forEach(row => {
        row.forEach(rawVal => {
            const val = parseInt(rawVal) || 0;
            const cell = document.createElement('div');
            cell.style.width = cellSize;
            cell.style.height = cellSize;
            cell.style.backgroundColor = COLORS[val]?.bg || COLORS[0].bg;
            cell.style.border = '1px solid #2D3748';
            container.appendChild(cell);
        });
    });

    return container;
}
