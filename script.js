// --- CANVAS SETUP ---
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 400;
canvas.height = 600;

// --- CONFIG ---
const ROWS = 15;
const COLS = 9;
const BUBBLE_RADIUS = 20;
const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f1c40f", "#9b59b6"];

// --- GRID ---
let grid = [];

function initGrid() {
  for (let row = 0; row < ROWS; row++) {
    grid[row] = [];
    for (let col = 0; col < COLS; col++) {
      if (row < 5) {
        grid[row][col] = {
          color: COLORS[Math.floor(Math.random() * COLORS.length)]
        };
      } else {
        grid[row][col] = null;
      }
    }
  }
}

// --- GRID POSITION TO PIXELS ---
function getBubbleX(row, col) {
  let x = col * 40 + BUBBLE_RADIUS;
  if (row % 2 !== 0) {
    x = x + 20;
  }
  return x;
}

function getBubbleY(row) {
  let y = row * 35 + BUBBLE_RADIUS;
  return y;
}

// --- DRAW A SINGLE BUBBLE ---
function drawBubble(x, y, color) {
  ctx.beginPath();
  ctx.arc(x, y, BUBBLE_RADIUS - 2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(15, 15, 15, 0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

// --- DRAW THE GRID ---
function drawGrid() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const bubble = grid[row][col];
      if (bubble) {
        const x = getBubbleX(row, col);
        const y = getBubbleY(row);
        drawBubble(x, y, bubble.color);
      }
    }
  }
}

// shooter
const shooter = {
  x: canvas.width / 2,
  y: canvas.height - 40,
  color: COLORS[Math.floor(Math.random() * COLORS.length)]
};

// mouse tracking
let mouseX = 0;
let mouseY = 0;

canvas.addEventListener("mousemove", function(e) {
  mouseX = e.offsetX;
  mouseY = e.offsetY;
});

// draw shooter
function drawShooter() {

  // aim line from shooter to mouse
  ctx.beginPath();
  ctx.moveTo(shooter.x, shooter.y);
  ctx.lineTo(mouseX, mouseY);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.stroke();

  // shooter bubble
  drawBubble(shooter.x, shooter.y, shooter.color);
}

// moving bubble
let movingBubble = null;

canvas.addEventListener("click", function(e) {

  // dont shoot if bubble already flying
  if (movingBubble !== null) return;

  // direction from shooter to mouse
  const dx = mouseX - shooter.x;
  const dy = mouseY - shooter.y;

  // shoot with current color
  movingBubble = {
    x: shooter.x,
    y: shooter.y,
    vx: dx * 0.1,
    vy: dy * 0.1,
    color: shooter.color
  };

  // next random color
  shooter.color = COLORS[Math.floor(Math.random() * COLORS.length)];
});

// check collision
function checkCollision() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col] === null) continue;

      const bx = getBubbleX(row, col);
      const by = getBubbleY(row);

      const dx = movingBubble.x - bx;
      const dy = movingBubble.y - by;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < BUBBLE_RADIUS * 2) {
        return true;
      }
    }
  }
  return false;
}

// get neighbour
function getNeighbours(row, col) {
  let neighbours = [];

  // left and right
  neighbours.push({ row: row, col: col - 1});
  neighbours.push({ row: row, col: col + 1});
  console.log("left right row",row,col)
 

  // top and bottom
  neighbours.push({ row: row - 1, col: col });
  neighbours.push({ row: row + 1, col: col });


  // diagonals depend on odd or even row
  if (row % 2 === 0) {
    neighbours.push({ row: row - 1, col: col - 1 });
    neighbours.push({ row: row + 1, col: col - 1 });
  } else {
    neighbours.push({ row: row - 1, col: col + 1 });
    neighbours.push({ row: row + 1, col: col + 1 });
    
  }
   console.log("neighbour",neighbours)
   console.log("row col",row,col)

  return neighbours;//return 6 nodes
}

// find matches
function findMatches(row, col, color, visited) {

  // out of bounds
  if (row < 0 || row >= ROWS) return [];
  if (col < 0 || col >= COLS) return [];

  // empty cell
  if (grid[row][col] === null) return [];

  // already visited
  if (visited[row][col] === true) return [];

  // different color
  if (grid[row][col].color !== color) return [];

  // mark as visited
  visited[row][col] = true;

  // add this bubble to match list
  let matchList = [];
  matchList.push({ row: row, col: col });

  // check all neighbours
  let neighbours = getNeighbours(row, col);

  for (let i = 0; i < neighbours.length; i++) {
    let n = neighbours[i];
    let foundMatches = findMatches(n.row, n.col, color, visited);
    console.log("this is findMatches",foundMatches);

    for (let j = 0; j < foundMatches.length; j++) {
      matchList.push(foundMatches[j]);
    }
  }

  return matchList;
}

// destroy bubble
function destroyBubbles(matchList) {
  for (let i = 0; i < matchList.length; i++) {
    let item = matchList[i];
    grid[item.row][item.col] = null;
  }
}

// check and destroy
function checkAndDestroy(row, col) {

  // build visited grid
  let visited = [];
  for (let r = 0; r < ROWS; r++) {
    visited[r] = [];
    for (let c = 0; c < COLS; c++) {
      visited[r][c] = false;
    }
  }

  // get color of snapped bubble
  let color = grid[row][col].color;

  // find all connected same color bubbles
  let matchList = findMatches(row, col, color, visited);

  // destroy if 3 or more
  if (matchList.length >= 3) {
    destroyBubbles(matchList);
  }
}

// --- SNAP TO GRID ---
function snapGrid() {
  let bestRow = 0;
  let bestCol = 0;
  let bestDist = 99999;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col] !== null) continue;

      const bx = getBubbleX(row, col);
      const by = getBubbleY(row);

      const dx = movingBubble.x - bx;
      const dy = movingBubble.y - by;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < bestDist) {
        bestDist = dist;
        bestRow = row;
        bestCol = col;
      }
    }
  }

  // lock bubble into grid
  grid[bestRow][bestCol] = { color: movingBubble.color };
  movingBubble = null;

  // check for matches and destroy
  checkAndDestroy(bestRow, bestCol);
}

// --- UPDATE ---
function update() {
  if (movingBubble === null) return;

  // move the bubble
  movingBubble.x = movingBubble.x + movingBubble.vx;
  movingBubble.y = movingBubble.y + movingBubble.vy;

  // hit left wall
  if (movingBubble.x < 0) {
    movingBubble.vx = -movingBubble.vx;
  }

  // hit right wall
  if (movingBubble.x > canvas.width) {
    movingBubble.vx = -movingBubble.vx;
  }

  // hit top
  if (movingBubble.y < 0) {
    snapGrid();
    return;
  }

  // hit grid bubble
  if (checkCollision()) {
    snapGrid();
  }
}

// --- DRAW ---
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawShooter();

  if (movingBubble !== null) {
    drawBubble(movingBubble.x, movingBubble.y, movingBubble.color);
  }
}

// --- GAME LOOP ---
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// --- START ---
initGrid();
gameLoop();