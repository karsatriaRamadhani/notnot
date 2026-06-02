const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const canvas = document.getElementById("fireworks");

let noLocked = false;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function moveNoButton() {
  if (noLocked) return;

  const wrap = document.querySelector(".wrap");
  const card = document.querySelector(".card");

  const wrapRect = wrap.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const yesRect = yesBtn.getBoundingClientRect();

  const noW = noBtn.offsetWidth;
  const noH = noBtn.offsetHeight;

  // safe padding: bikin jarak ekstra supaya NO nggak nyentuh/menutupi YES
  const safePad = 10;

  const intersectsYes = (testLeft, testTop) => {
    const noRect = {
      left: testLeft,
      top: testTop,
      right: testLeft + noW,
      bottom: testTop + noH,
    };

    const yesInflated = {
      left: yesRect.left - safePad,
      top: yesRect.top - safePad,
      right: yesRect.right + safePad,
      bottom: yesRect.bottom + safePad,
    };

    return (
      noRect.left < yesInflated.right &&
      noRect.right > yesInflated.left &&
      noRect.top < yesInflated.bottom &&
      noRect.bottom > yesInflated.top
    );
  };

  // Biar terasa "pindah-pindah" seperti awal, kita coba cari posisi random yang valid.
  const attempts = 40;
  for (let i = 0; i < attempts; i++) {
    // pilih side secara random
    const side = randInt(0, 3);

    let left;
    let top;

    if (side === 0) {
      // left of card
      left = randInt(
        Math.floor(cardRect.left - 280),
        Math.floor(cardRect.left - noW - 8),
      );
      top = randInt(
        Math.floor(cardRect.top - 80),
        Math.floor(cardRect.bottom - noH + 80),
      );
    } else if (side === 1) {
      // right of card
      left = randInt(
        Math.floor(cardRect.right + 8),
        Math.floor(cardRect.right + 280),
      );
      top = randInt(
        Math.floor(cardRect.top - 80),
        Math.floor(cardRect.bottom - noH + 80),
      );
    } else if (side === 2) {
      // above card
      left = randInt(
        Math.floor(cardRect.left - 80),
        Math.floor(cardRect.right - noW + 80),
      );
      top = randInt(
        Math.floor(cardRect.top - 280),
        Math.floor(cardRect.top - noH - 8),
      );
    } else {
      // below card
      left = randInt(
        Math.floor(cardRect.left - 80),
        Math.floor(cardRect.right - noW + 80),
      );
      top = randInt(
        Math.floor(cardRect.bottom + 8),
        Math.floor(cardRect.bottom + 280),
      );
    }

    if (intersectsYes(left, top)) continue;

    noBtn.style.position = "absolute";
    noBtn.style.left = `${left - wrapRect.left}px`;
    noBtn.style.top = `${top - wrapRect.top}px`;
    return;
  }

  // Fallback: pilih posisi yang jauh dari YES (masih cek overlap)
  const fallbackY = yesRect.top - noH / 2;
  const fallbackTryLeft = yesRect.left - noW - 40;
  if (!intersectsYes(fallbackTryLeft, fallbackY)) {
    noBtn.style.position = "absolute";
    noBtn.style.left = `${fallbackTryLeft - wrapRect.left}px`;
    noBtn.style.top = `${fallbackY - wrapRect.top}px`;
    return;
  }

  const fallbackTryRight = yesRect.right + 40;
  noBtn.style.position = "absolute";
  noBtn.style.left = `${fallbackTryRight - wrapRect.left}px`;
  noBtn.style.top = `${fallbackY - wrapRect.top}px`;
}

function lockNoButton() {
  noLocked = true;
  noBtn.disabled = true;
  noBtn.style.opacity = "0.6";
}

// Fireworks (canvas)
const ctx = canvas.getContext("2d");
let w, h;
let particles = [];
let lastTime = 0;
let running = false;

function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
}

window.addEventListener("resize", () => {
  resize();
});

function hexToRgb(hex) {
  const m = hex.replace("#", "");
  const num = parseInt(m, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

const PALETTE = ["#ff4fb5", "#ff7ac8", "#ffb3dd", "#ffffff", "#ffd1ea"];

function spawnFireworkBurst(x, y) {
  const color = PALETTE[randInt(0, PALETTE.length - 1)];
  const { r, g, b } = hexToRgb(color);

  const count = randInt(70, 130);
  const baseSpeed = Math.random() * 2 + 3.5;

  for (let i = 0; i < count; i++) {
    const angle = Math.PI * 2 * (i / count) + Math.random() * 0.15;
    const speed = baseSpeed + Math.random() * 5;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r,
      g,
      b,
      life: randInt(45, 85),
      age: 0,
      size: Math.random() * 2.2 + 1.2,
      drag: 0.985 - Math.random() * 0.01,
      gravity: 0.06 + Math.random() * 0.05,
      twinkle: Math.random() < 0.25,
    });
  }
}

function drawParticle(p) {
  const t = p.age / p.life;
  const alpha = Math.max(0, 1 - t);

  // twinkle effect
  if (p.twinkle && Math.random() < 0.35) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 1.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.globalAlpha = alpha;
  ctx.fillStyle = `rgb(${p.r},${p.g},${p.b})`;
  ctx.fillRect(p.x, p.y, p.size, p.size);
}

function step(ts) {
  if (!running) return;
  if (!lastTime) lastTime = ts;

  const dt = Math.min(32, ts - lastTime);
  lastTime = ts;

  // fade canvas for trails
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 1;

  // occasional bursts while running
  if (particles.length < 350) {
    // random burst locations
    const x = randInt(Math.floor(w * 0.15), Math.floor(w * 0.85));
    const y = randInt(Math.floor(h * 0.15), Math.floor(h * 0.55));
    spawnFireworkBurst(x, y);
  }

  particles.forEach((p) => {
    // physics
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.vy += p.gravity * (dt / 16);
    p.x += p.vx * (dt / 16);
    p.y += p.vy * (dt / 16);
    p.age += 1;

    drawParticle(p);
  });

  particles = particles.filter(
    (p) => p.age < p.life && p.x >= -50 && p.x <= w + 50 && p.y <= h + 50,
  );

  if (particles.length === 0) {
    running = false;
    lastTime = 0;
    // keep final frame clean
    ctx.clearRect(0, 0, w, h);
    return;
  }

  requestAnimationFrame(step);
}

function startFireworks() {
  resize();
  // Start with a clean canvas
  ctx.clearRect(0, 0, w, h);
  running = true;
  particles = [];

  // Center burst
  const cx = w / 2;
  const cy = h * 0.35;
  for (let i = 0; i < 3; i++)
    spawnFireworkBurst(cx + randInt(-80, 80), cy + randInt(-60, 60));

  // Love text (simple overlay)
  const loveText = document.createElement("div");
  loveText.id = "loveTextOverlay";
  loveText.innerHTML =
    "💖".repeat(18) +
    '<br/><span style="font-size:34px; font-weight:900; color:#ff4fb5; text-shadow:0 8px 24px rgba(255,79,181,.25)">LOVE YOU!</span>';
  loveText.style.position = "fixed";
  loveText.style.left = "50%";
  loveText.style.top = "20%";
  loveText.style.transform = "translateX(-50%)";
  loveText.style.textAlign = "center";
  loveText.style.zIndex = "2";
  loveText.style.pointerEvents = "none";
  loveText.style.padding = "10px 16px";
  document.body.appendChild(loveText);

  // Remove overlay after a bit
  setTimeout(() => {
    loveText.remove();
  }, 5200);

  requestAnimationFrame(step);
}

// Initial button layout: keep NO in normal flow.
// When moved, we'll use absolute positioning.
noBtn.style.position = "static";

noBtn.addEventListener("mouseenter", () => {
  // Move a few times for effect, then lock
  if (!noLocked) {
    moveNoButton();
  }
});

noBtn.addEventListener("click", (e) => {
  e.preventDefault();
  if (noLocked) return;

  // Move it away and disable so it can't be pressed again
  moveNoButton();
  lockNoButton();
});

yesBtn.addEventListener("click", () => {
  // Lock both buttons after YES
  yesBtn.disabled = true;
  noBtn.disabled = true;

  startFireworks();

  // Show photo modal after fireworks starts
  showPhotoModal();
});

// ===== FOTO BERSAMA BUNGA (DENGAN KAMERA) =====
const photoModal = document.getElementById("photoModal");
const startCameraBtn = document.getElementById("startCameraBtn");
const capturePhotoBtn = document.getElementById("capturePhotoBtn");
const savePhotoBtn = document.getElementById("savePhotoBtn");
const cameraVideo = document.getElementById("cameraVideo");
const cameraHint = document.getElementById("cameraHint");
const makePhotoBtn = document.getElementById("makePhotoBtn");
const photoCanvas = document.getElementById("photoCanvas");
const photoStatus = document.getElementById("photoStatus");

let lastPhotoDataUrl = null;
let mediaStream = null;

function showPhotoModal() {
  if (!photoModal) return;
  photoModal.classList.add("is-open");
  setStatus("Nyalakan kamera dulu, lalu klik 'Ambil Foto'.");
}

function setStatus(msg, isError = false) {
  if (!photoStatus) return;
  photoStatus.textContent = msg;
  photoStatus.style.color = isError ? "#b00020" : "inherit";
}

function drawFlowerScene(ctx, w, h) {
  // background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#fff7fb");
  bg.addColorStop(1, "#ffe0f0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // subtle sparkles
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h * 0.55;
    const r = Math.random() * 2 + 0.5;
    ctx.globalAlpha = 0.18 + Math.random() * 0.35;
    ctx.fillStyle = Math.random() < 0.5 ? "#ffffff" : "#ff4fb5";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // ground
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  // grass strokes
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * w;
    const y = h * (0.68 + Math.random() * 0.22);
    const len = 10 + Math.random() * 22;
    ctx.strokeStyle = `rgba(80, 200, 120, ${0.25 + Math.random() * 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 10, y - len);
    ctx.stroke();
  }

  // flower helper
  const drawFlower = (x, y, size, hue) => {
    // stem
    ctx.strokeStyle = "rgba(60,160,90,0.7)";
    ctx.lineWidth = Math.max(2, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.9);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, y + size * 0.1);
    ctx.stroke();

    const petal = (a, b, c) => {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.55, a, b, c);
      ctx.fill();
    };

    // petals
    const colors = ["#ff4fb5", "#ff7ac8", "#ffb3dd", "#ffd1ea"];
    const color = colors[randInt(0, colors.length - 1)];
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.42, size * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // center
    ctx.fillStyle = "#ffd66b";
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.12 + Math.random() * size * 0.05, 0, Math.PI * 2);
    ctx.fill();
  };

  // draw many flowers
  for (let i = 0; i < 14; i++) {
    const x = w * (0.06 + (i / 13) * 0.88) + (Math.random() - 0.5) * 25;
    const size = 18 + Math.random() * 18;
    const y = h * (0.55 + Math.random() * 0.15);
    drawFlower(x, y, size, 330);
  }

  // big text plaque
  const plaqueW = w * 0.82;
  const plaqueH = h * 0.12;
  const px = (w - plaqueW) / 2;
  const py = h * 0.07;

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.strokeStyle = "rgba(255,79,181,0.35)";
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, plaqueW, plaqueH, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff4fb5";
  ctx.font =
    "900 34px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Foto bersama bunga untuk dokumentasi", w / 2, py + plaqueH / 2);
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFlowerSceneWithPhoto(ctx, w, h, photoImg) {
  // base scene
  drawFlowerScene(ctx, w, h);

  if (!photoImg) return;

  // photo card
  const cardW = w * 0.56;
  const cardH = h * 0.42;
  const cx = w / 2;
  const cy = h * 0.46;
  const x = cx - cardW / 2;
  const y = cy - cardH / 2;

  ctx.save();
  roundRect(ctx, x, y, cardW, cardH, 26);
  ctx.clip();

  const imgAspect = photoImg.width / photoImg.height;
  const targetAspect = cardW / cardH;

  let sx, sy, sw, sh;
  if (imgAspect > targetAspect) {
    sh = photoImg.height;
    sw = sh * targetAspect;
    sx = (photoImg.width - sw) / 2;
    sy = 0;
  } else {
    sw = photoImg.width;
    sh = sw / targetAspect;
    sx = 0;
    sy = (photoImg.height - sh) / 2;
  }

  ctx.globalAlpha = 1;
  ctx.drawImage(photoImg, sx, sy, sw, sh, x, y, cardW, cardH);

  // overlay
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "rgba(255,79,181,0.35)";
  ctx.fillRect(x, y, cardW, cardH);

  ctx.restore();

  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,79,181,0.35)";
  ctx.beginPath();
  roundRect(ctx, x, y, cardW, cardH, 26);
  ctx.stroke();
}

async function startCamera() {
  if (!cameraVideo) return;

  try {
    setStatus("Meminta izin kamera...");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });
    mediaStream = stream;
    cameraVideo.srcObject = stream;
    cameraVideo.style.display = "block";

    if (cameraHint) cameraHint.style.display = "none";
    if (capturePhotoBtn) capturePhotoBtn.disabled = false;
    setStatus("Kamera aktif. Siap ambil foto!");
  } catch (err) {
    console.error(err);
    if (cameraHint) {
      cameraHint.style.display = "flex";
      cameraHint.textContent = "Kamera gagal diakses (izin/HTTPS).";
    }
    setStatus("Kamera tidak bisa diakses.", true);
  }
}

function captureFromCamera() {
  if (!cameraVideo) return;
  if (!cameraVideo.videoWidth || !cameraVideo.videoHeight) {
    setStatus("Kamera belum siap.", true);
    return;
  }

  const tmp = document.createElement("canvas");
  const tw = cameraVideo.videoWidth;
  const th = cameraVideo.videoHeight;
  tmp.width = tw;
  tmp.height = th;

  const tctx = tmp.getContext("2d");
  tctx.drawImage(cameraVideo, 0, 0, tw, th);

  const img = new Image();
  img.src = tmp.toDataURL("image/png");
  img.onload = () => {
    const ctx = photoCanvas.getContext("2d");
    const w = photoCanvas.width;
    const h = photoCanvas.height;

    ctx.clearRect(0, 0, w, h);
    drawFlowerSceneWithPhoto(ctx, w, h, img);

    lastPhotoDataUrl = photoCanvas.toDataURL("image/png");
    if (savePhotoBtn) savePhotoBtn.disabled = false;
    setStatus("Foto siap! Klik 'Simpan ke folder gambar'.");
  };
}

async function savePhoto() {
  if (!lastPhotoDataUrl) {
    setStatus("Buat dulu fotonya ya...", true);
    return;
  }
  if (!savePhotoBtn) return;

  savePhotoBtn.disabled = true;
  setStatus("Mengunduh foto...");

  try {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const filename = `foto-bunga-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}.png`;

    // GitHub Pages mode: langsung download ke device user (tanpa backend)
    const a = document.createElement("a");
    a.href = lastPhotoDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();

    setStatus("Sukses! Foto ter-download ke perangkat kamu.");
  } catch (e) {
    setStatus(`Jaringan error: ${e?.message || e}`, true);
    savePhotoBtn.disabled = false;
  }
}

if (startCameraBtn) {
  startCameraBtn.addEventListener("click", () => {
    startCamera();
  });
}

if (capturePhotoBtn) {
  capturePhotoBtn.addEventListener("click", () => {
    captureFromCamera();
  });
}

if (savePhotoBtn) {
  savePhotoBtn.addEventListener("click", () => {
    savePhoto();
  });
}
