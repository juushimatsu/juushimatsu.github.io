// ============================================================================
// ОСНОВНОЙ 3D-ДВИЖОК САЙТА-БИО (Three.js + Postprocessing Bloom)
// Состояния: INTACT (спутник с аватаркой) -> BARRAGE (астероиды по одному) -> SHATTERED (осколки соцсетей)
// ============================================================================

(async function () {
const THREE = await import('three');
const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');

const CFG = window.SITE_CONFIG;
const TEX = window.COSMIC_TEXTURES;
const SHADERS = window.COSMIC_SHADERS;
const SFX = window.cosmicSFX;

// ----------------------------------------------------------------------------
// Иконки соцсетей (минималистичные контурно-монохромные SVG)
// ----------------------------------------------------------------------------
const SOCIAL_ICONS = {
  steam: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.98 2C6.7 2 2.37 5.95 2.02 11.14l5.36 2.22a2.82 2.82 0 0 1 1.6-.5c.07 0 .14 0 .21.01l2.38-3.45v-.05a3.78 3.78 0 1 1 3.78 3.78h-.09l-3.4 2.42c0 .06.01.12.01.18a2.84 2.84 0 0 1-5.63.57L2.4 14.73A10 10 0 1 0 11.98 2zm3.37 4.85a2.52 2.52 0 1 0 0 5.04 2.52 2.52 0 0 0 0-5.04zm0 1.26a1.26 1.26 0 1 1 0 2.52 1.26 1.26 0 0 1 0-2.52zM8.98 13.8a1.95 1.95 0 0 0-1.15.37l1.2.5a1.45 1.45 0 1 1-1.08 2.69l-1.13-.47a1.96 1.96 0 1 0 2.16-3.09z"/></svg>`,
  discord: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z"/></svg>`,
  telegram: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.93 3.47a1.1 1.1 0 0 0-1.15-.18L2.64 10.42a1.1 1.1 0 0 0 .08 2.08l4.46 1.4 1.72 5.38a1.1 1.1 0 0 0 1.84.42l2.48-2.46 4.76 3.5a1.1 1.1 0 0 0 1.73-.66L22.2 4.55a1.1 1.1 0 0 0-.27-1.08zM9.2 13.78l8.84-5.58-7.03 6.95-.34 3.24-1.47-4.61z"/></svg>`,
  music: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>`,
  default: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8l4 4-4 4"/></svg>`
};

// ----------------------------------------------------------------------------
// Детерминированный шум в JS для процедурной лепки 3D-осколков и астероидов
// ----------------------------------------------------------------------------
function fract(x) {
  return x - Math.floor(x);
}

function hash3(x, y, z) {
  let px = fract(x * 0.1031);
  let py = fract(y * 0.1030);
  let pz = fract(z * 0.0973);
  const d = px * (py + 33.33) + py * (pz + 33.33) + pz * (px + 33.33);
  px += d;
  py += d;
  pz += d;
  return fract((px + py) * pz);
}

function valueNoise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  let fx = x - ix;
  let fy = y - iy;
  let fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;
  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;
  return nxy0 + (nxy1 - nxy0) * fz;
}

function fbmJS(x, y, z) {
  let v = 0;
  let a = 0.5;
  for (let i = 0; i < 4; i++) {
    v += a * valueNoise3(x, y, z);
    x = x * 2.07 + 31.7;
    y = y * 2.07 + 17.3;
    z = z * 2.07 + 53.1;
    a *= 0.5;
  }
  return v;
}

// Создаёт уникальную ломаную 3D-геометрию каменного осколка / астероида с острыми сколами
function createJaggedShardGeometry(baseRadius, seed, detail = 4) {
  const geo = new THREE.IcosahedronGeometry(baseRadius, detail);
  const pos = geo.attributes.position;

  const planes = [];
  for (let p = 0; p < 5; p++) {
    const theta = hash3(seed, p * 3.1, 1.7) * Math.PI * 2;
    const z = hash3(seed, p * 7.3, 4.9) * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    planes.push({
      nx: r * Math.cos(theta),
      ny: r * Math.sin(theta),
      nz: z,
      dist: baseRadius * (0.48 + hash3(seed, p * 11.1, 9.2) * 0.36)
    });
  }

  const sx = 1.28 + (hash3(seed, 1.1, 2.2) - 0.5) * 0.35;
  const sy = 0.84 + (hash3(seed, 3.3, 4.4) - 0.5) * 0.28;
  const sz = 0.72 + (hash3(seed, 5.5, 6.6) - 0.5) * 0.24;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.hypot(x, y, z) || 1;
    const dx = x / len;
    const dy = y / len;
    const dz = z / len;

    const coarse = fbmJS(dx * 2.2 + seed * 5.1, dy * 2.2 + seed * 3.7, dz * 2.2);
    const ridged = 1.0 - Math.abs(valueNoise3(dx * 4.8 + seed * 9.3, dy * 4.8, dz * 4.8) * 2.0 - 1.0);
    let r = baseRadius * (0.64 + coarse * 0.52 + ridged * ridged * 0.28);

    x = dx * r * sx;
    y = dy * r * sy;
    z = dz * r * sz;

    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const dot = x * pl.nx + y * pl.ny + z * pl.nz;
      if (dot > pl.dist) {
        const excess = dot - pl.dist;
        x -= pl.nx * excess * 0.86;
        y -= pl.ny * excess * 0.86;
        z -= pl.nz * excess * 0.86;
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Надёжная загрузка текстуры аватарки (работает и на хостинге, и при открытии file://)
function loadAvatarTexture(url) {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    const applyTexSettings = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      return tex;
    };

    if (window.location.protocol === 'file:' && window.AVATAR_FALLBACK_DATA_URL) {
      loader.load(window.AVATAR_FALLBACK_DATA_URL, (tex) => resolve(applyTexSettings(tex)));
      return;
    }

    loader.load(
      url,
      (tex) => resolve(applyTexSettings(tex)),
      undefined,
      () => {
        if (window.AVATAR_FALLBACK_DATA_URL) {
          loader.load(window.AVATAR_FALLBACK_DATA_URL, (tex) => resolve(applyTexSettings(tex)));
        } else {
          const fallback = new THREE.DataTexture(new Uint8Array([180, 190, 210, 255]), 1, 1);
          fallback.needsUpdate = true;
          resolve(fallback);
        }
      }
    );
  });
}

// Пересечение луча из центра скруглённого прямоугольника к внешней точке (sx, sy)
function getRoundedRectBorderPoint(cx, cy, halfW, halfH, radius, targetX, targetY) {
  const dx = targetX - cx;
  const dy = targetY - cy;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return { x: cx, y: cy };

  const ux = dx / len;
  const uy = dy / len;

  const tx = Math.abs(ux) > 1e-5 ? halfW / Math.abs(ux) : 1e9;
  const ty = Math.abs(uy) > 1e-5 ? halfH / Math.abs(uy) : 1e9;
  let t = Math.min(tx, ty);

  let px = cx + ux * t;
  let py = cy + uy * t;

  const innerW = Math.max(0, halfW - radius);
  const innerH = Math.max(0, halfH - radius);
  const lx = Math.abs(px - cx);
  const ly = Math.abs(py - cy);

  if (lx > innerW && ly > innerH) {
    const cornerX = cx + Math.sign(dx) * innerW;
    const cornerY = cy + Math.sign(dy) * innerH;
    const ocx = cx - cornerX;
    const ocy = cy - cornerY;
    const b = ocx * ux + ocy * uy;
    const c = ocx * ocx + ocy * ocy - radius * radius;
    const disc = b * b - c;
    if (disc >= 0) {
      const tCorner = -b + Math.sqrt(disc);
      if (tCorner > 0) {
        px = cx + ux * tCorner;
        py = cy + uy * tCorner;
      }
    }
  }

  return { x: px, y: py };
}

// ============================================================================
// УПРАВЛЕНИЕ КОСМИЧЕСКИМ ПРЕЛОАДЕРОМ
// ============================================================================
const loaderOverlayEl = document.getElementById('loader-overlay');
const loaderBarFillEl = document.getElementById('loader-bar-fill');
const loaderStatusEl = document.getElementById('loader-status');
const loaderPercentEl = document.getElementById('loader-percent');

function setLoaderProgress(percent, statusText) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (loaderBarFillEl) loaderBarFillEl.style.width = `${clamped}%`;
  if (loaderPercentEl) loaderPercentEl.textContent = `${clamped}%`;
  if (loaderStatusEl && statusText) loaderStatusEl.textContent = statusText;
}

const yieldUI = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// ============================================================================
// АВТОДЕТЕКТ ПРОИЗВОДИТЕЛЬНОСТИ УСТРОЙСТВА (High / Medium / Low)
// На мощных устройствах — 100% максимальное качество, на слабых — плавные 60 FPS
// ============================================================================
function detectQualityProfile(renderer) {
  let gpuName = '';
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      gpuName = (gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
    }
  } catch (e) {}

  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

  const isWeakGPU =
    /swiftshader|llvmpipe|software|mali-4|mali-t|adreno 3|adreno 4|powervr|intel hd graphics 4|uhd graphics 600|uhd graphics 605/.test(gpuName);

  // Все десктопные ПК получают 100% High качество (кроме явного программного рендера / <=2 ядер)
  let tier = 'high';
  if (isWeakGPU || (isMobile && (cores <= 4 || mem <= 3)) || mem <= 2 || cores <= 2) {
    tier = 'low';
  } else if (isMobile) {
    tier = 'medium';
  }

  const profiles = {
    high: {
      tier: 'high',
      maxDpr: 2,
      useBloom: true,
      gasSize: [1536, 768],
      rockSize: 512,
      moonSegs: 48,
      giantSegs: 96,
      ringCounts: [55, 240, 245],
      ringDetail: 3,
      ringDust: 1500,
      debrisCount: 52,
      shardDetail: 4,
      starCounts: [2400, 720, 120],
      fastShader: 0.0
    },
    medium: {
      tier: 'medium',
      maxDpr: 1.5,
      useBloom: true,
      gasSize: [1024, 512],
      rockSize: 384,
      moonSegs: 36,
      giantSegs: 72,
      ringCounts: [32, 130, 140],
      ringDetail: 2,
      ringDust: 900,
      debrisCount: 36,
      shardDetail: 3,
      starCounts: [1600, 480, 80],
      fastShader: 0.0
    },
    low: {
      tier: 'low',
      maxDpr: 1.15,
      useBloom: false,
      gasSize: [768, 384],
      rockSize: 256,
      moonSegs: 28,
      giantSegs: 56,
      ringCounts: [20, 75, 75],
      ringDetail: 2,
      ringDust: 500,
      debrisCount: 24,
      shardDetail: 3,
      starCounts: [1000, 320, 50],
      fastShader: 1.0
    }
  };

  return profiles[tier];
}

// ============================================================================
// ИНИЦИАЛИЗАЦИЯ СЦЕНЫ
// ============================================================================
async function initCosmicBio() {
  setLoaderProgress(32, 'GENERATING PLANET MAPS');
  await yieldUI();

  const container = document.getElementById('webgl-container');
  const svgLines = document.getElementById('hud-lines');
  const cardsContainer = document.getElementById('hud-cards');

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });

  const quality = detectQualityProfile(renderer);
  let bloomActive = quality.useBloom;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    250
  );

  const baseCameraPos = new THREE.Vector3(0, 0, 8.6);
  const moonCenter = new THREE.Vector3(1.18, 0.04, 0.0);

  function updateResponsiveLayout() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 0.85) {
      baseCameraPos.set(0.0, 0.0, 12.2);
      moonCenter.set(0.32, 0.05, 0.0);
    } else if (aspect < 1.25) {
      baseCameraPos.set(0.0, 0.0, 10.2);
      moonCenter.set(0.75, 0.05, 0.0);
    } else {
      baseCameraPos.set(0.0, 0.0, 8.6);
      moonCenter.set(1.18, 0.04, 0.0);
    }
  }
  updateResponsiveLayout();
  camera.position.copy(baseCameraPos);

  // Постобработка: аккуратный фотореалистичный Bloom только для горячих вспышек, солнца и магмы
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.48,
    0.55,
    0.82
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // Процедурные текстуры (масштаб зависит от мощности устройства)
  const sharpStarTex = TEX.createSharpStarTexture(THREE);
  const diffStarTex = TEX.createDiffractionStarTexture(THREE);
  const galaxyTex = TEX.createSpiralGalaxyTexture(THREE);
  const dustCloudTex = TEX.createDustCloudTexture(THREE);
  const flareTex = TEX.createAnamorphicFlareTexture(THREE);
  const gasTextures = TEX.createGasGiantTextures(THREE, quality.gasSize[0], quality.gasSize[1]);
  const rockTextures = TEX.createPhotorealisticRockTextures(THREE, quality.rockSize);

  setLoaderProgress(58, 'LOADING AVATAR & SCENE');
  await yieldUI();

  const avatarTex = await loadAvatarTexture(CFG.avatar);
  const avatarImg = avatarTex.image;
  const avatarAspect =
    avatarImg && avatarImg.width && avatarImg.height
      ? avatarImg.width / avatarImg.height
      : 1.0;

  // --------------------------------------------------------------------------
  // 1. НЕБЕСНАЯ СФЕРА И 3-СЛОЙНОЕ ЧЁТКОЕ ЗВЁЗДНОЕ ПОЛЕ
  // --------------------------------------------------------------------------
  const skyUniforms = { uTime: { value: 0 } };
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 24),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.skyVertex,
      fragmentShader: SHADERS.skyFragment,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  scene.add(skyMesh);

  function createStarLayer(count, minR, maxR, size, opacity) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#d2e4ff'),
      new THREE.Color('#ffe8cf'),
      new THREE.Color('#ffbe88')
    ];

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = minR + Math.random() * (maxR - minR);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = -Math.abs(r * Math.cos(phi)) - 6.0;

      const c = palette[Math.floor(Math.random() * palette.length)];
      const brightness = 0.45 + Math.random() * 0.55;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size,
      map: sharpStarTex,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    return new THREE.Points(geo, mat);
  }

  const starsDeep = createStarLayer(quality.starCounts[0], 48, 95, 0.14, 0.65);
  const starsMid = createStarLayer(quality.starCounts[1], 26, 52, 0.22, 0.85);
  const starsBright = createStarLayer(quality.starCounts[2], 18, 36, 0.34, 0.96);
  scene.add(starsDeep, starsMid, starsBright);

  // Чёткий звёздный пояс Млечного Пути из тысяч тончайших точечных звёзд (без квадратных шумов!)
  function createMilkyWayStarBand(count) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#eef4ff'),
      new THREE.Color('#c8dcff'),
      new THREE.Color('#ffe8cf'),
      new THREE.Color('#d8c8ff')
    ];

    for (let i = 0; i < count; i++) {
      const u = (Math.random() - 0.45) * 115;
      const spread = ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 26;
      const x = u;
      const y = 0.56 * u - 0.14 * 50 + spread;
      const z = -(52 + Math.random() * 44);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      const c = palette[Math.floor(Math.random() * palette.length)];
      const b = 0.32 + Math.random() * 0.68;
      col[i * 3] = c.r * b;
      col[i * 3 + 1] = c.g * b;
      col[i * 3 + 2] = c.b * b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.085,
        map: sharpStarTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
  }

  const mwCount = quality.tier === 'high' ? 2600 : quality.tier === 'medium' ? 1400 : 700;
  const milkyWayStars = createMilkyWayStarBand(mwCount);
  scene.add(milkyWayStars);

  // Далёкие спиральные галактики на заднем плане
  const galaxyConfigs = [
    { pos: [15.5, 9.2, -58], scale: [14, 8.2, 1], rot: 0.42, opacity: 0.34 },
    { pos: [21.0, -11.5, -72], scale: [10, 5.6, 1], rot: -0.68, opacity: 0.24 }
  ];
  galaxyConfigs.forEach((gc) => {
    const gMat = new THREE.SpriteMaterial({
      map: galaxyTex,
      transparent: true,
      opacity: gc.opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    gMat.rotation = gc.rot;
    const gSprite = new THREE.Sprite(gMat);
    gSprite.position.set(...gc.pos);
    gSprite.scale.set(...gc.scale);
    scene.add(gSprite);
  });

  // 18 ярких звёзд с тонкими дифракционными лучами и мягким мерцанием
  const heroStars = [];
  const heroColors = ['#ffffff', '#cfe2ff', '#ffe2bd', '#ffd2a6'];
  for (let i = 0; i < 18; i++) {
    const hMat = new THREE.SpriteMaterial({
      map: diffStarTex,
      color: new THREE.Color(heroColors[i % heroColors.length]),
      transparent: true,
      opacity: 0.55 + Math.random() * 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const hSprite = new THREE.Sprite(hMat);
    hSprite.position.set(
      (Math.random() - 0.35) * 62,
      (Math.random() - 0.5) * 42,
      -(40 + Math.random() * 35)
    );
    const sz = 0.9 + Math.random() * 1.4;
    hSprite.scale.setScalar(sz);
    scene.add(hSprite);
    heroStars.push({
      sprite: hSprite,
      baseOpacity: 0.42 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.6
    });
  }

  // Редкая далёкая падающая звезда на заднем плане (один переиспользуемый меш)
  const shootGeo = new THREE.BufferGeometry();
  shootGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const shootMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#dceaff'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const shootingStarLine = new THREE.Line(shootGeo, shootMat);
  shootingStarLine.visible = false;
  scene.add(shootingStarLine);

  const shootState = {
    active: false,
    timer: 3.5 + Math.random() * 4.0,
    age: 0,
    dur: 0.65,
    start: new THREE.Vector3(),
    dir: new THREE.Vector3()
  };

  // --------------------------------------------------------------------------
  // 2. МАССИВНЫЙ ГАЗОВЫЙ ГИГАНТ СЛЕВА + ОРАНЖЕВЫЙ ПОЯС С ТЕНЬЮ + ДАЛЬНИЕ ПЛАНЕТЫ
  // --------------------------------------------------------------------------
  const leftSystemGroup = new THREE.Group();
  scene.add(leftSystemGroup);

  const giantPos = new THREE.Vector3(-8.85, -0.1, -4.5);
  const giantRadius = 6.8;
  const giantSunDir = new THREE.Vector3(0.94, 0.16, -0.28).normalize();

  // Ориентация кольца гиганта строго по дуге слева
  const ringSystem = new THREE.Group();
  ringSystem.position.copy(giantPos);

  const basisU = new THREE.Vector3(0.94, -0.14, 0.30).normalize();
  const rawV = new THREE.Vector3(-0.24, -0.66, 0.71).normalize();
  const basisW = new THREE.Vector3().crossVectors(basisU, rawV).normalize();
  const basisV = new THREE.Vector3().crossVectors(basisW, basisU).normalize();
  const ringBasisMatrix = new THREE.Matrix4().makeBasis(basisU, basisV, basisW);
  ringSystem.quaternion.setFromRotationMatrix(ringBasisMatrix);

  const ringInner = giantRadius * 1.16;
  const ringOuter = giantRadius * 1.56;

  const giantUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: giantSunDir },
    uPlanetCenter: { value: giantPos },
    uRingNormal: { value: basisW.clone() },
    uRingInner: { value: ringInner },
    uRingOuter: { value: ringOuter },
    uCloudMap: { value: gasTextures.albedoMap },
    uCloudHeightMap: { value: gasTextures.heightMap }
  };

  const gasGiant = new THREE.Mesh(
    new THREE.SphereGeometry(giantRadius, quality.giantSegs, quality.giantSegs),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.gasGiantVertex,
      fragmentShader: SHADERS.gasGiantFragment,
      uniforms: giantUniforms
    })
  );
  gasGiant.position.copy(giantPos);
  leftSystemGroup.add(gasGiant);

  const giantHalo = new THREE.Mesh(
    new THREE.SphereGeometry(giantRadius * 1.048, 72, 72),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.haloVertex,
      fragmentShader: SHADERS.haloFragment,
      uniforms: {
        uColor: { value: new THREE.Color('#ff7b24') },
        uSunDir: { value: giantSunDir },
        uIntensity: { value: 0.48 }
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  giantHalo.position.copy(giantPos);
  leftSystemGroup.add(giantHalo);
  leftSystemGroup.add(ringSystem);

  const ringUniforms = {
    uInnerRadius: { value: ringInner },
    uOuterRadius: { value: ringOuter },
    uTime: { value: 0 },
    uPlanetCenter: { value: giantPos },
    uPlanetRadius: { value: giantRadius },
    uSunDir: { value: giantSunDir }
  };

  const dustRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(ringInner, ringOuter, 128, 4),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.ringVertex,
      fragmentShader: SHADERS.ringFragment,
      uniforms: ringUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  ringSystem.add(dustRingMesh);

  // Многоуровневый пояс из высокодетализированных каменных 3D-булыжников + сияющая пыль
  const rockPBRMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c98658'),
    map: rockTextures.albedoMap,
    normalMap: rockTextures.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: rockTextures.roughnessMap,
    roughness: 0.92,
    metalness: 0.06
  });

  const ringTiers = [
    { count: quality.ringCounts[0], seed: 19.7, minScale: 1.7, maxScale: 3.5, zSpread: 0.24 },
    { count: quality.ringCounts[1], seed: 71.3, minScale: 0.72, maxScale: 1.55, zSpread: 0.30 },
    { count: quality.ringCounts[2], seed: 143.9, minScale: 0.38, maxScale: 0.85, zSpread: 0.34 }
  ];

  const beltGroups = [];
  const dummyObj = new THREE.Object3D();
  const beltColor = new THREE.Color();

  ringTiers.forEach((tier) => {
    const geo = createJaggedShardGeometry(0.068, tier.seed, quality.ringDetail);
    const inst = new THREE.InstancedMesh(geo, rockPBRMat, tier.count);
    const particles = [];

    for (let i = 0; i < tier.count; i++) {
      const t = Math.random();
      const rNorm = t < 0.52 ? t * 0.92 : 0.56 + (t - 0.52) * 0.91;
      const radius = ringInner + rNorm * (ringOuter - ringInner);
      const angle = Math.random() * Math.PI * 2;
      const zOffset = (Math.random() - 0.5) * tier.zSpread;
      const speed = (0.045 + Math.random() * 0.038) * (ringInner / radius);
      const scale = tier.minScale + Math.random() * (tier.maxScale - tier.minScale);

      particles.push({
        radius,
        angle,
        zOffset,
        speed,
        scale,
        spinX: Math.random() * 6,
        spinY: Math.random() * 6,
        spinRate: 0.15 + Math.random() * 0.35
      });

      const shade = 0.45 + Math.random() * 0.65;
      beltColor.setRGB(1.0 * shade, (0.62 + Math.random() * 0.16) * shade, (0.38 + Math.random() * 0.12) * shade);
      inst.setColorAt(i, beltColor);
    }
    inst.instanceColor.needsUpdate = true;
    ringSystem.add(inst);
    beltGroups.push({ inst, particles, count: tier.count });
  });

  // Солнечные пылинки и ледяные кристаллы в диске кольца
  const ringDustCount = quality.ringDust;
  const ringDustGeo = new THREE.BufferGeometry();
  const ringDustPos = new Float32Array(ringDustCount * 3);
  const ringDustCol = new Float32Array(ringDustCount * 3);
  for (let i = 0; i < ringDustCount; i++) {
    const t = Math.random();
    const rNorm = t < 0.52 ? t * 0.92 : 0.56 + (t - 0.52) * 0.91;
    const radius = ringInner + rNorm * (ringOuter - ringInner);
    const angle = Math.random() * Math.PI * 2;
    ringDustPos[i * 3] = Math.cos(angle) * radius;
    ringDustPos[i * 3 + 1] = Math.sin(angle) * radius;
    ringDustPos[i * 3 + 2] = (Math.random() - 0.5) * 0.22;

    const b = 0.55 + Math.random() * 0.45;
    ringDustCol[i * 3] = 1.0 * b;
    ringDustCol[i * 3 + 1] = 0.68 * b;
    ringDustCol[i * 3 + 2] = 0.36 * b;
  }
  ringDustGeo.setAttribute('position', new THREE.BufferAttribute(ringDustPos, 3));
  ringDustGeo.setAttribute('color', new THREE.BufferAttribute(ringDustCol, 3));
  const ringDustPoints = new THREE.Points(
    ringDustGeo,
    new THREE.PointsMaterial({
      size: 0.065,
      map: sharpStarTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  ringSystem.add(ringDustPoints);

  // Дальние фоновые планеты слева
  const distantPlanetsData = [
    { pos: [-3.8, 3.65, -17.5], radius: 0.92, base: '#222b3a', rim: '#ff9d52', seed: 2.4 },
    { pos: [-1.7, 2.35, -24.5], radius: 0.46, base: '#38221e', rim: '#ff7b3a', seed: 8.1 },
    { pos: [-1.95, -3.55, -20.0], radius: 0.68, base: '#1b2630', rim: '#9ec0ff', seed: 14.7 }
  ];

  distantPlanetsData.forEach((dp) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(dp.radius, 40, 40),
      new THREE.ShaderMaterial({
        vertexShader: SHADERS.gasGiantVertex,
        fragmentShader: SHADERS.distantPlanetFragment,
        uniforms: {
          uBaseColor: { value: new THREE.Color(dp.base) },
          uRimColor: { value: new THREE.Color(dp.rim) },
          uSunDir: { value: new THREE.Vector3(0.75, 0.25, 0.6).normalize() },
          uSeed: { value: dp.seed }
        }
      })
    );
    mesh.position.set(...dp.pos);
    scene.add(mesh);
  });

  // Реалистичное освещение сцены для 3D-астероидов, обломков и пояса колец
  const ambientLight = new THREE.AmbientLight('#1f2636', 0.65);
  const planetBounceLight = new THREE.DirectionalLight('#ff7e2c', 1.85);
  planetBounceLight.position.set(-8, 1, 3);
  const starRimLight = new THREE.DirectionalLight('#d8e6ff', 1.55);
  starRimLight.position.set(6, 5, 7);
  scene.add(ambientLight, planetBounceLight, starRimLight);

  // --------------------------------------------------------------------------
  // 3. ГЛАВНЫЙ 3D-СПУТНИК С ЧЁТКОЙ АВАТАРКОЙ + РАСКАЛЁННОЕ ЯДРО ВНУТРИ
  // --------------------------------------------------------------------------
  const moonRadius = 1.68;
  const impactSlots = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 1, 0));
  const impactTargets = [0, 0, 0, 0];

  const moonUniforms = {
    uAvatarTex: { value: avatarTex },
    uAvatarOpacity: { value: CFG.avatarOpacity ?? 0.86 },
    uAvatarScale: { value: CFG.avatarScale ?? 1.06 },
    uAvatarAspect: { value: avatarAspect },
    uTime: { value: 0 },
    uHover: { value: 0 },
    uTotalDamage: { value: 0 },
    uFastMode: { value: quality.fastShader },
    uImpacts: { value: impactSlots }
  };

  const moonGroup = new THREE.Group();
  moonGroup.position.copy(moonCenter);
  scene.add(moonGroup);

  // Внутренняя раскалённая мантия — обнажается, когда астероиды вырывают куски коры!
  const moltenCoreUniforms = {
    uTime: { value: 0 },
    uHeat: { value: 0.35 }
  };
  const moltenCoreMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(moonRadius * 0.86, 32),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.moltenCoreVertex,
      fragmentShader: SHADERS.moltenCoreFragment,
      uniforms: moltenCoreUniforms
    })
  );
  moonGroup.add(moltenCoreMesh);

  // Внешняя кора спутника с DoubleSide, чтобы были видны толщина сколов и глубина дыр
  const moonMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(moonRadius, quality.moonSegs),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.moonVertex,
      fragmentShader: SHADERS.moonFragment,
      uniforms: moonUniforms,
      side: THREE.DoubleSide
    })
  );
  moonGroup.add(moonMesh);

  const moonHaloUniforms = {
    uColor: { value: new THREE.Color('#c8d8f8') },
    uSunDir: { value: new THREE.Vector3(0.0, 0.1, 1.0) },
    uIntensity: { value: 0.36 }
  };
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(moonRadius * 1.07, 48, 48),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS.haloVertex,
      fragmentShader: SHADERS.haloFragment,
      uniforms: moonHaloUniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  moonGroup.add(moonHalo);

  // --------------------------------------------------------------------------
  // 4. ПОЭТАПНАЯ БОМБАРДИРОВКА ПО ОДНОМУ АСТЕРОИДУ + РЕАЛИСТИЧНЫЕ VFX
  // --------------------------------------------------------------------------
  let sceneState = 'INTACT'; // 'INTACT' | 'BARRAGE' | 'SHATTERED'
  let barrageElapsed = 0;
  let shatteredElapsed = 0;

  const moonRecoilOffset = new THREE.Vector3();
  const moonRecoilVel = new THREE.Vector3();
  let cameraShake = 0;

  const explosionLight = new THREE.PointLight('#ff6e2e', 0, 22, 1.5);
  explosionLight.position.copy(moonCenter).add(new THREE.Vector3(0, 0, 1.8));
  scene.add(explosionLight);

  // Динамический свет горящих в атмосфере гиганта болидов (освещает облака под собой)
  const burnLight = new THREE.PointLight('#ff9a42', 0, 12, 1.8);
  scene.add(burnLight);

  const activeAsteroids = [];
  const anamorphicFlares = [];
  const shockwaveRings = [];
  const dustPlumes = [];
  const sparkBursts = [];
  const detachedChunks = [];
  const socialShards = [];
  const microDebris = [];
  let motePoints = null;

  // Реалистичный многослойный эффект удара (анаморфный блик, ударная волна, пылевой выброс, капли магмы, 3D-глыбы)
  function spawnRealisticImpactFX(worldPoint, normalDir, scale = 1.0, chunkCount = 8) {
    // 1. Краткий кинематографичный анаморфный блик
    const flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: new THREE.Color('#ffcca0'),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const flare = new THREE.Sprite(flareMat);
    flare.position.copy(worldPoint).addScaledVector(normalDir, 0.15);
    flare.scale.set(3.2 * scale, 0.72 * scale, 1.0);
    scene.add(flare);
    anamorphicFlares.push({ sprite: flare, age: 0, maxAge: 0.36 * Math.min(scale, 1.5), baseScale: scale });

    // 1b. Тонкая расширяющаяся ударная волна
    const swGeo = new THREE.RingGeometry(0.12 * scale, 0.22 * scale, 40);
    const swMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffb278'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const swMesh = new THREE.Mesh(swGeo, swMat);
    swMesh.position.copy(worldPoint).addScaledVector(normalDir, 0.08);
    swMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normalDir);
    scene.add(swMesh);
    shockwaveRings.push({ mesh: swMesh, age: 0, maxAge: 0.42 * Math.min(scale, 1.5), growSpeed: 6.2 * scale });

    // 2. Объёмное облако космической пыли / выброса реголита
    const puffCount = Math.floor(15 * Math.min(scale, 1.8));
    for (let i = 0; i < puffCount; i++) {
      const puffMat = new THREE.SpriteMaterial({
        map: dustCloudTex,
        color: new THREE.Color().setHSL(0.07, 0.25, 0.55 + Math.random() * 0.2),
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      const puff = new THREE.Sprite(puffMat);
      puff.position.copy(worldPoint).addScaledVector(normalDir, 0.08);
      const initSize = (0.35 + Math.random() * 0.4) * scale;
      puff.scale.setScalar(initSize);
      puffMat.rotation = Math.random() * Math.PI * 2;
      scene.add(puff);

      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 1.6,
        (Math.random() - 0.5) * 1.6,
        (Math.random() - 0.5) * 1.6
      );
      const vel = normalDir.clone().multiplyScalar(0.8 + Math.random() * 1.4).add(spread).multiplyScalar(scale * 0.75);
      dustPlumes.push({
        sprite: puff,
        vel,
        age: 0,
        maxAge: 1.3 + Math.random() * 0.7,
        initSize,
        growRate: (1.1 + Math.random() * 0.8) * scale
      });
    }

    // 3. Раскалённые искры выброса + быстрые капли расплавленной магмы
    const sparkCount = Math.floor(58 * scale);
    const positions = new Float32Array(sparkCount * 3);
    const velocities = [];
    for (let i = 0; i < sparkCount; i++) {
      positions[i * 3] = worldPoint.x;
      positions[i * 3 + 1] = worldPoint.y;
      positions[i * 3 + 2] = worldPoint.z;

      const randVec = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize();
      const dir = normalDir.clone().multiplyScalar(1.25).add(randVec).normalize();
      const spd = (2.8 + Math.random() * 6.0) * scale;
      velocities.push(dir.multiplyScalar(spd));
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.14 * Math.min(scale, 1.4),
      map: sharpStarTex,
      color: new THREE.Color('#ff9d4a'),
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);
    sparkBursts.push({ points, velocities, age: 0, maxAge: 0.95 * scale });

    // 4. Реальные физические 3D-куски породы, отрывающиеся от спутника при ударе!
    for (let i = 0; i < chunkCount; i++) {
      const r = (0.08 + Math.random() * 0.13) * Math.min(scale, 1.35);
      const geo = createJaggedShardGeometry(r, 700 + Math.random() * 500, 2);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#7a808c'),
        map: rockTextures.albedoMap,
        normalMap: rockTextures.normalMap,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: rockTextures.roughnessMap,
        roughness: 0.9,
        metalness: 0.08,
        emissive: new THREE.Color('#ff4810'),
        emissiveIntensity: 0.55
      });
      const chunk = new THREE.Mesh(geo, mat);
      chunk.position.copy(worldPoint).addScaledVector(normalDir, 0.05);
      scene.add(chunk);

      const scatter = new THREE.Vector3(
        (Math.random() - 0.5) * 2.2,
        (Math.random() - 0.5) * 2.2,
        (Math.random() - 0.5) * 1.6
      );
      const vel = normalDir.clone().multiplyScalar(1.5 + Math.random() * 1.9).add(scatter);
      detachedChunks.push({
        mesh: chunk,
        vel,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 5.5,
          (Math.random() - 0.5) * 5.5,
          (Math.random() - 0.5) * 5.5
        ),
        age: 0,
        maxAge: 3.6 + Math.random() * 1.5
      });
    }
  }

  // Запуск ПОЭТАПНОЙ атаки: 4 тяжёлых астероида прилетают ПО ОДНОМУ
  function startAsteroidBarrage() {
    if (sceneState !== 'INTACT') return;
    sceneState = 'BARRAGE';
    barrageElapsed = 0;
    document.body.classList.remove('pointer-target');

    SFX.init();

    // 4 последовательных прилёта (~5.6 сек): каждый выгрызает свой кусок луны
    const schedule = [
      { delay: 0.05, dur: 0.68, from: [-10.2, 4.2, 3.0], hitDir: [-0.72, 0.44, 0.53], size: 0.25, pan: -0.65 },
      { delay: 1.55, dur: 0.72, from: [-9.8, -4.6, 3.4], hitDir: [-0.62, -0.52, 0.58], size: 0.28, pan: -0.55 },
      { delay: 3.10, dur: 0.74, from: [9.8, 4.4, 3.2], hitDir: [0.64, 0.48, 0.60], size: 0.30, pan: 0.65 },
      { delay: 4.70, dur: 0.85, from: [-6.8, 1.2, 7.6], hitDir: [-0.08, 0.04, 0.99], size: 0.42, pan: 0.0, final: true }
    ];

    schedule.forEach((cfg, idx) => {
      const geo = createJaggedShardGeometry(cfg.size, 31.7 + idx * 14.2, 3);
      const mat = new THREE.MeshStandardMaterial({
        color: '#6e5e56',
        map: rockTextures.albedoMap,
        normalMap: rockTextures.normalMap,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: rockTextures.roughnessMap,
        roughness: 0.9,
        metalness: 0.08,
        emissive: new THREE.Color('#ff4810'),
        emissiveIntensity: cfg.final ? 1.15 : 0.75
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);

      // Шлейф из горячих искр за астероидом
      const trailLen = 28;
      const trailPositions = new Float32Array(trailLen * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      const trailMat = new THREE.PointsMaterial({
        size: cfg.size * 1.1,
        map: sharpStarTex,
        color: new THREE.Color('#ff8c38'),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const trail = new THREE.Points(trailGeo, trailMat);
      trail.visible = false;
      trail.frustumCulled = false;
      scene.add(trail);

      activeAsteroids.push({
        idx,
        mesh,
        trail,
        trailHistory: [],
        trailLen,
        startPos: new THREE.Vector3(...cfg.from),
        localHitDir: new THREE.Vector3(...cfg.hitDir).normalize(),
        delay: cfg.delay,
        dur: cfg.dur,
        pan: cfg.pan || 0,
        isFinal: !!cfg.final,
        started: false,
        hitDone: false,
        dustTimer: 0,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9
        )
      });
    });
  }

  // Построение DOM-карточек и SVG-линий для каждого осколка соцсети
  function createShardHudElement(social, index) {
    const accent = social.accent || '#ffffff';

    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'callout-group');
    g.style.setProperty('--accent', accent);

    const line = document.createElementNS(ns, 'line');
    line.setAttribute('class', 'callout-line');

    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('class', 'callout-dot');
    dot.setAttribute('r', '3.2');

    g.appendChild(line);
    g.appendChild(dot);
    svgLines.appendChild(g);

    const isLink = social.action === 'link';
    const card = document.createElement(isLink ? 'a' : 'button');
    card.className = 'shard-card';
    if (isLink) {
      card.href = social.value;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
    } else {
      card.type = 'button';
    }

    card.style.setProperty('--accent', accent);
    card.style.setProperty('--accent-glow', `${accent}55`);
    card.style.setProperty('--accent-soft', `${accent}18`);

    const iconKey = social.id?.toLowerCase();
    const svgMarkup = SOCIAL_ICONS[iconKey] || SOCIAL_ICONS.default;

    card.innerHTML = `
      <span class="shard-card__icon" aria-hidden="true">${svgMarkup}</span>
      <span class="shard-card__label">${social.label}</span>
      <span class="shard-card__status">${social.copyHint || 'COPIED'}</span>
    `;

    card.addEventListener('mouseenter', () => setHoveredShard(index));
    card.addEventListener('mouseleave', () => {
      if (hoveredShardIndex === index) setHoveredShard(-1);
    });

    card.addEventListener('click', (e) => {
      SFX.playShardClick();
      if (!isLink) {
        e.preventDefault();
        triggerSocialAction(index);
      }
    });

    cardsContainer.appendChild(card);
    return { groupEl: g, lineEl: line, dotEl: dot, cardEl: card };
  }

  function triggerSocialAction(index) {
    const item = socialShards[index];
    if (!item) return;
    const social = item.social;
    SFX.playShardClick();

    if (social.action === 'link') {
      window.open(social.value, '_blank', 'noopener,noreferrer');
    } else {
      const textToCopy = social.value || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).catch(() => {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      item.hud.cardEl.classList.add('copied');
      clearTimeout(item.copyTimer);
      item.copyTimer = setTimeout(() => {
        item.hud.cardEl.classList.remove('copied');
      }, 1850);
    }
  }

  // Миниатюрный атмосферный взрыв в верхних облаках газового гиганта при полном сгорании осколка
  function spawnAirburstFX(worldPoint, normalDir) {
    // 1. Интенсивная бело-золотая вспышка болида + компактный анаморфный блик
    const coreMat = new THREE.SpriteMaterial({
      map: sharpStarTex,
      color: new THREE.Color('#fff5e4'),
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const coreFlash = new THREE.Sprite(coreMat);
    coreFlash.position.copy(worldPoint).addScaledVector(normalDir, 0.08);
    coreFlash.scale.setScalar(1.25);
    scene.add(coreFlash);
    anamorphicFlares.push({ sprite: coreFlash, age: 0, maxAge: 0.24, baseScale: 0.38, isCircular: true });

    const flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: new THREE.Color('#ffd6a8'),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const flare = new THREE.Sprite(flareMat);
    flare.position.copy(worldPoint).addScaledVector(normalDir, 0.08);
    flare.scale.set(1.65, 0.38, 1.0);
    scene.add(flare);
    anamorphicFlares.push({ sprite: flare, age: 0, maxAge: 0.30, baseScale: 0.48 });

    // 2. Тонкое расширяющееся кольцо ударной волны над облаками
    const swGeo = new THREE.RingGeometry(0.06, 0.14, 28);
    const swMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffcc88'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const swMesh = new THREE.Mesh(swGeo, swMat);
    swMesh.position.copy(worldPoint).addScaledVector(normalDir, 0.05);
    swMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normalDir);
    scene.add(swMesh);
    shockwaveRings.push({ mesh: swMesh, age: 0, maxAge: 0.38, growSpeed: 3.8 });

    // 3. Клубящееся стратосферное облако сажи и янтарного пара (как следы Шумейкеров — Леви 9)
    for (let i = 0; i < 10; i++) {
      const isSoot = i % 3 === 0;
      const puffMat = new THREE.SpriteMaterial({
        map: dustCloudTex,
        color: isSoot
          ? new THREE.Color('#3b2820')
          : new THREE.Color().setHSL(0.06, 0.55, 0.50 + Math.random() * 0.18),
        transparent: true,
        opacity: isSoot ? 0.52 : 0.48,
        depthWrite: false
      });
      const puff = new THREE.Sprite(puffMat);
      puff.position.copy(worldPoint);
      const initSize = 0.24 + Math.random() * 0.22;
      puff.scale.setScalar(initSize);
      puffMat.rotation = Math.random() * Math.PI * 2;
      scene.add(puff);

      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * 0.9
      );
      dustPlumes.push({
        sprite: puff,
        vel: normalDir.clone().multiplyScalar(0.35 + Math.random() * 0.55).add(spread),
        age: 0,
        maxAge: 1.8 + Math.random() * 0.8,
        initSize,
        growRate: 0.55 + Math.random() * 0.45
      });
    }

    // 4. 28 быстрых затухающих раскалённых искр
    const sparkCount = 28;
    const positions = new Float32Array(sparkCount * 3);
    const velocities = [];
    for (let i = 0; i < sparkCount; i++) {
      positions[i * 3] = worldPoint.x;
      positions[i * 3 + 1] = worldPoint.y;
      positions[i * 3 + 2] = worldPoint.z;
      const randVec = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize();
      velocities.push(normalDir.clone().multiplyScalar(1.1).add(randVec).normalize().multiplyScalar(2.0 + Math.random() * 3.8));
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.11,
      map: sharpStarTex,
      color: new THREE.Color('#ffaa55'),
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);
    sparkBursts.push({ points, velocities, age: 0, maxAge: 0.72 });
  }

  // Предварительная сборка и компиляция всех ресурсов взрыва при старте (ноль лагов при финальном ударе!)
  function prewarmShatterAssets() {
    const socials = CFG.socials || [];
    socials.forEach((social, index) => {
      const shardGeo = createJaggedShardGeometry(0.56, 104.3 + index * 23.7, quality.shardDetail);
      const accentCol = new THREE.Color(social.accent || '#ffffff');
      const shardUniforms = {
        uHeat: { value: 1.0 },
        uHover: { value: 0.0 },
        uAccentColor: { value: accentCol },
        uSeed: { value: 3.1 + index * 5.7 },
        uFastMode: { value: quality.fastShader }
      };

      const shardMat = new THREE.ShaderMaterial({
        vertexShader: SHADERS.shardVertex,
        fragmentShader: SHADERS.shardFragment,
        uniforms: shardUniforms
      });

      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.position.copy(moonCenter);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      mesh.userData.shardIndex = index;
      mesh.visible = true;
      scene.add(mesh);

      const relTarget = social.shardPos || [
        (index % 2 === 0 ? -1 : 1) * 1.6,
        (index < 2 ? 1 : -1) * 1.15,
        0.35
      ];
      const hud = createShardHudElement(social, index);

      socialShards.push({
        index,
        social,
        mesh,
        uniforms: shardUniforms,
        hud,
        collisionRadius: 0.64,
        relTarget: new THREE.Vector3(...relTarget),
        currentOffset: new THREE.Vector3(relTarget[0] * 0.12, relTarget[1] * 0.12, relTarget[2] * 0.12),
        floatPhase: index * 1.65 + Math.random() * 0.6,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 0.24,
          (Math.random() - 0.5) * 0.28,
          (Math.random() - 0.5) * 0.20
        ),
        smoothCardPos: null,
        hudVisible: false,
        copyTimer: null
      });
    });

    // 8 общих высокодетализированных каменных геометрий для 52 мелких осколков
    const sharedDebrisGeos = [];
    for (let g = 0; g < 8; g++) {
      sharedDebrisGeos.push(createJaggedShardGeometry(0.11, 400 + g * 19.3, 2));
    }

    const debrisCount = quality.debrisCount;
    for (let i = 0; i < debrisCount; i++) {
      const scaleFactor = 0.48 + Math.random() * 1.15;
      const geo = sharedDebrisGeos[i % sharedDebrisGeos.length];
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.6, 0.08, 0.42 + Math.random() * 0.24),
        map: rockTextures.albedoMap,
        normalMap: rockTextures.normalMap,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: rockTextures.roughnessMap,
        roughness: 0.9,
        metalness: 0.06,
        emissive: new THREE.Color('#ff5514'),
        emissiveIntensity: 0
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(moonCenter);
      mesh.scale.setScalar(scaleFactor);
      mesh.userData.debrisIndex = i;
      mesh.visible = true;
      scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const dist = 0.2 + Math.random() * 1.45;
      const targetOffset = new THREE.Vector3(
        Math.cos(angle) * dist * 1.05,
        Math.sin(angle) * dist * 0.92,
        (Math.random() - 0.5) * 1.4
      );

      microDebris.push({
        mesh,
        baseScale: scaleFactor,
        radius: 0.11 * scaleFactor * 1.22,
        pos: moonCenter.clone().addScaledVector(targetOffset, 0.08),
        vel: new THREE.Vector3(),
        isFree: false,
        thrownOut: false,
        burning: false,
        burnProgress: 0,
        vaporized: false,
        burnEmitTimer: 0,
        hasFragmented: false,
        burnTrailHistory: [],
        burnStreakLine: null,
        burnCoreSprite: null,
        currentOffset: targetOffset.clone().multiplyScalar(0.08),
        targetOffset,
        driftPhase: Math.random() * Math.PI * 2,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.85,
          (Math.random() - 0.5) * 0.85,
          (Math.random() - 0.5) * 0.85
        )
      });
    }

    // 180 мелких сверкающих пылинок
    const moteCount = 180;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.3 + Math.random() * 2.5;
      motePos[i * 3] = moonCenter.x + Math.cos(ang) * rad;
      motePos[i * 3 + 1] = moonCenter.y + Math.sin(ang) * rad * 0.85;
      motePos[i * 3 + 2] = moonCenter.z + (Math.random() - 0.5) * 1.8;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    motePoints = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        size: 0.06,
        map: sharpStarTex,
        color: new THREE.Color('#ffd9b8'),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    motePoints.visible = true;
    scene.add(motePoints);

    // Компилируем все шейдеры и GPU-буферы прямо при старте!
    renderer.compile(scene, camera);

    // Сразу прячем до финального взрыва
    for (let i = 0; i < socialShards.length; i++) {
      socialShards[i].mesh.visible = false;
    }
    for (let i = 0; i < microDebris.length; i++) {
      microDebris[i].mesh.visible = false;
    }
    motePoints.visible = false;
  }

  setLoaderProgress(82, 'COMPILING SHADERS');
  await yieldUI();

  prewarmShatterAssets();

  setLoaderProgress(100, 'ENTERING ORBIT');

  // Финальный разлёт спутника (мгновенный, без генерации геометрии и компиляции!)
  function shatterMoonIntoShards() {
    sceneState = 'SHATTERED';
    shatteredElapsed = 0;

    moonGroup.visible = false;
    SFX.playFinalShatter();

    cameraShake = 0.52;
    explosionLight.intensity = 18.0;

    spawnRealisticImpactFX(moonCenter, new THREE.Vector3(0.12, 0.08, 0.99).normalize(), 2.3, 0);

    for (let i = 0; i < socialShards.length; i++) {
      const s = socialShards[i];
      s.mesh.position.copy(moonCenter);
      s.currentOffset.set(s.relTarget.x * 0.12, s.relTarget.y * 0.12, s.relTarget.z * 0.12);
      s.mesh.visible = true;
    }

    for (let i = 0; i < microDebris.length; i++) {
      const d = microDebris[i];
      d.pos.copy(moonCenter).addScaledVector(d.targetOffset, 0.08);
      d.mesh.position.copy(d.pos);
      d.mesh.scale.setScalar(d.baseScale);
      d.mesh.visible = true;
    }

    if (motePoints) {
      motePoints.visible = true;
    }
  }

  // --------------------------------------------------------------------------
  // 5. ИНТЕРАКТИВНОСТЬ: МЫШЬ, RAYCASTER И СИНХРОНИЗАЦИЯ С КАРТОЧКАМИ
  // --------------------------------------------------------------------------
  const pointerNDC = new THREE.Vector2(99, 99);
  const smoothMouse = new THREE.Vector2(0, 0);
  const targetMouse = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();

  let isMoonHovered = false;
  let hoveredShardIndex = -1;

  // Состояние перетаскивания и броска мелких осколков в невесомости
  const dragPlane = new THREE.Plane();
  const dragCamDir = new THREE.Vector3();
  const dragPoint = new THREE.Vector3();
  const dragOffset = new THREE.Vector3();
  const dragTargetPos = new THREE.Vector3();
  const dragPrevPos = new THREE.Vector3();
  const dragThrowVel = new THREE.Vector3();
  let draggedDebris = null;
  let didDragDebris = false;

  function setHoveredShard(index) {
    if (hoveredShardIndex === index) return;
    hoveredShardIndex = index;

    socialShards.forEach((s, idx) => {
      const active = idx === hoveredShardIndex;
      s.hud.cardEl.classList.toggle('active', active);
      s.hud.groupEl.classList.toggle('active', active);
    });

    if (index >= 0) {
      SFX.playShardHover(index);
    }
  }

  function updatePointerCoords(clientX, clientY) {
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    targetMouse.set(pointerNDC.x, pointerNDC.y);
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (sceneState !== 'SHATTERED' || e.button !== 0) return;
    updatePointerCoords(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // Если попали по главному осколку соцсети — оставляем обычный клик, не перехватываем
    const shardHits = raycaster.intersectObjects(socialShards.map((s) => s.mesh), false);
    if (shardHits.length > 0) return;

    const debrisHits = raycaster.intersectObjects(
      microDebris.filter((d) => !d.vaporized && !d.burning).map((d) => d.mesh),
      false
    );
    if (debrisHits.length > 0) {
      const idx = debrisHits[0].object.userData.debrisIndex;
      if (typeof idx === 'number' && microDebris[idx]) {
        draggedDebris = microDebris[idx];
        draggedDebris.isFree = true;
        draggedDebris.vel.set(0, 0, 0);

        camera.getWorldDirection(dragCamDir);
        dragPlane.setFromNormalAndCoplanarPoint(dragCamDir, draggedDebris.mesh.position);
        if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
          dragOffset.copy(draggedDebris.mesh.position).sub(dragPoint);
        } else {
          dragOffset.set(0, 0, 0);
        }

        dragTargetPos.copy(draggedDebris.mesh.position);
        dragPrevPos.copy(draggedDebris.mesh.position);
        dragThrowVel.set(0, 0, 0);
        didDragDebris = true;

        document.body.classList.add('grabbing-target');
        document.body.classList.remove('grab-target', 'pointer-target');
        SFX.playDebrisBump(0.35);
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    updatePointerCoords(e.clientX, e.clientY);
    if (draggedDebris) {
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
        dragTargetPos.copy(dragPoint).add(dragOffset);
      }
    }
  });

  function releaseDraggedDebris() {
    if (!draggedDebris) return;
    draggedDebris.vel.copy(dragThrowVel).multiplyScalar(1.18);
    if (draggedDebris.vel.length() > 26) {
      draggedDebris.vel.setLength(26);
    }
    const throwSpeed = draggedDebris.vel.length();
    if (throwSpeed > 0.5) {
      draggedDebris.rotVel.set(
        (Math.random() - 0.5) * (1.2 + throwSpeed * 0.25),
        (Math.random() - 0.5) * (1.2 + throwSpeed * 0.25),
        (Math.random() - 0.5) * (1.2 + throwSpeed * 0.25)
      );
    }
    draggedDebris = null;
    document.body.classList.remove('grabbing-target');
    setTimeout(() => {
      didDragDebris = false;
    }, 0);
  }

  window.addEventListener('pointerup', releaseDraggedDebris);
  window.addEventListener('pointercancel', releaseDraggedDebris);

  renderer.domElement.addEventListener('click', (e) => {
    if (didDragDebris) return;
    updatePointerCoords(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    if (sceneState === 'INTACT') {
      const hits = raycaster.intersectObject(moonMesh, false);
      if (hits.length > 0) {
        startAsteroidBarrage();
      }
    } else if (sceneState === 'SHATTERED') {
      const shardMeshes = socialShards.map((s) => s.mesh);
      const hits = raycaster.intersectObjects(shardMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.shardIndex;
        if (typeof idx === 'number') {
          triggerSocialAction(idx);
        }
      }
    }
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
    updateResponsiveLayout();
  });

  // --------------------------------------------------------------------------
  // 6. ГЛАВНЫЙ ЦИКЛ РЕНДЕРИНГА И ФИЗИКИ НЕВЕСОМОСТИ
  // --------------------------------------------------------------------------
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();
  const tmpColVec = new THREE.Vector3();
  const tmpRelVel = new THREE.Vector3();
  const tmpDesiredPos = new THREE.Vector3();
  const tmpInstVel = new THREE.Vector3();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      clock.getDelta();
    }
  });

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Мерцание ярких звёзд с дифракционными лучами
    for (let i = 0; i < heroStars.length; i++) {
      const hs = heroStars[i];
      hs.sprite.material.opacity = hs.baseOpacity * (0.78 + 0.22 * Math.sin(elapsed * hs.speed + hs.phase));
    }

    // Редкая далёкая падающая звезда
    if (!shootState.active) {
      shootState.timer -= dt;
      if (shootState.timer <= 0) {
        shootState.active = true;
        shootState.age = 0;
        shootState.start.set(4 + Math.random() * 18, 6 + Math.random() * 10, -36);
        shootState.dir.set(-14 - Math.random() * 8, -7 - Math.random() * 5, 0);
        shootingStarLine.visible = true;
      }
    } else {
      shootState.age += dt;
      const p = shootState.age / shootState.dur;
      if (p >= 1) {
        shootState.active = false;
        shootState.timer = 5.0 + Math.random() * 4.5;
        shootingStarLine.visible = false;
      } else {
        const arr = shootingStarLine.geometry.attributes.position.array;
        const headX = shootState.start.x + shootState.dir.x * p;
        const headY = shootState.start.y + shootState.dir.y * p;
        const tailP = Math.max(0, p - 0.18);
        const tailX = shootState.start.x + shootState.dir.x * tailP;
        const tailY = shootState.start.y + shootState.dir.y * tailP;
        arr[0] = tailX;
        arr[1] = tailY;
        arr[2] = shootState.start.z;
        arr[3] = headX;
        arr[4] = headY;
        arr[5] = shootState.start.z;
        shootingStarLine.geometry.attributes.position.needsUpdate = true;
        shootingStarLine.material.opacity = Math.sin(p * Math.PI) * 0.72;
      }
    }

    skyUniforms.uTime.value = elapsed;
    giantUniforms.uTime.value = elapsed;
    ringUniforms.uTime.value = elapsed;
    moonUniforms.uTime.value = elapsed;
    moltenCoreUniforms.uTime.value = elapsed;

    smoothMouse.lerp(targetMouse, 1 - Math.exp(-dt * 4.2));
    const camTargetX = baseCameraPos.x + smoothMouse.x * 0.42 + Math.sin(elapsed * 0.32) * 0.08;
    const camTargetY = baseCameraPos.y + smoothMouse.y * 0.28 + Math.cos(elapsed * 0.27) * 0.06;

    camera.position.x = camTargetX;
    camera.position.y = camTargetY;
    camera.position.z = baseCameraPos.z;

    if (cameraShake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * cameraShake;
      camera.position.y += (Math.random() - 0.5) * cameraShake;
      cameraShake *= Math.exp(-dt * 6.0);
    }

    camera.lookAt(0.15, 0.0, 0.0);

    // Движение многоуровневых 3D-булыжников и пыли в поясе кольца
    for (let g = 0; g < beltGroups.length; g++) {
      const grp = beltGroups[g];
      for (let i = 0; i < grp.count; i++) {
        const p = grp.particles[i];
        p.angle += p.speed * dt;
        const x = Math.cos(p.angle) * p.radius;
        const y = Math.sin(p.angle) * p.radius;
        dummyObj.position.set(x, y, p.zOffset);
        dummyObj.rotation.set(
          p.spinX + elapsed * p.spinRate,
          p.spinY + elapsed * p.spinRate * 0.72,
          p.angle
        );
        dummyObj.scale.setScalar(p.scale);
        dummyObj.updateMatrix();
        grp.inst.setMatrixAt(i, dummyObj.matrix);
      }
      grp.inst.instanceMatrix.needsUpdate = true;
    }
    ringDustPoints.rotation.z += 0.042 * dt;

    starsDeep.rotation.z = elapsed * 0.002;
    starsMid.rotation.z = elapsed * 0.0035;
    starsBright.rotation.z = elapsed * 0.005;

    // ------------------------------------------------------------------------
    // СОСТОЯНИЕ 1: ЦЕЛЫЙ СПУТНИК С ЧЁТКОЙ ПОЛУПРОЗРАЧНОЙ АВАТАРКОЙ
    // ------------------------------------------------------------------------
    if (sceneState === 'INTACT') {
      raycaster.setFromCamera(pointerNDC, camera);
      const hitMoon = raycaster.intersectObject(moonMesh, false).length > 0;
      isMoonHovered = hitMoon;
      document.body.classList.toggle('pointer-target', isMoonHovered);

      const targetHover = isMoonHovered ? 1.0 : 0.0;
      moonUniforms.uHover.value += (targetHover - moonUniforms.uHover.value) * (1 - Math.exp(-dt * 7.5));
      moonHaloUniforms.uIntensity.value = 0.36 + moonUniforms.uHover.value * 0.32;

      moonGroup.position.x = moonCenter.x;
      moonGroup.position.y = moonCenter.y + Math.sin(elapsed * 0.85) * 0.075;
      moonGroup.position.z = moonCenter.z;

      moonMesh.rotation.y = Math.sin(elapsed * 0.52) * 0.14 + smoothMouse.x * 0.16;
      moonMesh.rotation.x = Math.cos(elapsed * 0.43) * 0.09 - smoothMouse.y * 0.12;
      moonMesh.rotation.z = Math.sin(elapsed * 0.31) * 0.035;
      moltenCoreMesh.rotation.copy(moonMesh.rotation);
    }

    // ------------------------------------------------------------------------
    // СОСТОЯНИЕ 2: ПОЭТАПНОЕ РАЗРУШЕНИЕ ПО ОДНОМУ АСТЕРОИДУ
    // ------------------------------------------------------------------------
    if (sceneState === 'BARRAGE') {
      barrageElapsed += dt;

      // Плавное выгрызание дыр в коре спутника (w: 0 -> 1 за ~0.25с после каждого удара)
      for (let k = 0; k < 4; k++) {
        if (impactSlots[k].w < impactTargets[k]) {
          impactSlots[k].w = Math.min(impactTargets[k], impactSlots[k].w + dt * 4.2);
        }
      }

      // Физика отдачи спутника
      moonRecoilVel.addScaledVector(moonRecoilOffset, -26.0 * dt);
      moonRecoilVel.multiplyScalar(Math.exp(-dt * 6.5));
      moonRecoilOffset.addScaledVector(moonRecoilVel, dt);

      const tremor = moonUniforms.uTotalDamage.value * 0.025;
      moonGroup.position.set(
        moonCenter.x + moonRecoilOffset.x + (Math.random() - 0.5) * tremor,
        moonCenter.y + moonRecoilOffset.y + (Math.random() - 0.5) * tremor,
        moonCenter.z + moonRecoilOffset.z
      );

      let allFinished = true;
      for (let i = 0; i < activeAsteroids.length; i++) {
        const ast = activeAsteroids[i];
        const tLocal = (barrageElapsed - ast.delay) / ast.dur;

        if (tLocal < 0) {
          allFinished = false;
          continue;
        }

        if (tLocal < 1.0) {
          allFinished = false;

          if (!ast.started) {
            ast.started = true;
            ast.mesh.visible = true;
            ast.trail.visible = true;
            SFX.playAsteroidApproach(ast.dur, ast.isFinal, ast.pan);
          }

          const ease = tLocal * tLocal * (0.28 + 0.72 * tLocal);
          const worldHitDir = ast.localHitDir.clone().applyQuaternion(moonMesh.quaternion);
          const endPos = moonGroup.position.clone().addScaledVector(worldHitDir, moonRadius * 0.92);

          ast.mesh.position.lerpVectors(ast.startPos, endPos, ease);
          ast.mesh.position.y += Math.sin(tLocal * Math.PI) * 0.45;

          ast.mesh.rotation.x += ast.rotVel.x * dt;
          ast.mesh.rotation.y += ast.rotVel.y * dt;
          ast.mesh.rotation.z += ast.rotVel.z * dt;

          // Редкие клубы пыли вдоль следа летящего астероида
          ast.dustTimer += dt;
          if (ast.dustTimer > 0.045) {
            ast.dustTimer = 0;
            const wakeMat = new THREE.SpriteMaterial({
              map: dustCloudTex,
              color: new THREE.Color('#ffaa77'),
              transparent: true,
              opacity: 0.22,
              depthWrite: false
            });
            const wake = new THREE.Sprite(wakeMat);
            wake.position.copy(ast.mesh.position);
            wake.scale.setScalar(0.24);
            scene.add(wake);
            dustPlumes.push({
              sprite: wake,
              vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, 0),
              age: 0,
              maxAge: 0.6,
              initSize: 0.24,
              growRate: 0.55
            });
          }

          ast.trailHistory.unshift(ast.mesh.position.clone());
          if (ast.trailHistory.length > ast.trailLen) ast.trailHistory.pop();
          const posArr = ast.trail.geometry.attributes.position.array;
          for (let k = 0; k < ast.trailLen; k++) {
            const pt = ast.trailHistory[Math.min(k, ast.trailHistory.length - 1)];
            posArr[k * 3] = pt.x + (Math.random() - 0.5) * 0.03 * k * 0.12;
            posArr[k * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.03 * k * 0.12;
            posArr[k * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.03 * k * 0.12;
          }
          ast.trail.geometry.attributes.position.needsUpdate = true;
        } else if (!ast.hitDone) {
          ast.hitDone = true;
          ast.mesh.visible = false;
          ast.trail.visible = false;

          const worldHitDir = ast.localHitDir.clone().applyQuaternion(moonMesh.quaternion);
          const hitWorldPos = moonGroup.position.clone().addScaledVector(worldHitDir, moonRadius * 0.92);

          if (ast.isFinal) {
            shatterMoonIntoShards();
            break;
          } else {
            // Запускаем вырывание куска коры и обнажение раскалённой мантии
            impactSlots[ast.idx].set(
              ast.localHitDir.x,
              ast.localHitDir.y,
              ast.localHitDir.z,
              0.05
            );
            impactTargets[ast.idx] = 1.0;

            moonUniforms.uTotalDamage.value = Math.min(1.0, (ast.idx + 1) / 3.2);
            moltenCoreUniforms.uHeat.value = 0.45 + (ast.idx + 1) * 0.22;

            spawnRealisticImpactFX(hitWorldPos, worldHitDir, 1.0 + ast.idx * 0.12, 8);
            SFX.playAsteroidImpact(ast.idx, false, ast.pan);

            moonRecoilVel.addScaledVector(worldHitDir, -2.1);
            cameraShake = Math.max(cameraShake, 0.18 + ast.idx * 0.04);
            explosionLight.position.copy(hitWorldPos).addScaledVector(worldHitDir, 0.4);
            explosionLight.intensity = 7.5 + ast.idx * 1.5;
          }
        }
      }

      if (allFinished && sceneState === 'BARRAGE') {
        shatterMoonIntoShards();
      }
    }

    // Затухание вспышек, анаморфных бликов, пыли, искр и отлетающих глыб
    if (explosionLight.intensity > 0.01) {
      explosionLight.intensity *= Math.exp(-dt * 4.8);
    } else {
      explosionLight.intensity = 0;
    }

    if (burnLight.intensity > 0.01) {
      burnLight.intensity *= Math.exp(-dt * 6.5);
    } else {
      burnLight.intensity = 0;
    }

    for (let i = anamorphicFlares.length - 1; i >= 0; i--) {
      const f = anamorphicFlares[i];
      f.age += dt;
      if (f.age >= f.maxAge) {
        scene.remove(f.sprite);
        f.sprite.material.dispose();
        anamorphicFlares.splice(i, 1);
        continue;
      }
      const p = f.age / f.maxAge;
      f.sprite.material.opacity = Math.pow(1 - p, 2.2);
      const s = f.baseScale * (1 + p * 0.35);
      if (f.isCircular) {
        f.sprite.scale.setScalar(3.0 * s);
      } else {
        f.sprite.scale.set(3.4 * s, 0.65 * s * (1 - p * 0.5), 1.0);
      }
    }

    for (let i = shockwaveRings.length - 1; i >= 0; i--) {
      const sw = shockwaveRings[i];
      sw.age += dt;
      if (sw.age >= sw.maxAge) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        shockwaveRings.splice(i, 1);
        continue;
      }
      const p = sw.age / sw.maxAge;
      sw.mesh.scale.setScalar(1 + sw.age * sw.growSpeed);
      sw.mesh.material.opacity = 0.85 * Math.pow(1 - p, 2.0);
    }

    for (let i = dustPlumes.length - 1; i >= 0; i--) {
      const dp = dustPlumes[i];
      dp.age += dt;
      if (dp.age >= dp.maxAge) {
        scene.remove(dp.sprite);
        dp.sprite.material.dispose();
        dustPlumes.splice(i, 1);
        continue;
      }
      const p = dp.age / dp.maxAge;
      dp.vel.multiplyScalar(Math.exp(-dt * 1.8));
      dp.sprite.position.addScaledVector(dp.vel, dt);
      const size = dp.initSize + dp.age * dp.growRate;
      dp.sprite.scale.setScalar(size);
      dp.sprite.material.opacity = 0.38 * Math.pow(1 - p, 1.5);
    }

    for (let i = sparkBursts.length - 1; i >= 0; i--) {
      const sb = sparkBursts[i];
      sb.age += dt;
      if (sb.age >= sb.maxAge) {
        scene.remove(sb.points);
        sb.points.geometry.dispose();
        sb.points.material.dispose();
        sparkBursts.splice(i, 1);
        continue;
      }
      const posAttr = sb.points.geometry.attributes.position;
      const drag = Math.exp(-dt * 2.4);
      for (let k = 0; k < sb.velocities.length; k++) {
        const v = sb.velocities[k];
        v.multiplyScalar(drag);
        posAttr.setXYZ(
          k,
          posAttr.getX(k) + v.x * dt,
          posAttr.getY(k) + v.y * dt,
          posAttr.getZ(k) + v.z * dt
        );
      }
      posAttr.needsUpdate = true;
      sb.points.material.opacity = 1 - sb.age / sb.maxAge;
    }

    for (let i = detachedChunks.length - 1; i >= 0; i--) {
      const dc = detachedChunks[i];
      dc.age += dt;
      if (dc.age >= dc.maxAge) {
        scene.remove(dc.mesh);
        dc.mesh.geometry.dispose();
        dc.mesh.material.dispose();
        detachedChunks.splice(i, 1);
        continue;
      }
      dc.vel.multiplyScalar(Math.exp(-dt * 0.45));
      dc.mesh.position.addScaledVector(dc.vel, dt);
      dc.mesh.rotation.x += dc.rotVel.x * dt;
      dc.mesh.rotation.y += dc.rotVel.y * dt;
      dc.mesh.rotation.z += dc.rotVel.z * dt;
      dc.mesh.material.emissiveIntensity = Math.max(0, 0.55 * (1 - dc.age * 1.4));
    }

    // ------------------------------------------------------------------------
    // СОСТОЯНИЕ 3: РАЗЛЁТ ОСКОЛКОВ В НЕВЕСОМОСТИ И КАРТОЧКИ СОЦСЕТЕЙ
    // ------------------------------------------------------------------------
    if (sceneState === 'SHATTERED') {
      shatteredElapsed += dt;

      raycaster.setFromCamera(pointerNDC, camera);
      const shardMeshes = socialShards.map((s) => s.mesh);
      const hits = raycaster.intersectObjects(shardMeshes, false);
      const rayHitIndex = hits.length > 0 ? hits[0].object.userData.shardIndex : -1;

      const cardHoveredEl = document.querySelector('.shard-card:hover');
      if (draggedDebris) {
        document.body.classList.add('grabbing-target');
        document.body.classList.remove('pointer-target', 'grab-target');
        if (!cardHoveredEl && hoveredShardIndex !== -1) {
          setHoveredShard(-1);
        }
      } else if (rayHitIndex >= 0) {
        setHoveredShard(rayHitIndex);
        document.body.classList.add('pointer-target');
        document.body.classList.remove('grab-target');
      } else {
        document.body.classList.remove('pointer-target');
        if (!cardHoveredEl && hoveredShardIndex !== -1) {
          setHoveredShard(-1);
        }
        const debrisHits = raycaster.intersectObjects(
      microDebris.filter((d) => !d.vaporized && !d.burning).map((d) => d.mesh),
      false
    );
        document.body.classList.toggle('grab-target', debrisHits.length > 0);
      }

      // 1. Интеграция позиций мелких осколков (захват / пружина в центре / гравитация и сгорание в газовом гиганте)
      for (let i = 0; i < microDebris.length; i++) {
        const d = microDebris[i];
        if (d.vaporized) continue;

        if (d === draggedDebris) {
          d.pos.lerp(dragTargetPos, 1 - Math.exp(-dt * 24.0));
          const safeDt = Math.max(dt, 0.008);
          tmpInstVel.copy(d.pos).sub(dragPrevPos).divideScalar(safeDt);
          dragThrowVel.lerp(tmpInstVel, 1 - Math.exp(-dt * 18.0));
          dragPrevPos.copy(d.pos);

          // Если осколок занесли прямо к облакам гиганта — он срывается и сгорает
          if (d.pos.distanceTo(giantPos) < giantRadius * 1.09) {
            releaseDraggedDebris();
            tmpColVec.subVectors(giantPos, d.pos).normalize();
            d.vel.addScaledVector(tmpColVec, 3.5);
          }
        } else if (!d.isFree) {
          const bobX = Math.sin(elapsed * 0.7 + d.driftPhase) * 0.06;
          const bobY = Math.cos(elapsed * 0.55 + d.driftPhase * 1.3) * 0.06;
          tmpDesiredPos.set(
            moonCenter.x + d.targetOffset.x + bobX,
            moonCenter.y + d.targetOffset.y + bobY,
            moonCenter.z + d.targetOffset.z
          );
          d.vel.addScaledVector(tmpDesiredPos.sub(d.pos), 14.0 * dt);
          d.vel.multiplyScalar(Math.exp(-dt * 5.2));
          d.pos.addScaledVector(d.vel, dt);
        } else {
          d.pos.addScaledVector(d.vel, dt);
          d.vel.multiplyScalar(Math.exp(-dt * 0.16));
          if (!d.thrownOut && d.pos.distanceTo(moonCenter) > 16.0) {
            d.thrownOut = true;
          }
        }

        // Гравитационный захват и сгорание в плотной атмосфере газового гиганта
        tmpColVec.subVectors(giantPos, d.pos);
        const distToGiant = tmpColVec.length();

        if (d.isFree && d !== draggedDebris && distToGiant < giantRadius * 1.48) {
          const pullAccel = 8.5 / Math.max(1.2, distToGiant - giantRadius * 0.85);
          d.vel.addScaledVector(tmpColVec.normalize(), pullAccel * dt);
        }

        if (distToGiant < giantRadius * 1.17) {
          if (!d.burning) {
            d.burning = true;
            d.isFree = true;
            SFX.playAtmosphereBurn(-0.65);

            // Создаём плазменную ударную волну (bow-shock) перед камнем
            const coreMat = new THREE.SpriteMaterial({
              map: sharpStarTex,
              color: new THREE.Color('#ff9a38'),
              transparent: true,
              opacity: 0.92,
              depthWrite: false,
              blending: THREE.AdditiveBlending
            });
            d.burnCoreSprite = new THREE.Sprite(coreMat);
            d.burnCoreSprite.scale.setScalar(0.32);
            scene.add(d.burnCoreSprite);

            // Непрерывный 22-точечный светящийся метеорный след
            const streakLen = 22;
            const streakPos = new Float32Array(streakLen * 3);
            const streakCol = new Float32Array(streakLen * 3);
            for (let k = 0; k < streakLen; k++) {
              streakPos[k * 3] = d.pos.x;
              streakPos[k * 3 + 1] = d.pos.y;
              streakPos[k * 3 + 2] = d.pos.z;
              const fade = 1 - k / (streakLen - 1);
              streakCol[k * 3] = 1.0 * fade;
              streakCol[k * 3 + 1] = (0.35 + 0.6 * fade) * fade;
              streakCol[k * 3 + 2] = (0.05 + 0.75 * fade * fade) * fade;
            }
            const sGeo = new THREE.BufferGeometry();
            sGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
            sGeo.setAttribute('color', new THREE.BufferAttribute(streakCol, 3));
            d.burnStreakLine = new THREE.Line(
              sGeo,
              new THREE.LineBasicMaterial({
                vertexColors: true,
                transparent: true,
                opacity: 0.92,
                blending: THREE.AdditiveBlending,
                depthWrite: false
              })
            );
            d.burnStreakLine.frustumCulled = false;
            scene.add(d.burnStreakLine);
          }

          d.vel.multiplyScalar(Math.exp(-dt * 2.35));
          d.rotVel.multiplyScalar(1 + dt * 1.45);

          const depthFactor = Math.max(0, (giantRadius * 1.17 - distToGiant) / giantRadius);
          d.burnProgress += dt * (1.28 + depthFactor * 3.8);

          // Раскаление камня: оранжевый -> жёлто-белый
          d.mesh.material.emissive.setRGB(
            1.0,
            Math.min(1.0, 0.35 + d.burnProgress * 0.62),
            Math.min(1.0, 0.08 + d.burnProgress * 0.68)
          );
          d.mesh.material.emissiveIntensity = 0.8 + d.burnProgress * 4.8;
          d.mesh.scale.setScalar(d.baseScale * Math.max(0.06, 1.0 - d.burnProgress * 0.88));

          // Позиция плазмы чуть впереди носа камня по вектору скорости
          if (d.burnCoreSprite) {
            const fwd = d.vel.lengthSq() > 0.001 ? d.vel.clone().normalize() : tmpColVec.clone().normalize();
            d.burnCoreSprite.position.copy(d.pos).addScaledVector(fwd, 0.08 * d.baseScale);
            const coreSize = (0.32 + d.burnProgress * 0.45) * d.baseScale;
            d.burnCoreSprite.scale.setScalar(coreSize);
            d.burnCoreSprite.material.color.setRGB(
              1.0,
              Math.min(1.0, 0.55 + d.burnProgress * 0.45),
              Math.min(1.0, 0.22 + d.burnProgress * 0.72)
            );
          }

          // Обновляем непрерывный метеорный след
          if (d.burnStreakLine) {
            d.burnTrailHistory.unshift(d.pos.clone());
            if (d.burnTrailHistory.length > 22) d.burnTrailHistory.pop();
            const arr = d.burnStreakLine.geometry.attributes.position.array;
            for (let k = 0; k < 22; k++) {
              const pt = d.burnTrailHistory[Math.min(k, d.burnTrailHistory.length - 1)];
              arr[k * 3] = pt.x;
              arr[k * 3 + 1] = pt.y;
              arr[k * 3 + 2] = pt.z;
            }
            d.burnStreakLine.geometry.attributes.position.needsUpdate = true;
          }

          // Динамически подсвечиваем облака газового гиганта под горящим болидом
          burnLight.position.copy(d.pos);
          burnLight.intensity = Math.max(burnLight.intensity, 1.2 + d.burnProgress * 5.2);

          // Термическая фрагментация в полёте при burnProgress >= 0.48
          if (!d.hasFragmented && d.burnProgress >= 0.48) {
            d.hasFragmented = true;
            const fragPos = new THREE.Float32Array(3 * 3);
            const fragVels = [];
            for (let f = 0; f < 3; f++) {
              fragPos[f * 3] = d.pos.x;
              fragPos[f * 3 + 1] = d.pos.y;
              fragPos[f * 3 + 2] = d.pos.z;
              fragVels.push(
                d.vel
                  .clone()
                  .multiplyScalar(0.55)
                  .add(new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 1.4))
              );
            }
            const fGeo = new THREE.BufferGeometry();
            fGeo.setAttribute('position', new THREE.BufferAttribute(fragPos, 3));
            const fPts = new THREE.Points(
              fGeo,
              new THREE.PointsMaterial({
                size: 0.14,
                map: sharpStarTex,
                color: new THREE.Color('#fff0c8'),
                transparent: true,
                opacity: 1.0,
                depthWrite: false,
                blending: THREE.AdditiveBlending
              })
            );
            scene.add(fPts);
            sparkBursts.push({ points: fPts, velocities: fragVels, age: 0, maxAge: 0.55 });
          }

          // Длинный дымовой стратосферный шлейф и искры
          d.burnEmitTimer += dt;
          if (d.burnEmitTimer >= 0.032) {
            d.burnEmitTimer = 0;

            const smokeMat = new THREE.SpriteMaterial({
              map: dustCloudTex,
              color: new THREE.Color().setHSL(0.06, 0.48, 0.46),
              transparent: true,
              opacity: 0.38,
              depthWrite: false
            });
            const smoke = new THREE.Sprite(smokeMat);
            smoke.position.copy(d.pos);
            const sInit = 0.18 + Math.random() * 0.14;
            smoke.scale.setScalar(sInit);
            scene.add(smoke);
            dustPlumes.push({
              sprite: smoke,
              vel: d.vel.clone().multiplyScalar(-0.18).add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.08 + Math.random() * 0.2, 0)),
              age: 0,
              maxAge: 1.4 + Math.random() * 0.65,
              initSize: sInit,
              growRate: 0.48
            });

            const emberPos = new Float32Array(4 * 3);
            const emberVels = [];
            for (let e = 0; e < 4; e++) {
              emberPos[e * 3] = d.pos.x;
              emberPos[e * 3 + 1] = d.pos.y;
              emberPos[e * 3 + 2] = d.pos.z;
              emberVels.push(
                d.vel
                  .clone()
                  .multiplyScalar(-0.35)
                  .add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4))
              );
            }
            const eGeo = new THREE.BufferGeometry();
            eGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
            const ePts = new THREE.Points(
              eGeo,
              new THREE.PointsMaterial({
                size: 0.09,
                map: sharpStarTex,
                color: new THREE.Color('#ff8833'),
                transparent: true,
                opacity: 1.0,
                depthWrite: false,
                blending: THREE.AdditiveBlending
              })
            );
            scene.add(ePts);
            sparkBursts.push({ points: ePts, velocities: emberVels, age: 0, maxAge: 0.45 });
          }

          if (d.burnProgress >= 1.0 || distToGiant <= giantRadius * 1.015) {
            const outNormal = d.pos.clone().sub(giantPos).normalize();
            SFX.playAirburstPop(-0.65);
            burnLight.position.copy(d.pos);
            burnLight.intensity = 10.0;
            spawnAirburstFX(d.pos, outNormal);

            if (d.burnCoreSprite) {
              scene.remove(d.burnCoreSprite);
              d.burnCoreSprite.material.dispose();
              d.burnCoreSprite = null;
            }
            if (d.burnStreakLine) {
              scene.remove(d.burnStreakLine);
              d.burnStreakLine.geometry.dispose();
              d.burnStreakLine.material.dispose();
              d.burnStreakLine = null;
            }

            d.vaporized = true;
            d.burning = false;
            d.mesh.visible = false;
            continue;
          }
        }

        d.mesh.rotation.x += d.rotVel.x * dt;
        d.mesh.rotation.y += d.rotVel.y * dt;
        d.mesh.rotation.z += d.rotVel.z * dt;
        d.mesh.position.copy(d.pos);
      }

      camera.updateMatrixWorld();

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCompact = vw <= 820;
      const cardHalfW = isCompact ? 71 : 96;
      const cardHalfH = isCompact ? 41 : 56;
      const cardRadius = isCompact ? 14 : 18;
      const offsetScale = isCompact ? 0.62 : 1.0;

      // 2. Движение главных 4/5 осколков соцсетей
      for (let i = 0; i < socialShards.length; i++) {
        const s = socialShards[i];
        const isHovered = hoveredShardIndex === i;

        s.currentOffset.lerp(s.relTarget, 1 - Math.exp(-dt * 3.1));

        s.uniforms.uHeat.value = Math.max(0, Math.exp(-shatteredElapsed * 0.85));
        const targetHov = isHovered ? 1.0 : 0.0;
        s.uniforms.uHover.value += (targetHov - s.uniforms.uHover.value) * (1 - Math.exp(-dt * 9.0));

        const floatX = Math.sin(elapsed * 0.68 + s.floatPhase) * 0.075;
        const floatY = Math.cos(elapsed * 0.56 + s.floatPhase * 1.2) * 0.085;
        const floatZ = Math.sin(elapsed * 0.48 + s.floatPhase * 0.7) * 0.06;

        s.mesh.position.set(
          moonCenter.x + s.currentOffset.x + floatX,
          moonCenter.y + s.currentOffset.y + floatY,
          moonCenter.z + s.currentOffset.z + floatZ
        );

        const targetScale = 1.0 + s.uniforms.uHover.value * 0.09;
        s.mesh.scale.setScalar(targetScale);

        const spinBoost = 1.0 + s.uniforms.uHover.value * 1.6;
        s.mesh.rotation.x += s.rotSpeed.x * spinBoost * dt;
        s.mesh.rotation.y += s.rotSpeed.y * spinBoost * dt;
        s.mesh.rotation.z += s.rotSpeed.z * spinBoost * dt;
      }

      // 3. Решатель 3D-столкновений (осколки больше не проходят друг сквозь друга!)
      // 3а. Главные осколки соцсетей между собой
      for (let i = 0; i < socialShards.length; i++) {
        for (let j = i + 1; j < socialShards.length; j++) {
          const sA = socialShards[i];
          const sB = socialShards[j];
          tmpColVec.subVectors(sB.mesh.position, sA.mesh.position);
          const dist = tmpColVec.length();
          const minDist = sA.collisionRadius + sB.collisionRadius;
          if (dist < minDist) {
            if (dist < 0.0001) tmpColVec.set(1, 0, 0);
            else tmpColVec.divideScalar(dist);
            const overlap = minDist - dist;
            sA.currentOffset.addScaledVector(tmpColVec, -overlap * 0.5);
            sB.currentOffset.addScaledVector(tmpColVec, overlap * 0.5);
            sA.mesh.position.addScaledVector(tmpColVec, -overlap * 0.5);
            sB.mesh.position.addScaledVector(tmpColVec, overlap * 0.5);
          }
        }
      }

      // 3б. Мелкие осколки между собой (упругий отскок + космический бильярд при броске)
      for (let i = 0; i < microDebris.length; i++) {
        const dA = microDebris[i];
        if (dA.vaporized || dA.pos.distanceToSquared(moonCenter) > 1225) continue; // > 35 единиц

        for (let j = i + 1; j < microDebris.length; j++) {
          const dB = microDebris[j];
          if (dB.vaporized || dB.pos.distanceToSquared(moonCenter) > 1225) continue;

          tmpColVec.subVectors(dB.pos, dA.pos);
          const dist = tmpColVec.length();
          const minDist = dA.radius + dB.radius;
          if (dist < minDist) {
            if (dist < 0.0001) tmpColVec.set(1, 0, 0);
            else tmpColVec.divideScalar(dist);
            const overlap = minDist - dist;

            if (dA === draggedDebris) {
              dB.pos.addScaledVector(tmpColVec, overlap);
              dB.isFree = true;
              const pushSpd = Math.max(2.2, dragThrowVel.length() * 0.75);
              dB.vel.addScaledVector(tmpColVec, pushSpd * 0.55);
              SFX.playDebrisBump(Math.min(1, pushSpd / 8));
            } else if (dB === draggedDebris) {
              dA.pos.addScaledVector(tmpColVec, -overlap);
              dA.isFree = true;
              const pushSpd = Math.max(2.2, dragThrowVel.length() * 0.75);
              dA.vel.addScaledVector(tmpColVec, -pushSpd * 0.55);
              SFX.playDebrisBump(Math.min(1, pushSpd / 8));
            } else {
              dA.pos.addScaledVector(tmpColVec, -overlap * 0.5);
              dB.pos.addScaledVector(tmpColVec, overlap * 0.5);

              tmpRelVel.subVectors(dB.vel, dA.vel);
              const relNorm = tmpRelVel.dot(tmpColVec);
              if (relNorm < 0) {
                const jImp = -(1 + 0.62) * relNorm * 0.5;
                dA.vel.addScaledVector(tmpColVec, -jImp);
                dB.vel.addScaledVector(tmpColVec, jImp);

                const impactSpd = -relNorm;
                if (impactSpd > 3.2) {
                  dA.isFree = true;
                  dB.isFree = true;
                }
                if (impactSpd > 1.4) {
                  dA.rotVel.addScalar((Math.random() - 0.5) * 0.8);
                  dB.rotVel.addScalar((Math.random() - 0.5) * 0.8);
                  SFX.playDebrisBump(Math.min(1, impactSpd / 8));
                }
              }
            }
          }
        }

        // 3в. Мелкие осколки отскакивают от крупных осколков соцсетей
        for (let k = 0; k < socialShards.length; k++) {
          const s = socialShards[k];
          tmpColVec.subVectors(dA.pos, s.mesh.position);
          const dist = tmpColVec.length();
          const minDist = dA.radius + s.collisionRadius;
          if (dist < minDist) {
            if (dist < 0.0001) tmpColVec.set(0, 1, 0);
            else tmpColVec.divideScalar(dist);
            const overlap = minDist - dist;
            dA.pos.addScaledVector(tmpColVec, overlap);

            const vn = dA.vel.dot(tmpColVec);
            if (vn < 0) {
              dA.vel.addScaledVector(tmpColVec, -(1 + 0.55) * vn);
              if (-vn > 1.6) {
                SFX.playDebrisBump(Math.min(1, -vn / 8));
              }
            }
          }
        }

        dA.mesh.position.copy(dA.pos);
      }

      // 4. Обновление HUD карточек и линий-выносок после разрешения коллизий
      for (let i = 0; i < socialShards.length; i++) {
        const s = socialShards[i];
        const isHovered = hoveredShardIndex === i;

        if (!s.hudVisible && shatteredElapsed > 0.34 + i * 0.08) {
          s.hudVisible = true;
          s.hud.cardEl.classList.add('visible');
          s.hud.groupEl.classList.add('visible');
        }

        projVec.copy(s.mesh.position).project(camera);
        const shardScreenX = (projVec.x * 0.5 + 0.5) * vw;
        const shardScreenY = (-projVec.y * 0.5 + 0.5) * vh;

        const rawOff = s.social.cardOffset || [180, -60];
        const margin = 16;
        const desiredCardX = THREE.MathUtils.clamp(
          shardScreenX + rawOff[0] * offsetScale,
          cardHalfW + margin,
          vw - cardHalfW - margin
        );
        const desiredCardY = THREE.MathUtils.clamp(
          shardScreenY + rawOff[1] * offsetScale,
          cardHalfH + margin,
          vh - cardHalfH - margin
        );

        if (!s.smoothCardPos) {
          s.smoothCardPos = { x: desiredCardX, y: desiredCardY };
        } else {
          const followFactor = 1 - Math.exp(-dt * 12.0);
          s.smoothCardPos.x += (desiredCardX - s.smoothCardPos.x) * followFactor;
          s.smoothCardPos.y += (desiredCardY - s.smoothCardPos.y) * followFactor;
        }

        const cx = s.smoothCardPos.x;
        const cy = s.smoothCardPos.y;

        const cardScale = s.hudVisible ? (isHovered ? 1.03 : 1.0) : 0.86;
        s.hud.cardEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${cardScale})`;

        const borderPt = getRoundedRectBorderPoint(
          cx,
          cy,
          cardHalfW * cardScale,
          cardHalfH * cardScale,
          cardRadius,
          shardScreenX,
          shardScreenY
        );

        s.hud.lineEl.setAttribute('x1', shardScreenX.toFixed(1));
        s.hud.lineEl.setAttribute('y1', shardScreenY.toFixed(1));
        s.hud.lineEl.setAttribute('x2', borderPt.x.toFixed(1));
        s.hud.lineEl.setAttribute('y2', borderPt.y.toFixed(1));

        s.hud.dotEl.setAttribute('cx', shardScreenX.toFixed(1));
        s.hud.dotEl.setAttribute('cy', shardScreenY.toFixed(1));
      }
    }

    if (bloomActive) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  animate();

  requestAnimationFrame(() => {
    if (loaderOverlayEl) {
      loaderOverlayEl.classList.add('hidden');
      setTimeout(() => {
        if (loaderOverlayEl.parentNode) loaderOverlayEl.parentNode.removeChild(loaderOverlayEl);
      }, 750);
    }
  });
}

initCosmicBio().catch((err) => {
  console.error('Cosmic bio init failed:', err);
  setLoaderProgress(100, 'WEBGL UNAVAILABLE');
});
})();
