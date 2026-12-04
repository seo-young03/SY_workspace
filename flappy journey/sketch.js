// ================================================
// FLAPPY JOURNEY
// HandPose + p5.js
// ================================================

// -----------------------------
// 기본 변수
// -----------------------------

let video;
let handPose;
let hands = [];

let webcamOverlay;
let webcamCtx;

let duckImg;
let bg1;
let jumpImg;
let bendImg;

let startImg;
let overImg;
let overTextImg;

// 보상 화면 이미지
let rewardTextImg;
let restartButtonImg;
let flowerStorageButtonImg = [];
let selectedFlowerImg = null;

// 꽃 보관함 이미지
let resumeButtonImg;
let storageBackgroundImg;
let frameImg;
let nextButtonImg;
let vaseImg;

let flowerImages = [];

// 꽃 보관함 데이터
let flowerCollection = [];
let vaseFlowers = [];

let storagePage = 0;

let draggingFlowerIndex = -1;
let dragMouseX = 0;
let dragMouseY = 0;

const FLOWERS_PER_PAGE = 6;

const STORAGE_KEY = "flappyJourneyFlowerCollection";
const VASE_KEY = "flappyJourneyVaseFlowers";

let modelReady = false;

let gameState = "START";
// START / PLAYING / FINISH_PENDING / REWARD / FLOWER_STORAGE

let overAlpha = 0;
let overTextAlpha = 0;

let currentGesture = "IDLE";
let candidateGesture = "IDLE";
let candidateFrames = 0;
let previousGesture = "IDLE";

const REQUIRED_FRAMES = 5;

const PINCH_THRESHOLD = 0.3;
const OPEN_THRESHOLD = 1.12;
const FIST_THRESHOLD = 1.1;

const GAME_W = 720;
const GAME_H = 480;

let duckX = 125;

const DUCK_W = 112;
const DUCK_H = 112;

const GROUND_Y = 360;

// -----------------------------
// 시작 버튼 클릭 영역
// -----------------------------

const START_BUTTON_X = GAME_W / 2;
const START_BUTTON_Y = (700 / 1080) * GAME_H;

const START_BUTTON_W = 380;
const START_BUTTON_H = 90;

// -----------------------------
// 꽃 획득 화면 버튼
// -----------------------------

const RESTART_BUTTON_BOUNDS = {
  x: 24,
  y: 22,
  w: 132,
  h: 40,
};

const FLOWER_STORAGE_BUTTON_BOUNDS = {
  x: 564,
  y: 22,
  w: 132,
  h: 40,
};

// -----------------------------
// 첫 장애물 시간
// -----------------------------

let gameStartTime = 0;
let firstObstacleCreated = false;

const FIRST_OBSTACLE_DELAY = 1000;

// -----------------------------
// 점프 변수
// -----------------------------

let isJumping = false;
let jumpStartTime = 0;
let jumpStartX = 0;

const JUMP_DURATION = 850;
const JUMP_HEIGHT = 175;
const JUMP_FORWARD_DISTANCE = 145;

// -----------------------------
// 걷기 및 이동
// -----------------------------

let walkTime = 0;
let backgroundOffset = 0;

const BACKGROUND_SPEED = 75;
const BEND_SPEED = 90;

const CAMERA_TARGET_X = 210;
const CAMERA_FOLLOW_SPEED = 0.08;
const CAMERA_MAX_SHIFT = 3;

const WALKING_DUCK_OFFSET_Y = 10;

// -----------------------------
// 장애물 변수
// -----------------------------

let obstacles = [];
let obstacleDistance = 0;

const OBSTACLE_INTERVAL = 360;

const OBSTACLE_W = 115;
const JUMP_OBSTACLE_H = 145;
const BEND_OBSTACLE_H = 285;

let nextObstacleType = "JUMP";

let passedObstacles = 0;
let spawnedObstacles = 0;

const MAX_OBSTACLES = 10;

// 장애물 통과 축하 파티클 및 효과음
let celebrationParticles = [];
let gameAudioContext = null;

// -----------------------------
// 충돌 상태
// -----------------------------

let collisionBlocked = false;
let collisionType = "";

// -----------------------------
// 손 관절 연결 정보
// -----------------------------

const connections = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

// ================================================
// 이미지 및 HandPose 모델 불러오기
// ================================================

function preload() {
  duckImg = loadImage("assets/duck.png");
  bg1 = loadImage("assets/background1.png");
  jumpImg = loadImage("assets/jump.png");
  bendImg = loadImage("assets/bend.png");

  startImg = loadImage("assets/start.png");
  overImg = loadImage("assets/over.png");
  overTextImg = loadImage("assets/over_text.png");

  rewardTextImg = loadImage("assets/꽃 획득.png");
  restartButtonImg = loadImage("assets/다시하기.png");
  flowerStorageButtonImg = loadImage("assets/꽃 보관함.png");

  // 꽃 보관함 이미지
  resumeButtonImg = loadImage("assets/resume.png");
  storageBackgroundImg = loadImage("assets/background3.png");

  frameImg = loadImage("assets/frame.png");
  nextButtonImg = loadImage("assets/next.png");
  vaseImg = loadImage("assets/vase.png");

  // 꽃 이미지
  flowerImages = [
    loadImage("assets/백화.png"),
    loadImage("assets/라벤더.png"),
    loadImage("assets/장미꽃.png"),
    loadImage("assets/튤립.png"),
    loadImage("assets/해바라기.png"),
  ];

  handPose = ml5.handPose({
    maxHands: 1,
    modelType: "lite",
  });
}

// ================================================
// 초기 설정
// ================================================

function setup() {
  pixelDensity(1);

  loadFlowerStorage();

  const canvas = createCanvas(GAME_W, GAME_H);
  canvas.parent("game-screen");

  drawingContext.imageSmoothingEnabled = false;

  // 웹캠
  video = createCapture(VIDEO);

  video.size(640, 480);
  video.parent("webcam-screen");

  video.elt.style.position = "absolute";
  video.elt.style.inset = "0";
  video.elt.style.width = "100%";
  video.elt.style.height = "100%";
  video.elt.style.objectFit = "cover";
  video.elt.style.transform = "scaleX(-1)";

  // 손 관절 캔버스
  webcamOverlay = createElement("canvas");

  webcamOverlay.id("webcam-preview");
  webcamOverlay.attribute("width", "640");
  webcamOverlay.attribute("height", "480");
  webcamOverlay.parent("webcam-screen");

  webcamCtx = webcamOverlay.elt.getContext("2d");

  // HandPose 실행
  try {
    handPose.detectStart(video, gotHands);

    modelReady = true;

    console.log("손 인식 시작 완료");
  } catch (error) {
    console.error("HandPose 실행 오류:", error);
  }
}

// ================================================
// 마우스 클릭
// ================================================

function mousePressed() {
  if (gameState === "START") {
    const insideStartButton =
      mouseX >= START_BUTTON_X - START_BUTTON_W / 2 &&
      mouseX <= START_BUTTON_X + START_BUTTON_W / 2 &&
      mouseY >= START_BUTTON_Y - START_BUTTON_H / 2 &&
      mouseY <= START_BUTTON_Y + START_BUTTON_H / 2;

    if (insideStartButton) {
      startGame();
    }

    return;
  }

  if (gameState === "REWARD") {
    if (isInsideRect(mouseX, mouseY, RESTART_BUTTON_BOUNDS)) {
      gameState = "START";
      return;
    }

    if (isInsideRect(mouseX, mouseY, FLOWER_STORAGE_BUTTON_BOUNDS)) {
      gameState = "FLOWER_STORAGE";

      storagePage = Math.max(0, Math.ceil(flowerCollection.length / FLOWERS_PER_PAGE) - 1);

      return;
    }
  }

  if (gameState === "FLOWER_STORAGE") {
    // 초기화면으로 돌아가기
    if (mouseX < 78 && mouseY < 72) {
      gameState = "START";
      draggingFlowerIndex = -1;

      return;
    }

    // 이전 페이지 버튼
    if (mouseX >= 48 && mouseX <= 112 && mouseY >= 405 && mouseY <= 455) {
      storagePage = Math.max(0, storagePage - 1);

      return;
    }

    // 다음 페이지 버튼
    if (mouseX >= 298 && mouseX <= 362 && mouseY >= 405 && mouseY <= 455) {
      storagePage++;

      return;
    }

    // 꽃 카드 선택 및 드래그 시작
    const startIndex = storagePage * FLOWERS_PER_PAGE;

    const colPositions = [25, 137, 249];
    const rowPositions = [82, 230];

    for (let i = 0; i < FLOWERS_PER_PAGE; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);

      const cardX = colPositions[col];
      const cardY = rowPositions[row];

      const flowerIndex = startIndex + i;

      if (flowerIndex >= flowerCollection.length) {
        continue;
      }

      if (mouseX >= cardX && mouseX <= cardX + 105 && mouseY >= cardY && mouseY <= cardY + 134) {
        draggingFlowerIndex = flowerIndex;

        dragMouseX = mouseX;
        dragMouseY = mouseY;

        return;
      }
    }
  }
}

// ================================================
// 마우스 드래그
// ================================================

function mouseDragged() {
  if (gameState === "FLOWER_STORAGE" && draggingFlowerIndex >= 0) {
    dragMouseX = mouseX;
    dragMouseY = mouseY;
  }
}

// ================================================
// 마우스 놓기
// ================================================

function mouseReleased() {
  if (gameState !== "FLOWER_STORAGE" || draggingFlowerIndex < 0) {
    return;
  }

  // 화병 입구 주변에 놓았는지 확인
  const droppedAtVase = mouseX >= 495 && mouseX <= 615 && mouseY >= 220 && mouseY <= 290;

  if (droppedAtVase) {
    const flower = flowerCollection[draggingFlowerIndex];

    if (flower) {
      // 동일한 꽃을 여러 번 꽂을 수 있음
      // 꽃 보관함의 원본 꽃은 유지됨
      vaseFlowers.push({
        flowerIndex: flower.flowerIndex,

        // 기존 저장 데이터와의 호환성
        x: 555,
        y: 235,
      });

      saveFlowerStorage();
    }
  }

  draggingFlowerIndex = -1;
}

// ================================================
// 버튼 클릭 영역 확인
// ================================================

function isInsideRect(x, y, bounds) {
  return x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h;
}

// ================================================
// 게임 시작 및 초기화
// ================================================

function startGame() {
  initializeGameAudio();
  celebrationParticles = [];

  gameState = "PLAYING";

  duckX = 125;

  walkTime = 0;
  backgroundOffset = 0;

  obstacles = [];
  obstacleDistance = 0;

  nextObstacleType = "JUMP";

  passedObstacles = 0;
  spawnedObstacles = 0;

  firstObstacleCreated = false;

  gameStartTime = millis();

  isJumping = false;
  jumpStartTime = 0;
  jumpStartX = duckX;

  collisionBlocked = false;
  collisionType = "";

  currentGesture = "IDLE";
  candidateGesture = "IDLE";
  candidateFrames = 0;
  previousGesture = "IDLE";

  overAlpha = 0;
  overTextAlpha = 0;

  selectedFlowerImg = null;

  console.log("게임 시작!");
}

// ================================================
// 메인 화면
// ================================================

function draw() {
  background("#43b8dd");

  // 첫 장애물 생성
  if (gameState === "PLAYING") {
    updateFirstObstacle();
  }

  // 손 인식
  if (modelReady && hands.length > 0) {
    const detectedGesture = classifyGesture(hands[0]);

    stabilizeGesture(detectedGesture);
  } else if (modelReady) {
    candidateGesture = "IDLE";
    candidateFrames = 0;

    if (currentGesture !== "IDLE") {
      changeGesture("IDLE");
    }
  }

  // 시작 화면
  if (gameState === "START") {
    drawStartScreen();
    drawWebcamPreview();

    return;
  }

  // 꽃 획득 화면
  if (gameState === "REWARD") {
    drawRewardScreen();
    renderCelebrationParticles();
    drawWebcamPreview();

    return;
  }

  // 꽃 보관함 화면
  if (gameState === "FLOWER_STORAGE") {
    drawFlowerStorageScreen();
    drawWebcamPreview();

    return;
  }

  // 마지막 장애물 통과 후에는 자동 걷기
  const autoWalk = gameState === "FINISH_PENDING";

  const moving = autoWalk || currentGesture === "WALK" || currentGesture === "DUCK" || isJumping;

  let movementSpeed = BACKGROUND_SPEED;

  if (currentGesture === "DUCK" && !isJumping && !autoWalk) {
    movementSpeed = BEND_SPEED;
  }

  // 점프 업데이트
  updateJump();

  // 일반 게임 중에만 충돌 확인
  if (!autoWalk) {
    updateBendManeuver();

    collisionBlocked = checkCollision();
  } else {
    collisionBlocked = false;
    collisionType = "";
  }

  // 월드 이동
  if (!collisionBlocked) {
    updateDuckAnimation(moving);

    updateBackground(moving, movementSpeed);

    updateObstacles(moving, movementSpeed);
  }

  // 카메라 이동
  updateCameraFollow();

  // 게임 화면 그리기
  drawGameBackground();

  drawObstacles();

  drawDuck();

  renderCelebrationParticles();

  drawProgress();

  if (collisionBlocked) {
    drawCollisionMessage();
  }

  if (hands.length === 0 && modelReady && !autoWalk) {
    drawGameMessage("오른손을 카메라에 보여주세요");
  }

  drawWebcamPreview();
}

// ================================================
// 시작 화면
// ================================================

function drawStartScreen() {
  if (startImg && startImg.width > 0) {
    image(startImg, 0, 0, GAME_W, GAME_H);
  } else {
    background("#43b8dd");

    fill(255);

    textAlign(CENTER, CENTER);

    textSize(38);

    text("FLAPPY JOURNEY", GAME_W / 2, 150);

    textSize(20);

    text("START", GAME_W / 2, START_BUTTON_Y);
  }
}

// ================================================
// 게임 오버 배경
// ================================================

function drawGameOverScreen() {
  overAlpha = Math.min(overAlpha + 5, 255);

  if (overImg && overImg.width > 0) {
    push();

    tint(255, overAlpha);

    image(overImg, 0, 0, GAME_W, GAME_H);

    pop();
  } else {
    push();

    fill(30, 45, 55, overAlpha);

    rect(0, 0, GAME_W, GAME_H);

    pop();
  }
}

// ================================================
// 게임 오버 글씨
// ================================================

function drawGameOverText() {
  if (overAlpha >= 255) {
    overTextAlpha = Math.min(overTextAlpha + 5, 255);
  }

  if (!overTextImg || overTextImg.width === 0) return;

  const displayWidth = GAME_W * (1070 / 1755);
  const displayHeight = GAME_H * (195 / 1080);

  push();

  imageMode(CENTER);

  tint(255, overTextAlpha);

  image(overTextImg, GAME_W / 1.9, GAME_H / 2.5, displayWidth, displayHeight);

  pop();
}

// ================================================
// 꽃 획득 화면
// ================================================

function drawRewardScreen() {
  drawGameBackground();

  // 꽃은 텍스트보다 뒤쪽 레이어에 배치
  if (selectedFlowerImg && selectedFlowerImg.width > 0) {
    drawImageFit(selectedFlowerImg, GAME_W / 2, 218, 150, 205);
  }

  // 꽃 획득 문구
  if (rewardTextImg && rewardTextImg.width > 0) {
    drawImageFit(rewardTextImg, GAME_W / 2, 300, 430, 78);
  } else {
    push();

    textAlign(CENTER, CENTER);

    textSize(30);

    textStyle(BOLD);

    stroke(0);
    strokeWeight(4);

    fill(255);

    text("꽃을 획득하셨습니다!", GAME_W / 2, 300);

    pop();
  }

  // 상단 버튼
  if (restartButtonImg && restartButtonImg.width > 0) {
    drawImageFit(restartButtonImg, 90, 42, 132, 40);
  }

  if (flowerStorageButtonImg && flowerStorageButtonImg.width > 0) {
    drawImageFit(flowerStorageButtonImg, 630, 42, 132, 40);
  }
}

// ================================================
// 이미지 원본 비율 유지
// ================================================

function drawImageFit(img, centerX, centerY, maxW, maxH) {
  if (!img || img.width <= 0 || img.height <= 0) return;

  const scale = Math.min(maxW / img.width, maxH / img.height);

  const drawW = img.width * scale;
  const drawH = img.height * scale;

  push();

  imageMode(CENTER);

  image(img, centerX, centerY, drawW, drawH);

  pop();
}

// ================================================
// 보상 꽃 랜덤 선택 및 보관
// ================================================

function selectRandomFlower() {
  const availableFlowers = flowerImages.filter((flower) => flower && flower.width > 0);

  if (availableFlowers.length === 0) {
    selectedFlowerImg = null;

    console.warn("꽃 이미지를 불러오지 못했습니다. assets 폴더의 파일명을 확인해주세요.");

    return;
  }

  selectedFlowerImg = random(availableFlowers);

  const flowerIndex = flowerImages.indexOf(selectedFlowerImg);

  if (flowerIndex >= 0) {
    flowerCollection.push({
      day: flowerCollection.length + 1,

      flowerIndex: flowerIndex,
    });

    saveFlowerStorage();
  }
}

// ================================================
// 꽃 보관함 저장 / 불러오기
// ================================================

function loadFlowerStorage() {
  try {
    const savedFlowers = getItem(STORAGE_KEY);
    const savedVase = getItem(VASE_KEY);

    flowerCollection = Array.isArray(savedFlowers) ? savedFlowers : [];

    vaseFlowers = Array.isArray(savedVase) ? savedVase : [];
  } catch (error) {
    flowerCollection = [];
    vaseFlowers = [];

    console.warn("꽃 보관함 데이터를 불러오지 못했습니다.", error);
  }
}

// ================================================
// 꽃 보관함 저장
// ================================================

function saveFlowerStorage() {
  storeItem(STORAGE_KEY, flowerCollection);

  storeItem(VASE_KEY, vaseFlowers);
}

// ================================================
// 꽃 보관함 화면
// ================================================

function drawFlowerStorageScreen() {
  // 배경
  if (storageBackgroundImg && storageBackgroundImg.width > 0) {
    image(storageBackgroundImg, 0, 0, GAME_W, GAME_H);
  }

  // 프레임 6개와 꽃
  drawStorageFlowerCards();

  // 화병에 꽂힌 꽃
  drawVaseBouquet();

  // 화병 이미지
  drawPixelVase();

  // 페이지 버튼
  drawStoragePagination();

  // 초기화면으로 돌아가기
  if (resumeButtonImg && resumeButtonImg.width > 0) {
    drawImageFit(resumeButtonImg, 42, 40, 48, 48);
  }

  // 드래그 중인 꽃 표시
  if (draggingFlowerIndex >= 0) {
    const flower = flowerCollection[draggingFlowerIndex];

    const img = flower ? flowerImages[flower.flowerIndex] : null;

    if (img && img.width > 0) {
      drawImageFit(img, dragMouseX, dragMouseY, 58, 78);
    }
  }
}

// ================================================
// 날짜 한글 표기
// ================================================

function getKoreanDay(day) {
  const numbers = [
    "첫째날",
    "둘째날",
    "셋째날",
    "넷째날",
    "다섯째날",
    "여섯째날",
    "일곱째날",
    "여덟째날",
    "아홉째날",
    "열째날",
    "열한째날",
    "열두째날",
    "열셋째날",
    "열넷째날",
    "열다섯째날",
  ];

  return numbers[day - 1] || day + "일째날";
}

// ================================================
// 꽃 보관함 프레임 및 꽃
// ================================================

function drawStorageFlowerCards() {
  const startIndex = storagePage * FLOWERS_PER_PAGE;

  const colPositions = [25, 137, 249];
  const rowPositions = [82, 230];

  // 6개 프레임 항상 표시
  for (let i = 0; i < FLOWERS_PER_PAGE; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);

    const x = colPositions[col];
    const y = rowPositions[row];

    // 프레임 이미지
    if (frameImg && frameImg.width > 0) {
      image(frameImg, x, y, 105, 134);
    }

    const flowerIndex = startIndex + i;

    // 꽃이 있는 칸만 꽃과 날짜 표시
    if (flowerIndex < flowerCollection.length) {
      const item = flowerCollection[flowerIndex];

      const img = flowerImages[item.flowerIndex];

      // 꽃 이미지
      if (img && img.width > 0) {
        drawImageFit(img, x + 52, y + 57, 65, 82);
      }

      // 날짜 표시
      push();

      fill("#fff0d0");

      noStroke();

      textAlign(CENTER, CENTER);

      textStyle(BOLD);

      textSize(11);

      text(getKoreanDay(item.day), x + 52, y + 119);

      pop();
    }
  }
}

// ================================================
// 페이지 이동 버튼
// ================================================

function drawStoragePagination() {
  push();

  imageMode(CENTER);

  // 이전 페이지 버튼
  if (storagePage > 0 && nextButtonImg && nextButtonImg.width > 0) {
    push();

    translate(80, 430);

    scale(-1, 1);

    image(nextButtonImg, 0, 0, 64, 45);

    pop();
  }

  // 다음 페이지 버튼
  if (nextButtonImg && nextButtonImg.width > 0) {
    image(nextButtonImg, 330, 430, 64, 45);
  }

  // 페이지 번호
  fill("#4d3320");

  noStroke();

  textAlign(CENTER, CENTER);

  textStyle(BOLD);

  textSize(13);

  text(storagePage + 1, 205, 430);

  pop();
}

// ================================================
// 화병 이미지
// ================================================

function drawPixelVase() {
  if (!vaseImg || vaseImg.width <= 0) return;

  // 원래 기준 크기보다 약 70%로 축소
  drawImageFit(vaseImg, 555, 325, 112, 175);
}

// ================================================
// 화병에 꽂힌 꽃
// ================================================

function drawVaseBouquet() {
  // 화병 입구 중앙
  const vaseMouthX = 555;
  const vaseMouthY = 244;

  // 줄기는 입구에 모이고 꽃머리는 좌우로 퍼지는 배치
  const bouquetOffsets = [
    { baseX: -5, h: 154, w: 62, angle: -0.22 },
    { baseX: 4, h: 164, w: 62, angle: 0.18 },
    { baseX: -2, h: 174, w: 64, angle: -0.1 },
    { baseX: 7, h: 160, w: 62, angle: 0.28 },
    { baseX: -8, h: 158, w: 60, angle: -0.3 },
    { baseX: 2, h: 180, w: 64, angle: 0.04 },
    { baseX: -4, h: 148, w: 58, angle: -0.16 },
    { baseX: 6, h: 168, w: 62, angle: 0.13 },
    { baseX: 0, h: 172, w: 64, angle: -0.02 },
  ];

  for (let i = 0; i < vaseFlowers.length; i++) {
    const item = vaseFlowers[i];
    const img = flowerImages[item.flowerIndex];

    if (!img || img.width <= 0 || img.height <= 0) continue;

    const offset = bouquetOffsets[i % bouquetOffsets.length];

    const scale = Math.min(offset.w / img.width, offset.h / img.height);

    const drawW = img.width * scale;
    const drawH = img.height * scale;

    push();

    translate(vaseMouthX + offset.baseX, vaseMouthY);

    rotate(offset.angle);

    imageMode(CENTER);

    // 이미지의 아래쪽 중앙이 화병 입구에 닿도록 배치
    image(img, 0, -drawH / 2, drawW, drawH);

    pop();
  }

  if (vaseFlowers.length === 0) {
    push();

    fill("#866747");
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(12);

    text("꽃을 끌어 화병에 놓아보세요", 555, 205);

    pop();
  }
}

// ================================================
// 첫 장애물 생성
// ================================================

function updateFirstObstacle() {
  if (firstObstacleCreated) return;

  if (millis() - gameStartTime >= FIRST_OBSTACLE_DELAY) {
    spawnObstacle();

    firstObstacleCreated = true;

    obstacleDistance = 0;
  }
}

// ================================================
// 배경 업데이트
// ================================================

function updateBackground(moving, speed) {
  if (!moving) return;

  backgroundOffset += (speed * deltaTime) / 1000;

  if (bg1 && bg1.width > 0) {
    const tileWidth = GAME_H * (bg1.width / bg1.height);

    backgroundOffset %= tileWidth;
  }
}

// ================================================
// 배경 그리기
// ================================================

function drawGameBackground() {
  if (!bg1 || bg1.width === 0) {
    background("#43b8dd");

    return;
  }

  const tileWidth = GAME_H * (bg1.width / bg1.height);

  const startX = -backgroundOffset;

  const tileCount = Math.ceil(GAME_W / tileWidth) + 2;

  for (let i = 0; i < tileCount; i++) {
    image(bg1, startX + tileWidth * i, 0, tileWidth, GAME_H);
  }
}

// ================================================
// 오리 애니메이션 업데이트
// ================================================

function updateDuckAnimation(moving) {
  if (!moving || isJumping) return;

  if (gameState === "FINISH_PENDING" || currentGesture === "WALK") {
    walkTime += deltaTime / 1000;
  }
}

// ================================================
// 오리 그리기
// ================================================

function drawDuck() {
  if (!duckImg || duckImg.width === 0) return;

  let jumpOffset = 0;

  if (isJumping) {
    const progress = constrain((millis() - jumpStartTime) / JUMP_DURATION, 0, 1);

    jumpOffset = Math.sin(progress * Math.PI) * JUMP_HEIGHT;
  }

  const x = duckX;

  const y = GROUND_Y - DUCK_H - jumpOffset;

  push();

  if (gameState === "GAME_OVER") {
    drawWalkingDuck(x, GROUND_Y - DUCK_H);
  } else if (gameState === "FINISH_PENDING") {
    drawWalkingDuck(x, y);
  } else if (currentGesture === "DUCK" && !isJumping) {
    drawCrouchingDuck(x, y);
  } else if (currentGesture === "WALK" && !isJumping) {
    drawWalkingDuck(x, y);
  } else {
    image(duckImg, x, y, DUCK_W, DUCK_H);
  }

  pop();
}

// ================================================
// 걷기 애니메이션
// ================================================

function drawWalkingDuck(x, y) {
  const bodyHeight = (DUCK_H * 540) / 700;

  const bob = Math.abs(Math.sin(walkTime * 12)) * 2;

  const adjustedY = y + WALKING_DUCK_OFFSET_Y;

  image(duckImg, x, adjustedY - bob, DUCK_W, bodyHeight, 0, 0, 700, 540);

  const swing = Math.sin(walkTime * 12);

  const legY = adjustedY + bodyHeight - 2;

  const legSize = 3;

  drawPixelLeg(x + 38 + swing * 5, legY, legSize);

  drawPixelLeg(x + 70 - swing * 5, legY, legSize);
}

// ================================================
// 픽셀 다리
// ================================================

function drawPixelLeg(x, y, s) {
  noStroke();

  fill("#302f2b");

  rect(x - s, y, s * 5, s * 5);

  rect(x - s * 2, y + s * 3, s * 2, s * 3);

  fill("#f58b25");

  rect(x, y + s, s * 3, s * 3);

  rect(x - s, y + s * 3, s * 2, s * 2);
}

// ================================================
// 숙이기 애니메이션
// ================================================

function drawCrouchingDuck(x, y) {
  const bodyHeight = (DUCK_H * 540) / 700;

  const crouchHeight = bodyHeight * 0.78;

  image(duckImg, x, GROUND_Y - crouchHeight, DUCK_W, crouchHeight, 0, 0, 700, 540);
}

// ================================================
// 점프 시작
// ================================================

function startJump() {
  if (isJumping || gameState !== "PLAYING") return;

  isJumping = true;

  jumpStartTime = millis();

  jumpStartX = duckX;

  let nearestObstacle = null;

  let nearestDistance = Infinity;

  for (const obstacle of obstacles) {
    if (obstacle.type !== "JUMP") continue;

    if (obstacle.passed) continue;

    if (obstacle.maneuverStarted) continue;

    const distance = obstacle.x - (duckX + DUCK_W);

    if (distance >= -OBSTACLE_W && distance < nearestDistance) {
      nearestDistance = distance;

      nearestObstacle = obstacle;
    }
  }

  if (nearestObstacle) {
    nearestObstacle.maneuverStarted = true;
  }
}

// ================================================
// 점프 업데이트
// ================================================

function updateJump() {
  if (!isJumping) return;

  const elapsed = millis() - jumpStartTime;

  const progress = constrain(elapsed / JUMP_DURATION, 0, 1);

  const forwardProgress = progress * progress * (3 - 2 * progress);

  duckX = jumpStartX + forwardProgress * JUMP_FORWARD_DISTANCE;

  if (progress >= 1) {
    isJumping = false;

    console.log("점프 착지 완료");
  }
}

// ================================================
// 숙이기 동작 처리
// ================================================

function updateBendManeuver() {
  if (currentGesture !== "DUCK" || isJumping) return;

  const duck = getDuckBounds();

  for (const obstacle of obstacles) {
    if (obstacle.type !== "BEND") continue;

    if (obstacle.passed) continue;

    if (obstacle.maneuverStarted) continue;

    const wall = getObstacleBounds(obstacle);

    const horizontalOverlap = duck.left < wall.right && duck.right > wall.left;

    if (horizontalOverlap) {
      obstacle.maneuverStarted = true;
    }
  }
}

// ================================================
// 카메라 이동
// ================================================

function updateCameraFollow() {
  if (isJumping) return;

  if (duckX <= CAMERA_TARGET_X) return;

  const shift = Math.min((duckX - CAMERA_TARGET_X) * CAMERA_FOLLOW_SPEED, CAMERA_MAX_SHIFT);

  if (shift < 0.05) return;

  duckX -= shift;

  for (const obstacle of obstacles) {
    obstacle.x -= shift;
  }

  if (bg1 && bg1.width > 0) {
    const tileWidth = GAME_H * (bg1.width / bg1.height);

    backgroundOffset = (backgroundOffset + shift) % tileWidth;
  }
}

// ================================================
// 오리 충돌 영역
// ================================================

function getDuckBounds() {
  const isCrouching = currentGesture === "DUCK" && !isJumping;

  const bodyHeight = (DUCK_H * 540) / 700;

  const crouchHeight = bodyHeight * 0.78;

  const top = isCrouching ? GROUND_Y - crouchHeight : GROUND_Y - DUCK_H;

  const jumpProgress = isJumping ? constrain((millis() - jumpStartTime) / JUMP_DURATION, 0, 1) : 0;

  const jumpOffset = isJumping ? Math.sin(jumpProgress * Math.PI) * JUMP_HEIGHT : 0;

  return {
    left: duckX + 15,

    right: duckX + DUCK_W - 12,

    top: top - jumpOffset,

    bottom: GROUND_Y - jumpOffset,
  };
}

// ================================================
// 장애물 충돌 영역
// ================================================

function getObstacleBounds(obstacle) {
  if (obstacle.type === "JUMP") {
    return {
      left: obstacle.x,

      right: obstacle.x + OBSTACLE_W,

      top: GROUND_Y - JUMP_OBSTACLE_H,

      bottom: GROUND_Y,
    };
  }

  return {
    left: obstacle.x,

    right: obstacle.x + OBSTACLE_W,

    top: 0,

    bottom: BEND_OBSTACLE_H,
  };
}

// ================================================
// 충돌 확인
// ================================================

function checkCollision() {
  const duck = getDuckBounds();

  for (const obstacle of obstacles) {
    if (obstacle.passed) continue;

    if (obstacle.maneuverStarted) continue;

    const wall = getObstacleBounds(obstacle);

    const horizontalOverlap = duck.left < wall.right && duck.right > wall.left;

    const verticalOverlap = duck.top < wall.bottom && duck.bottom > wall.top;

    if (!horizontalOverlap || !verticalOverlap) {
      continue;
    }

    // 점프 장애물
    if (obstacle.type === "JUMP" && isJumping) {
      obstacle.maneuverStarted = true;

      continue;
    }

    // 숙이기 장애물
    if (obstacle.type === "BEND" && currentGesture === "DUCK" && !isJumping) {
      obstacle.maneuverStarted = true;

      continue;
    }

    collisionType = obstacle.type;

    return true;
  }

  collisionType = "";

  return false;
}

// ================================================
// 장애물 생성
// ================================================

function spawnObstacle() {
  if (spawnedObstacles >= MAX_OBSTACLES) return;

  nextObstacleType = random(["JUMP", "BEND"]);

  obstacles.push({
    x: GAME_W + 30,

    type: nextObstacleType,

    passed: false,

    maneuverStarted: false,
  });

  spawnedObstacles++;

  console.log("장애물 생성:", spawnedObstacles, "/", MAX_OBSTACLES, nextObstacleType);
}

// ================================================
// 장애물 업데이트
// ================================================

function updateObstacles(moving, speed) {
  if (!moving) return;

  const movement = (speed * deltaTime) / 1000;

  // 모든 장애물 이동 및 통과 판정
  for (const obstacle of obstacles) {
    obstacle.x -= movement;

    const duck = getDuckBounds();

    const obstacleRight = obstacle.x + OBSTACLE_W;

    if (!obstacle.passed && obstacleRight < duck.left) {
      obstacle.passed = true;

      passedObstacles++;

      passedObstacles = Math.min(passedObstacles, MAX_OBSTACLES);

      createCelebrationBurst();
      playObstaclePassSound();

      console.log("장애물 통과:", passedObstacles, "/", MAX_OBSTACLES);
    }
  }

  // 화면 왼쪽으로 완전히 사라진 장애물 제거
  obstacles = obstacles.filter((obstacle) => obstacle.x + OBSTACLE_W > 0);

  // 다음 장애물 생성
  if (spawnedObstacles < MAX_OBSTACLES && firstObstacleCreated) {
    obstacleDistance += movement;

    if (obstacleDistance >= OBSTACLE_INTERVAL) {
      obstacleDistance -= OBSTACLE_INTERVAL;

      spawnObstacle();
    }
  }

  // 마지막 장애물 퇴장 및 꽃 획득 화면 전환
  if (passedObstacles >= MAX_OBSTACLES && spawnedObstacles >= MAX_OBSTACLES) {
    if (obstacles.length === 0) {
      gameState = "REWARD";

      isJumping = false;

      collisionBlocked = false;

      collisionType = "";

      selectRandomFlower();

      console.log("10개 통과 및 마지막 장애물 퇴장 완료! 꽃 획득!");
    } else {
      if (gameState === "PLAYING") {
        gameState = "FINISH_PENDING";

        console.log("마지막 장애물이 사라질 때까지 자동 걷기");
      }
    }
  }
}

// ================================================
// 장애물 통과 축하 효과
// ================================================

function initializeGameAudio() {
  if (gameAudioContext) {
    if (gameAudioContext.state === "suspended") {
      gameAudioContext.resume().catch(() => {});
    }
    return;
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      gameAudioContext = new AudioContextClass();
      if (gameAudioContext.state === "suspended") {
        gameAudioContext.resume().catch(() => {});
      }
    }
  } catch (error) {
    console.warn("효과음을 시작하지 못했습니다:", error);
  }
}

function playObstaclePassSound() {
  if (!gameAudioContext) return;

  try {
    if (gameAudioContext.state === "suspended") {
      gameAudioContext.resume().catch(() => {});
    }

    const now = gameAudioContext.currentTime;

    // 부드러운 종소리 느낌의 상승 멜로디
    const notes = [
      {
        frequency: 784,
        start: 0.0,
        duration: 0.3,
        volume: 0.02,
      },
      {
        frequency: 988,
        start: 0.12,
        duration: 0.34,
        volume: 0.019,
      },
      {
        frequency: 1175,
        start: 0.25,
        duration: 0.48,
        volume: 0.017,
      },
    ];

    notes.forEach((note) => {
      const oscillator = gameAudioContext.createOscillator();
      const gain = gameAudioContext.createGain();

      const start = now + note.start;
      const end = start + note.duration;

      oscillator.type = "sine";

      oscillator.frequency.setValueAtTime(note.frequency, start);

      oscillator.frequency.exponentialRampToValueAtTime(note.frequency * 0.985, end);

      gain.gain.setValueAtTime(0.0001, start);

      gain.gain.linearRampToValueAtTime(note.volume, start + 0.045);

      gain.gain.setTargetAtTime(0.0001, start + note.duration * 0.55, 0.1);

      oscillator.connect(gain);
      gain.connect(gameAudioContext.destination);

      oscillator.start(start);
      oscillator.stop(end + 0.08);
    });
  } catch (error) {
    console.warn("장애물 통과 효과음 재생 실패:", error);
  }
}

function createCelebrationBurst() {
  const colors = ["#fff06a", "#ffffff", "#ff9d72", "#8cf0d2", "#9ed7ff"];
  const originX = duckX + DUCK_W * 0.62;
  const originY = GROUND_Y - DUCK_H * 0.72;

  for (let i = 0; i < 28; i++) {
    const angle = random(-Math.PI, Math.PI);
    const speed = random(55, 175);
    const life = random(0.85, 1.45);

    celebrationParticles.push({
      x: originX + random(-12, 12),
      y: originY + random(-12, 12),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - random(15, 55),
      gravity: random(90, 155),
      size: random([4, 5, 6, 8]),
      color: random(colors),
      life: life,
      maxLife: life,
    });
  }
}

function renderCelebrationParticles() {
  const dt = Math.min(deltaTime / 1000, 0.04);

  push();
  noStroke();

  for (let i = celebrationParticles.length - 1; i >= 0; i--) {
    const particle = celebrationParticles[i];

    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += particle.gravity * dt;

    if (particle.life <= 0) {
      celebrationParticles.splice(i, 1);
      continue;
    }

    const alpha = map(particle.life, 0, particle.maxLife, 0, 255);
    const flicker = Math.floor(particle.life * 18) % 2 === 0 ? 1 : 0.78;
    const size = particle.size * flicker;

    const c = color(particle.color);
    c.setAlpha(alpha);
    fill(c);
    rect(Math.round(particle.x), Math.round(particle.y), Math.round(size), Math.round(size));
  }

  pop();
}

// ================================================
// 장애물 그리기
// ================================================

function drawObstacles() {
  for (const obstacle of obstacles) {
    if (obstacle.type === "JUMP") {
      drawJumpObstacle(obstacle);
    } else {
      drawBendObstacle(obstacle);
    }
  }
}

// ================================================
// 점프 장애물
// ================================================

function drawJumpObstacle(obstacle) {
  if (!jumpImg || jumpImg.width === 0) return;

  image(jumpImg, obstacle.x, GROUND_Y - JUMP_OBSTACLE_H, OBSTACLE_W, JUMP_OBSTACLE_H);
}

// ================================================
// 숙이기 장애물
// ================================================

function drawBendObstacle(obstacle) {
  if (!bendImg || bendImg.width === 0) return;

  image(bendImg, obstacle.x, 0, OBSTACLE_W, BEND_OBSTACLE_H);
}

// ================================================
// 진행 횟수
// ================================================

function drawProgress() {
  push();

  noStroke();

  fill(30, 45, 55, 175);

  rect(15, 15, 110, 35, 8);

  fill(255);

  textAlign(CENTER, CENTER);

  textSize(15);

  text("장애물 " + passedObstacles + " / 10", 70, 32);

  pop();
}

// ================================================
// 충돌 안내
// ================================================

function drawCollisionMessage() {
  push();

  noStroke();

  fill(30, 45, 55, 180);

  rect(0, GAME_H - 36, GAME_W, 36);

  fill(255);

  textAlign(CENTER, CENTER);

  textSize(13);

  if (collisionType === "JUMP") {
    text("주먹을 쥐고 점프하세요", GAME_W / 2, GAME_H - 18);
  } else {
    text("엄지와 검지를 붙여 숙이세요", GAME_W / 2, GAME_H - 18);
  }

  pop();
}

// ================================================
// 손 인식 결과
// ================================================

function gotHands(results) {
  hands = results;
}

// ================================================
// 좌표 계산
// ================================================

function pointDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// ================================================
// 제스처 판별
// ================================================

function classifyGesture(hand) {
  const p = hand.keypoints;

  if (!p || p.length < 21) return "IDLE";

  const wrist = p[0];

  const thumbIP = p[3];
  const thumbTip = p[4];

  const indexMCP = p[5];
  const indexPIP = p[6];
  const indexTip = p[8];

  const middlePIP = p[10];
  const middleTip = p[12];

  const ringPIP = p[14];
  const ringTip = p[16];

  const pinkyMCP = p[17];
  const pinkyPIP = p[18];
  const pinkyTip = p[20];

  const palmWidth = pointDistance(indexMCP, pinkyMCP);

  if (palmWidth < 1) return "IDLE";

  const indexExtended = pointDistance(indexTip, wrist) > pointDistance(indexPIP, wrist) * OPEN_THRESHOLD;

  const middleExtended = pointDistance(middleTip, wrist) > pointDistance(middlePIP, wrist) * OPEN_THRESHOLD;

  const ringExtended = pointDistance(ringTip, wrist) > pointDistance(ringPIP, wrist) * OPEN_THRESHOLD;

  const pinkyExtended = pointDistance(pinkyTip, wrist) > pointDistance(pinkyPIP, wrist) * OPEN_THRESHOLD;

  const indexCurled = pointDistance(indexTip, wrist) < pointDistance(indexPIP, wrist) * FIST_THRESHOLD;

  const middleCurled = pointDistance(middleTip, wrist) < pointDistance(middlePIP, wrist) * FIST_THRESHOLD;

  const ringCurled = pointDistance(ringTip, wrist) < pointDistance(ringPIP, wrist) * FIST_THRESHOLD;

  const pinkyCurled = pointDistance(pinkyTip, wrist) < pointDistance(pinkyPIP, wrist) * FIST_THRESHOLD;

  // 주먹 판별
  if (indexCurled && middleCurled && ringCurled && pinkyCurled) {
    return "JUMP";
  }

  // 핀치 판별
  const pinchDistance = pointDistance(thumbTip, indexTip) / palmWidth;

  const remainingExtendedCount = Number(middleExtended) + Number(ringExtended) + Number(pinkyExtended);

  if (pinchDistance < PINCH_THRESHOLD && remainingExtendedCount >= 2) {
    return "DUCK";
  }

  // 손바닥 펴기
  const thumbExtended = pointDistance(thumbTip, wrist) > pointDistance(thumbIP, wrist) * OPEN_THRESHOLD;

  if (indexExtended && middleExtended && ringExtended && pinkyExtended && thumbExtended) {
    return "WALK";
  }

  return "IDLE";
}

// ================================================
// 제스처 안정화
// ================================================

function stabilizeGesture(nextGesture) {
  if (nextGesture === candidateGesture) {
    candidateFrames++;
  } else {
    candidateGesture = nextGesture;

    candidateFrames = 1;
  }

  if (candidateFrames >= REQUIRED_FRAMES && currentGesture !== candidateGesture) {
    changeGesture(candidateGesture);
  }
}

// ================================================
// 제스처 전환
// ================================================

function changeGesture(nextGesture) {
  previousGesture = currentGesture;

  currentGesture = nextGesture;

  if (currentGesture === "JUMP" && previousGesture !== "JUMP") {
    startJump();
  }
}

// ================================================
// 웹캠 및 손 관절 표시
// ================================================

function drawWebcamPreview() {
  if (!video || !video.elt || !webcamCtx) return;

  if (video.elt.readyState < 2) return;

  const ctx = webcamCtx;

  ctx.clearRect(0, 0, 640, 480);

  if (hands.length === 0) return;

  const points = hands[0].keypoints;

  if (!points || points.length < 21) return;

  // 손가락 연결선
  ctx.strokeStyle = "#ffffff";

  ctx.lineWidth = 3;

  for (const [a, b] of connections) {
    ctx.beginPath();

    ctx.moveTo(640 - points[a].x, points[a].y);

    ctx.lineTo(640 - points[b].x, points[b].y);

    ctx.stroke();
  }

  // 관절 표시
  points.forEach((point, i) => {
    ctx.beginPath();

    ctx.arc(640 - point.x, point.y, i === 4 || i === 8 ? 7 : 4, 0, Math.PI * 2);

    ctx.fillStyle = i === 4 || i === 8 ? "#ff744e" : "#ffffff";

    ctx.fill();
  });
}

// ================================================
// 게임 안내 문구
// ================================================

function drawGameMessage(message) {
  push();

  noStroke();

  fill(30, 45, 55, 180);

  rect(0, height - 36, width, 36);

  fill(255);

  textAlign(CENTER, CENTER);

  textSize(13);

  text(message, width / 2, height - 18);

  pop();
}
