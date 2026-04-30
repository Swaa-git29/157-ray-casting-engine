let audioCtx;
function getAudioCtx() { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); return audioCtx; }
function playFootstep() {
  if(!audioOn) return;
  const c = getAudioCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  // Low thud
  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(20, c.currentTime + 0.1);
  gain.gain.setValueAtTime(0.3, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, c.currentTime + 0.1);
  osc.connect(gain); gain.connect(c.destination);
  osc.start(); osc.stop(c.currentTime + 0.1);
}

window.addEventListener('load', () => setTimeout(() => document.getElementById('loader').classList.add('hidden'), 800));

// Cursor
const cur = document.getElementById('cursor'), trail = document.getElementById('cursor-trail');
if(window.matchMedia("(pointer: fine)").matches) {
  document.addEventListener('mousemove', e => { 
    cur.style.left=e.clientX+'px'; cur.style.top=e.clientY+'px'; 
    trail.style.left=e.clientX+'px'; trail.style.top=e.clientY+'px'; 
  });
}

// Audio
let audioOn = false;
const bgAudio = document.getElementById('bg-audio'), audioToggle = document.getElementById('audio-toggle');
audioToggle.addEventListener('click', () => {
  audioOn = !audioOn;
  if (audioOn) { 
    bgAudio.volume=0.2; bgAudio.play().catch(()=>{}); 
    audioToggle.classList.remove('muted'); audioToggle.textContent='🎵'; 
  } else { 
    bgAudio.pause(); 
    audioToggle.classList.add('muted'); audioToggle.textContent='🔇'; 
  }
});

// Map Data
const maps = [
  // 0: Maze
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,0,1],
    [1,0,1,0,0,0,0,0,1,0,0,0,1,0,0,1],
    [1,0,1,1,1,1,1,0,1,1,1,1,1,0,1,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,1,0,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ],
  // 1: Arena
  [
    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
    [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
    [2,0,3,0,0,0,3,0,0,3,0,0,0,3,0,2],
    [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
    [2,0,0,0,1,1,1,1,1,1,0,0,0,0,0,2],
    [2,0,0,0,1,0,0,0,0,1,0,0,0,0,0,2],
    [2,0,0,0,1,1,0,1,1,1,0,0,0,0,0,2],
    [2,0,3,0,0,0,0,0,0,0,0,0,0,3,0,2],
    [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
  ],
  // 2: Corridors
  [
    [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
    [3,0,3,0,0,0,3,0,0,0,3,0,0,0,3],
    [3,0,3,0,1,0,3,0,1,0,3,0,1,0,3],
    [3,0,0,0,1,0,0,0,1,0,0,0,1,0,3],
    [3,3,3,3,3,0,3,3,3,0,3,3,3,3,3],
    [3,0,0,0,0,0,0,0,0,0,0,0,0,0,3],
    [3,0,3,3,3,3,3,3,3,3,3,3,3,0,3],
    [3,0,0,0,0,0,0,0,0,0,0,0,0,0,3],
    [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]
  ]
];

let currentMapIndex = 0;
let map = maps[currentMapIndex];
const texColors = {
  1: { light: '#c0392b', dark: '#922b21' }, // Red brick
  2: { light: '#2980b9', dark: '#1f618d' }, // Blue wall
  3: { light: '#27ae60', dark: '#1e8449' }  // Green wall
};

// Procedural Textures (64x64)
const textures = {};
for(let t=1; t<=3; t++) {
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 64; tCanvas.height = 64;
  const tCtx = tCanvas.getContext('2d');
  
  // Base color
  tCtx.fillStyle = texColors[t].light;
  tCtx.fillRect(0,0,64,64);
  
  // Brick pattern
  tCtx.fillStyle = texColors[t].dark;
  for(let y=0; y<64; y+=16) {
    tCtx.fillRect(0, y, 64, 2); // horizontal mortar
    let offset = (y/16)%2 === 0 ? 0 : 16;
    for(let x=offset; x<64; x+=32) {
      tCtx.fillRect(x, y, 2, 16); // vertical mortar
    }
  }
  
  // Noise
  for(let i=0; i<400; i++) {
    tCtx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.1)';
    tCtx.fillRect(Math.random()*64, Math.random()*64, 2, 2);
  }
  
  textures[t] = tCanvas;
}

// Engine State
const canvas3D = document.getElementById('view-3d');
const ctx3D = canvas3D.getContext('2d', { alpha: false });
const canvasMini = document.getElementById('minimap');
const ctxMini = canvasMini.getContext('2d');

let W, H;
let stripWidth = 4; // Resolution setting
let fov = 60 * Math.PI / 180;
let numRays;

let useTextures = true;
let useShading = true;

const player = {
  x: 1.5,
  y: 1.5,
  dir: 0, // Angle
  moveSpeed: 4.0,
  rotSpeed: 2.5
};

// UI Elements
const pFov = document.getElementById('param-fov');
const vFov = document.getElementById('val-fov');
const pRes = document.getElementById('param-res');
const pMap = document.getElementById('param-map');
const btnTex = document.getElementById('btn-textures');
const btnShade = document.getElementById('btn-shading');
const fpsCounter = document.getElementById('fps-counter');

function resize() {
  const rect = canvas3D.parentElement.getBoundingClientRect();
  W = canvas3D.width = Math.floor(rect.width / stripWidth) * stripWidth; // ensure divisible
  H = canvas3D.height = Math.floor(rect.height / 2) * 2; // ensure even
  numRays = Math.floor(W / stripWidth);
  
  // Setup MiniMap
  canvasMini.width = map[0].length * 10;
  canvasMini.height = map.length * 10;
}
window.addEventListener('resize', resize);

pRes.addEventListener('change', e => {
  stripWidth = parseInt(e.target.value);
  resize();
});
pFov.addEventListener('input', e => {
  fov = parseInt(e.target.value) * Math.PI / 180;
  vFov.textContent = e.target.value;
});
pMap.addEventListener('change', e => {
  currentMapIndex = parseInt(e.target.value);
  map = maps[currentMapIndex];
  // Find empty spot
  outer: for(let y=1; y<map.length-1; y++) {
    for(let x=1; x<map[0].length-1; x++) {
      if(map[y][x] === 0) { player.x = x+0.5; player.y = y+0.5; break outer; }
    }
  }
  resize();
});

btnTex.addEventListener('click', () => { useTextures = !useTextures; btnTex.classList.toggle('active'); });
btnShade.addEventListener('click', () => { useShading = !useShading; btnShade.classList.toggle('active'); });

// Input handling
const keys = { w:false, a:false, s:false, d:false, ArrowLeft:false, ArrowRight:false };
window.addEventListener('keydown', e => { if(keys.hasOwnProperty(e.key)) keys[e.key] = true; });
window.addEventListener('keyup', e => { if(keys.hasOwnProperty(e.key)) keys[e.key] = false; });

// Mouse look
canvas3D.requestPointerLock = canvas3D.requestPointerLock || canvas3D.mozRequestPointerLock;
document.exitPointerLock = document.exitPointerLock || document.mozExitPointerLock;

canvas3D.addEventListener('click', () => {
  if (document.pointerLockElement !== canvas3D && window.innerWidth > 900) {
    canvas3D.requestPointerLock();
  }
});

window.addEventListener('mousemove', e => {
  if (document.pointerLockElement === canvas3D) {
    player.dir += e.movementX * 0.003;
  }
});

// Mobile Joysticks (simplified logic)
let moveJoyActive = false; let moveJoyVec = {x:0, y:0};
let turnJoyActive = false; let turnJoyVec = {x:0, y:0};
/* Basic implementation omitted for brevity, fallback to tapping or UI buttons if needed.
   For this demo, we'll rely on the standard keyboard/mouse, but provide visual stubs. */

// Raycasting Logic
function castRays() {
  ctx3D.fillStyle = '#333'; // Ceiling
  ctx3D.fillRect(0, 0, W, H/2);
  ctx3D.fillStyle = '#111'; // Floor
  ctx3D.fillRect(0, H/2, W, H/2);

  for (let i = 0; i < numRays; i++) {
    let rayAngle = player.dir - fov/2.0 + (i / numRays) * fov;
    
    // DDA Algorithm
    let rayDirX = Math.cos(rayAngle);
    let rayDirY = Math.sin(rayAngle);
    
    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);
    
    let sideDistX, sideDistY;
    let deltaDistX = Math.abs(1 / rayDirX);
    let deltaDistY = Math.abs(1 / rayDirY);
    let perpWallDist;
    
    let stepX, stepY;
    let hit = 0;
    let side; // 0 for NS, 1 for EW
    
    if (rayDirX < 0) { stepX = -1; sideDistX = (player.x - mapX) * deltaDistX; }
    else { stepX = 1; sideDistX = (mapX + 1.0 - player.x) * deltaDistX; }
    
    if (rayDirY < 0) { stepY = -1; sideDistY = (player.y - mapY) * deltaDistY; }
    else { stepY = 1; sideDistY = (mapY + 1.0 - player.y) * deltaDistY; }
    
    // Perform DDA
    while (hit === 0) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      // Check bounds
      if (mapX < 0 || mapX >= map[0].length || mapY < 0 || mapY >= map.length) {
        hit = 1; perpWallDist = 100; // Fake distance
      } else if (map[mapY][mapX] > 0) {
        hit = map[mapY][mapX];
      }
    }
    
    if (side === 0) perpWallDist = (mapX - player.x + (1 - stepX) / 2) / rayDirX;
    else perpWallDist = (mapY - player.y + (1 - stepY) / 2) / rayDirY;
    
    // Fix fisheye
    perpWallDist *= Math.cos(rayAngle - player.dir);
    
    // Calculate wall height
    let lineHeight = Math.floor(H / perpWallDist);
    let drawStart = -lineHeight / 2 + H / 2;
    if(drawStart < 0) drawStart = 0;
    let drawEnd = lineHeight / 2 + H / 2;
    if(drawEnd >= H) drawEnd = H - 1;
    
    // Draw Wall Slice
    if (useTextures && hit > 0 && textures[hit]) {
      // Calculate texture X
      let wallX;
      if (side === 0) wallX = player.y + perpWallDist * rayDirY;
      else wallX = player.x + perpWallDist * rayDirX;
      wallX -= Math.floor(wallX);
      
      let texX = Math.floor(wallX * 64);
      if(side === 0 && rayDirX > 0) texX = 64 - texX - 1;
      if(side === 1 && rayDirY < 0) texX = 64 - texX - 1;
      
      // Draw slice
      ctx3D.drawImage(textures[hit], texX, 0, 1, 64, i * stripWidth, drawStart, stripWidth, drawEnd - drawStart);
      
      // Shading overlay
      if(useShading) {
        let shadow = side === 1 ? 0.3 : 0.0; // Directional light
        shadow += Math.min(1.0, perpWallDist * 0.1); // Distance fog
        ctx3D.fillStyle = `rgba(0,0,0,${Math.min(1.0, shadow)})`;
        ctx3D.fillRect(i * stripWidth, drawStart, stripWidth, drawEnd - drawStart);
      }
      
    } else {
      // Solid Colors
      let color = hit > 0 ? texColors[hit].light : '#fff';
      if (useShading && side === 1) color = texColors[hit].dark; // Darker on Y walls
      ctx3D.fillStyle = color;
      ctx3D.fillRect(i * stripWidth, drawStart, stripWidth, drawEnd - drawStart);
      
      // Distance fog overlay
      if(useShading) {
        let fog = Math.min(1.0, perpWallDist * 0.1);
        ctx3D.fillStyle = `rgba(0,0,0,${fog})`;
        ctx3D.fillRect(i * stripWidth, drawStart, stripWidth, drawEnd - drawStart);
      }
    }
  }
}

function drawMiniMap() {
  ctxMini.clearRect(0,0, canvasMini.width, canvasMini.height);
  const s = 10;
  
  // Draw Map
  for(let y=0; y<map.length; y++) {
    for(let x=0; x<map[0].length; x++) {
      if(map[y][x] > 0) {
        ctxMini.fillStyle = '#666';
        ctxMini.fillRect(x*s, y*s, s, s);
      }
    }
  }
  
  // Draw Player
  ctxMini.fillStyle = '#ff4757';
  ctxMini.beginPath();
  ctxMini.arc(player.x*s, player.y*s, 3, 0, Math.PI*2);
  ctxMini.fill();
  
  // Draw Direction
  ctxMini.strokeStyle = '#2ed573';
  ctxMini.beginPath();
  ctxMini.moveTo(player.x*s, player.y*s);
  ctxMini.lineTo(player.x*s + Math.cos(player.dir)*10, player.y*s + Math.sin(player.dir)*10);
  ctxMini.stroke();
  
  // Draw FOV cone
  ctxMini.fillStyle = 'rgba(255,255,255,0.2)';
  ctxMini.beginPath();
  ctxMini.moveTo(player.x*s, player.y*s);
  ctxMini.arc(player.x*s, player.y*s, 30, player.dir - fov/2, player.dir + fov/2);
  ctxMini.closePath();
  ctxMini.fill();
}

let lastTime = 0;
let footstepTimer = 0;

function update(dt) {
  let moved = false;
  
  // Rotation
  if (keys.ArrowLeft) player.dir -= player.rotSpeed * dt;
  if (keys.ArrowRight) player.dir += player.rotSpeed * dt;
  
  // Movement
  let moveStep = player.moveSpeed * dt;
  let moveX = 0; let moveY = 0;
  
  if (keys.w) { moveX += Math.cos(player.dir) * moveStep; moveY += Math.sin(player.dir) * moveStep; moved = true;}
  if (keys.s) { moveX -= Math.cos(player.dir) * moveStep; moveY -= Math.sin(player.dir) * moveStep; moved = true;}
  if (keys.a) { moveX += Math.cos(player.dir - Math.PI/2) * moveStep; moveY += Math.sin(player.dir - Math.PI/2) * moveStep; moved = true;}
  if (keys.d) { moveX += Math.cos(player.dir + Math.PI/2) * moveStep; moveY += Math.sin(player.dir + Math.PI/2) * moveStep; moved = true;}
  
  // Collision
  if(moveX !== 0 || moveY !== 0) {
    let padding = 0.2;
    if (map[Math.floor(player.y)][Math.floor(player.x + moveX + Math.sign(moveX)*padding)] === 0) {
      player.x += moveX;
    }
    if (map[Math.floor(player.y + moveY + Math.sign(moveY)*padding)][Math.floor(player.x)] === 0) {
      player.y += moveY;
    }
  }
  
  if(moved && audioOn) {
    footstepTimer -= dt;
    if(footstepTimer <= 0) {
      playFootstep();
      footstepTimer = 0.4;
    }
  }
}

function loop(time) {
  let dt = (time - lastTime) / 1000;
  lastTime = time;
  
  // Cap dt to prevent clipping on lag
  if(dt > 0.1) dt = 0.1;
  
  update(dt);
  castRays();
  drawMiniMap();
  
  // FPS
  fpsCounter.textContent = `FPS: ${Math.round(1/dt)}`;
  
  requestAnimationFrame(loop);
}

// Init
resize();
pMap.dispatchEvent(new Event('change')); // Initialize map 0 player pos
requestAnimationFrame(loop);
