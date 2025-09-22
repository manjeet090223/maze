/* Path Finder Maze — Smooth sliding + connected path visuals + animation + full path exploration win */

const mazeEl = document.getElementById("maze");
const restartBtn = document.getElementById("restart");
const nextBtn = document.getElementById("next");
const autoBtn = document.getElementById("autosolve");
const levelEl = document.getElementById("level");
const movesEl = document.getElementById("moves");
const timerEl = document.getElementById("timer");
const winModal = document.getElementById("winModal");
const winLevel = document.getElementById("winLevel");
const winMoves = document.getElementById("winMoves");
const closeWin = document.getElementById("closeWin");

let gridSize = 9; // must be odd for generator
let maze = [];
let playerPos = { x: 1, y: 1 };
let animating = false;
let moves = 0;
let level = 1;
let timeSeconds = 0;
let timerInterval = null;

// new: track path coverage
let totalPathCells = 0;
let visitedCells = new Set();

/* ========== Maze generation (Recursive Backtracking) ========== */
function generateMaze(size) {
  const grid = Array.from({ length: size }, () => Array(size).fill(0));

  function carve(x, y) {
    const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]].sort(() => Math.random() - 0.5);
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && grid[ny][nx] === 0) {
        grid[ny][nx] = 1;
        grid[y + dy / 2][x + dx / 2] = 1;
        carve(nx, ny);
      }
    }
  }

  grid[1][1] = 1;
  carve(1, 1);
  grid[1][1] = 1;
  return grid;
}

/* ========== Rendering ========== */
function renderMaze() {
  mazeEl.innerHTML = "";
  mazeEl.style.gridTemplateColumns = `repeat(${gridSize}, 44px)`;
  mazeEl.style.gridTemplateRows = `repeat(${gridSize}, 44px)`;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.x = x;
      cell.dataset.y = y;

      if (maze[y][x] === 0) {
        cell.classList.add("wall");
      } else {
        cell.classList.add("path");
        const up = (maze[y - 1] && maze[y - 1][x] === 1);
        const down = (maze[y + 1] && maze[y + 1][x] === 1);
        const left = (maze[y][x - 1] === 1);
        const right = (maze[y][x + 1] === 1);
        if (up) cell.classList.add("conn-up");
        if (down) cell.classList.add("conn-down");
        if (left) cell.classList.add("conn-left");
        if (right) cell.classList.add("conn-right");
      }

      if (playerPos.x == x && playerPos.y == y) {
        cell.classList.add("player");
      }

      mazeEl.appendChild(cell);
    }
  }
}

function getCellEl(x, y) {
  return mazeEl.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
}

/* ========== Movement ========== */
function computeSlidePath(dx, dy) {
  const path = [];
  let x = playerPos.x, y = playerPos.y;
  while (true) {
    const nx = x + dx, ny = y + dy;
    if (!(maze[ny] && maze[ny][nx] === 1)) break;
    x = nx; y = ny;
    path.push({ x, y });
  }
  return path;
}

function animatePath(steps, onDone) {
  if (!steps || steps.length === 0) { onDone && onDone(); return; }
  animating = true;
  let i = 0;

  const interval = 120;
  const timer = setInterval(() => {
    // mark previous player cell as visited
    const prev = getCellEl(playerPos.x, playerPos.y);
    if (prev) {
      prev.classList.remove("player");   // remove stone
      prev.classList.add("active");      // mark as visited
    }

    // move player
    playerPos = { x: steps[i].x, y: steps[i].y };
    const curEl = getCellEl(playerPos.x, playerPos.y);
    if (curEl) curEl.classList.add("player"); // stone/marker

    // mark visited
    visitedCells.add(`${playerPos.x},${playerPos.y}`);

    i++;
    if (i >= steps.length) {
      clearInterval(timer);
      animating = false;
      moves++;
      movesEl.textContent = moves;
      onDone && onDone();

      // check win (all paths visited)
      if (visitedCells.size === totalPathCells) {
        setTimeout(() => showWin(), 200);
      }
    }
  }, interval);
}


function tryMove(dx, dy) {
  if (animating) return;
  const steps = computeSlidePath(dx, dy);
  if (!steps.length) return; // nothing to do

  // ✅ Mark starting cell as active too
  const startEl = getCellEl(playerPos.x, playerPos.y);
  if (startEl) startEl.classList.add("active");

  animatePath(steps);
}


/* Key controls */
document.addEventListener("keydown", (e) => {
  if (animating) return;
  if (e.key === "ArrowUp") tryMove(0, -1);
  if (e.key === "ArrowDown") tryMove(0, 1);
  if (e.key === "ArrowLeft") tryMove(-1, 0);
  if (e.key === "ArrowRight") tryMove(1, 0);
});

/* ========== Game flow ========== */
function startTimer() {
  clearInterval(timerInterval);
  timeSeconds = 0;
  timerEl.textContent = `${timeSeconds}s`;
  timerInterval = setInterval(() => {
    timeSeconds++;
    timerEl.textContent = `${timeSeconds}s`;
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
}

restartBtn.addEventListener("click", () => startLevel(level));
nextBtn.addEventListener("click", () => {
  level++;
  gridSize = Math.min(21, 7 + level * 2);
  startLevel(level);
});
closeWin && closeWin.addEventListener("click", () => winModal.classList.add("hidden"));

function showWin() {
  stopTimer();
  winLevel.textContent = level;
  winMoves.textContent = moves;
  winModal.classList.remove("hidden");
}

function startLevel(lvl) {
  moves = 0;
  movesEl.textContent = moves;
  levelEl.textContent = lvl;
  if (gridSize % 2 === 0) gridSize++;
  maze = generateMaze(gridSize);
  playerPos = { x: 1, y: 1 };
  renderMaze();
  startTimer();

  // count total path cells
  totalPathCells = 0;
  visitedCells.clear();
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (maze[y][x] === 1) totalPathCells++;
    }
  }

  // mark starting cell visited
  visitedCells.add("1,1");

  // ✅ highlight starting cell as active
  const startEl = getCellEl(1,1);
  if (startEl) startEl.classList.add("active");
}


startLevel(level);
