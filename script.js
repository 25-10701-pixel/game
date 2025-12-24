const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

/* =========================
   이미지
========================= */
const background = new Image();
background.src = 'bg.jfif';

const playerImg = new Image();
playerImg.src = 'Na.jfif';

const enemyImg = new Image();
enemyImg.src = 'Cl.jfif';

const itemImg = new Image();
itemImg.src = 'fire.png';

/* =========================
   사운드
========================= */
const bgm = new Audio('cr.mp3');
bgm.loop = true;

const itemSound = new Audio('pop.mp3');
const invincibleHitSound = new Audio('ch.mp3');
const gameOverSound = new Audio('coin.mp3');

/* 🔥 BGM 시작 여부 */
let bgmStarted = false;

/* =========================
   플레이어
========================= */
let playerX = canvas.width / 2;
let playerY = canvas.height / 2;
const playerSize = 50;
const playerSpeed = 4;

/* =========================
   키 입력 상태
========================= */
const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false
};

/* =========================
   게임 상태
========================= */
let isGameOver = false;
let startTime = 0;
let currentTime = 0;

/* =========================
   무적
========================= */
let isInvincible = false;
let invincibleStartTime = 0;
const INVINCIBLE_DURATION = 2000;

/* =========================
   점수
========================= */
let highScore = parseFloat(localStorage.getItem('highScore')) || 0;

/* =========================
   적
========================= */
const enemies = [];
let difficultyMultiplier = 1;
let lastEnemyIncreaseTime = 0;

/* =========================
   아이템
========================= */
const item = { x: 0, y: 0, size: 40, active: true };

/* =========================
   유틸
========================= */
function isTooCloseToPlayer(x, y, minDistance = 80) {
  const dx = x - playerX;
  const dy = y - playerY;
  return Math.sqrt(dx * dx + dy * dy) < minDistance;
}

/* =========================
   초기화
========================= */
function addEnemy() {
  let x, y;
  do {
    x = Math.random() * (canvas.width - playerSize);
    y = Math.random() * (canvas.height - playerSize);
  } while (isTooCloseToPlayer(x, y));

  enemies.push({
    x,
    y,
    width: playerSize,
    height: playerSize,
    speedX: (Math.random() * 2 + 1) * difficultyMultiplier,
    speedY: (Math.random() * 2 + 1) * difficultyMultiplier,
    active: true
  });
}

function initializeEnemies(count) {
  enemies.length = 0;
  for (let i = 0; i < count; i++) addEnemy();
}

function spawnItem() {
  item.x = Math.random() * (canvas.width - item.size);
  item.y = Math.random() * (canvas.height - item.size);
  item.active = true;
}

/* =========================
   그리기
========================= */
function drawBackground() {
  ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
}

function drawPlayer() {
  ctx.drawImage(playerImg, playerX, playerY, playerSize, playerSize);
}

function drawEnemies() {
  enemies.forEach(e => {
    if (e.active) ctx.drawImage(enemyImg, e.x, e.y, e.width, e.height);
  });
}

function drawItem() {
  if (item.active) ctx.drawImage(itemImg, item.x, item.y, item.size, item.size);
}

function drawTime() {
  if (!isGameOver) currentTime = Date.now();
  const t = ((currentTime - startTime) / 1000).toFixed(2);

  ctx.font = '20px Arial';
  ctx.fillStyle = 'white';
  ctx.fillText(`Time : ${t}s`, 10, 30);
  ctx.fillText(`High Score : ${highScore}s`, 10, 55);

  if (isInvincible) {
    const remain = Math.ceil(
      (INVINCIBLE_DURATION - (Date.now() - invincibleStartTime)) / 1000
    );
    ctx.fillText(`INVINCIBLE : ${remain}s`, 10, 80);
  }
}

/* =========================
   플레이어 이동
========================= */
function movePlayer() {
  if (keys.ArrowRight && playerX + playerSize < canvas.width)
    playerX += playerSpeed;
  if (keys.ArrowLeft && playerX > 0)
    playerX -= playerSpeed;
  if (keys.ArrowUp && playerY > 0)
    playerY -= playerSpeed;
  if (keys.ArrowDown && playerY + playerSize < canvas.height)
    playerY += playerSpeed;
}

/* =========================
   적 이동
========================= */
function moveEnemies() {
  enemies.forEach(e => {
    if (!e.active) return;

    e.x += e.speedX;
    e.y += e.speedY;

    if (e.x <= 0 || e.x + e.width >= canvas.width) e.speedX *= -1;
    if (e.y <= 0 || e.y + e.height >= canvas.height) e.speedY *= -1;
  });
}

/* =========================
   충돌
========================= */
function checkItemCollision() {
  if (
    item.active &&
    playerX < item.x + item.size &&
    playerX + playerSize > item.x &&
    playerY < item.y + item.size &&
    playerY + playerSize > item.y
  ) {
    item.active = false;
    isInvincible = true;
    invincibleStartTime = Date.now();
    itemSound.play();
  }
}

function updateInvincibility() {
  if (isInvincible && Date.now() - invincibleStartTime >= INVINCIBLE_DURATION) {
    isInvincible = false;
    spawnItem();
  }
}

function checkEnemyCollision() {
  for (const enemy of enemies) {
    if (!enemy.active) continue;

    if (
      playerX < enemy.x + enemy.width &&
      playerX + playerSize > enemy.x &&
      playerY < enemy.y + enemy.height &&
      playerY + playerSize > enemy.y
    ) {
      if (isInvincible) {
        invincibleHitSound.play();
        startTime -= 1000;
        enemy.active = false;
        setTimeout(() => enemy.active = true, 5000);
      } else {
        gameOverSound.play();
        isGameOver = true;
        updateHighScore();
        return;
      }
    }
  }
}

/* =========================
   난이도
========================= */
function increaseDifficulty() {
  const elapsed = Math.floor((currentTime - startTime) / 1000);
  if (elapsed - lastEnemyIncreaseTime >= 10) {
    difficultyMultiplier += 0.15;
    addEnemy();
    enemies.forEach(e => {
      e.speedX *= 1.15;
      e.speedY *= 1.15;
    });
    lastEnemyIncreaseTime = elapsed;
  }
}

/* =========================
   점수
========================= */
function updateHighScore() {
  const t = ((currentTime - startTime) / 1000).toFixed(2);
  if (t > highScore) {
    highScore = t;
    localStorage.setItem('highScore', highScore);
  }
}

/* =========================
   루프
========================= */
function gameLoop() {
  if (isGameOver) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();
  drawTime();
  drawItem();
  movePlayer();
  drawPlayer();
  drawEnemies();

  moveEnemies();
  checkItemCollision();
  updateInvincibility();
  checkEnemyCollision();
  increaseDifficulty();

  requestAnimationFrame(gameLoop);
}

/* =========================
   🔥 BGM 최초 1회 시작
========================= */
function startBgmOnce() {
  if (!bgmStarted) {
    bgm.play().catch(() => {});
    bgmStarted = true;
  }
}

/* =========================
   입력
========================= */
window.addEventListener('keydown', e => {
  if (e.key in keys) keys[e.key] = true;
  startBgmOnce(); // 🔥 여기
});

window.addEventListener('keyup', e => {
  if (e.key in keys) keys[e.key] = false;
});

/* =========================
   시작
========================= */
background.onload = () => {
  initializeEnemies(3);
  spawnItem();
  startTime = Date.now();
  gameLoop();
};
