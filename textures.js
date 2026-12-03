// ============================================================================
// ПРОЦЕДУРНЫЕ PBR И VFX ТЕКСТУРЫ ВЫСОКОГО КАЧЕСТВА (Canvas -> Three.js)
// ============================================================================

(function () {
  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  window.COSMIC_TEXTURES = {
    // 1. Чёткая фотореалистичная текстура звёзд (как на снимках телескопов)
    createSharpStarTexture(THREE) {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const half = size / 2;

      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.11, 'rgba(255, 252, 245, 0.95)');
      grad.addColorStop(0.24, 'rgba(220, 235, 255, 0.35)');
      grad.addColorStop(0.5, 'rgba(180, 210, 255, 0.05)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    },

    // 2. Объёмная текстура космической пыли / выброса реголита при ударах
    createDustCloudTexture(THREE) {
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const rng = seededRandom(4207);

      ctx.clearRect(0, 0, size, size);
      // Накладываем мягкие смещённые облачные клубы для реалистичной дымки
      for (let i = 0; i < 28; i++) {
        const angle = rng() * Math.PI * 2;
        const dist = rng() * size * 0.22;
        const cx = size * 0.5 + Math.cos(angle) * dist;
        const cy = size * 0.5 + Math.sin(angle) * dist;
        const r = size * (0.16 + rng() * 0.24);
        const alpha = 0.04 + rng() * 0.08;

        const g = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
        g.addColorStop(0.0, `rgba(255, 248, 240, ${alpha})`);
        g.addColorStop(0.45, `rgba(225, 210, 195, ${alpha * 0.55})`);
        g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    },

    // 3. Кинематографичный горизонтальный анаморфный блик (для вспышек ударов)
    createAnamorphicFlareTexture(THREE) {
      const w = 256;
      const h = 64;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');

      // Горизонтальная полоса блика
      const hGrad = ctx.createLinearGradient(0, 0, w, 0);
      hGrad.addColorStop(0.0, 'rgba(255, 160, 80, 0.0)');
      hGrad.addColorStop(0.28, 'rgba(255, 175, 105, 0.14)');
      hGrad.addColorStop(0.46, 'rgba(255, 230, 195, 0.72)');
      hGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)');
      hGrad.addColorStop(0.54, 'rgba(255, 230, 195, 0.72)');
      hGrad.addColorStop(0.72, 'rgba(255, 175, 105, 0.14)');
      hGrad.addColorStop(1.0, 'rgba(255, 160, 80, 0.0)');

      ctx.save();
      ctx.translate(0, h * 0.5);
      ctx.scale(1, 0.16);
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, -h * 0.5, w, h);
      ctx.restore();

      // Яркое ядро вспышки
      const core = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, h * 0.48);
      core.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      core.addColorStop(0.25, 'rgba(255, 215, 165, 0.75)');
      core.addColorStop(0.6, 'rgba(255, 130, 55, 0.2)');
      core.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, w, h);

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    },

    // 4. Реалистичная процедурная карта высот и микрорельефа камня для 3D-астероидов и обломков
    createRockBumpTexture(THREE) {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const rng = seededRandom(91337);

      ctx.fillStyle = '#787878';
      ctx.fillRect(0, 0, size, size);

      // Микро-зернистость породы
      const imgData = ctx.getImageData(0, 0, size, size);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const grain = 105 + Math.floor((rng() - 0.5) * 44);
        data[i] = grain;
        data[i + 1] = grain;
        data[i + 2] = grain;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      // Многоуровневые ударные кратеры с валами и тёмным дном
      for (let i = 0; i < 160; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 4 + Math.pow(rng(), 2.4) * 46;

        // Светлый внешний вал кратера
        const rimGrad = ctx.createRadialGradient(x, y, r * 0.62, x, y, r * 1.22);
        rimGrad.addColorStop(0.0, 'rgba(220, 220, 220, 0.0)');
        rimGrad.addColorStop(0.45, 'rgba(235, 235, 235, 0.28)');
        rimGrad.addColorStop(1.0, 'rgba(128, 128, 128, 0.0)');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.22, 0, Math.PI * 2);
        ctx.fill();

        // Тёмная чаша кратера
        const bowlGrad = ctx.createRadialGradient(x, y, 0, x, y, r * 0.85);
        bowlGrad.addColorStop(0.0, 'rgba(26, 26, 26, 0.55)');
        bowlGrad.addColorStop(0.7, 'rgba(55, 55, 55, 0.35)');
        bowlGrad.addColorStop(1.0, 'rgba(128, 128, 128, 0.0)');
        ctx.fillStyle = bowlGrad;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      return tex;
    },

    // 5. Фотореалистичные эквиректангулярные текстуры газового гиганта (альбедо + карта высот облаков)
    createGasGiantTextures(THREE, width = 1536, height = 768) {
      const W = width;
      const H = height;
      const sx = W / 1536;
      const sy = H / 768;
      const rng = seededRandom(88421);

      const albedoCanvas = document.createElement('canvas');
      albedoCanvas.width = W;
      albedoCanvas.height = H;
      const aCtx = albedoCanvas.getContext('2d');

      const heightCanvas = document.createElement('canvas');
      heightCanvas.width = W;
      heightCanvas.height = H;
      const hCtx = heightCanvas.getContext('2d');

      // 18+ широтных поясов и зон (Юпитер/Сатурн палитра: обсидиан, умбра, терракота, медь, охра, кремовый аммиак)
      const bandPalette = [
        [28, 16, 14, 0.25],
        [68, 30, 16, 0.42],
        [168, 86, 36, 0.68],
        [224, 152, 88, 0.85],
        [114, 46, 22, 0.48],
        [44, 22, 16, 0.30],
        [192, 108, 50, 0.74],
        [236, 178, 118, 0.92],
        [142, 62, 26, 0.55],
        [52, 24, 18, 0.32],
        [210, 128, 66, 0.80],
        [156, 72, 30, 0.58],
        [238, 186, 130, 0.95],
        [96, 38, 20, 0.44],
        [182, 96, 42, 0.70],
        [38, 20, 16, 0.28],
        [130, 56, 24, 0.52],
        [218, 148, 86, 0.82],
        [64, 28, 16, 0.36],
        [24, 14, 14, 0.22]
      ];

      // Вертикальный градиент широтных поясов
      const bandGrad = aCtx.createLinearGradient(0, 0, 0, H);
      const hGrad = hCtx.createLinearGradient(0, 0, 0, H);
      for (let i = 0; i < bandPalette.length; i++) {
        const t = i / (bandPalette.length - 1);
        const [r, g, b, elev] = bandPalette[i];
        bandGrad.addColorStop(t, `rgb(${r},${g},${b})`);
        const hv = Math.round(elev * 255);
        hGrad.addColorStop(t, `rgb(${hv},${hv},${hv})`);
      }
      aCtx.fillStyle = bandGrad;
      aCtx.fillRect(0, 0, W, H);
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, W, H);

      // Волнистые струйные границы между поясами (бесшовно по горизонтали X)
      for (let b = 0; b < 32; b++) {
        const baseY = (b / 32) * H;
        const amp = (4 + rng() * 14) * sy;
        const freq = 2 + Math.floor(rng() * 5);
        const phase = rng() * Math.PI * 2;
        const [r, g, bl, elev] = bandPalette[Math.floor(rng() * bandPalette.length)];
        const alpha = 0.14 + rng() * 0.24;
        const hv = Math.round(elev * 255);

        const drawWave = (ctx, strokeStyle) => {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 8) {
            const u = (x / W) * Math.PI * 2;
            const y = baseY + Math.sin(u * freq + phase) * amp + Math.sin(u * freq * 2.0 - phase) * (amp * 0.35);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = (3 + rng() * 12) * sy;
          ctx.stroke();
        };

        drawWave(aCtx, `rgba(${r},${g},${bl},${alpha})`);
        drawWave(hCtx, `rgba(${hv},${hv},${hv},${alpha * 0.85})`);
      }

      // ~450 вытянутых ветром перистых облачных волокон (с бесшовным переносом по X)
      for (let i = 0; i < 450; i++) {
        const cx = rng() * W;
        const cy = 24 * sy + rng() * (H - 48 * sy);
        const len = (45 + rng() * 190) * sx;
        const thick = (2 + rng() * 9) * sy;
        const isLight = rng() > 0.36;
        const alpha = 0.06 + rng() * 0.18;

        const r = isLight ? 242 : 34;
        const g = isLight ? 194 : 18;
        const b = isLight ? 138 : 14;
        const hv = isLight ? 235 : 42;

        for (const offset of [-W, 0, W]) {
          if (cx + offset + len < 0 || cx + offset - len > W) continue;
          const grad = aCtx.createRadialGradient(cx + offset, cy, 1, cx + offset, cy, len * 0.5);
          grad.addColorStop(0.0, `rgba(${r},${g},${b},${alpha})`);
          grad.addColorStop(0.6, `rgba(${r},${g},${b},${alpha * 0.45})`);
          grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
          aCtx.save();
          aCtx.translate(cx + offset, cy);
          aCtx.scale(1.0, thick / (len * 0.5));
          aCtx.fillStyle = grad;
          aCtx.beginPath();
          aCtx.arc(0, 0, len * 0.5, 0, Math.PI * 2);
          aCtx.fill();
          aCtx.restore();

          const hg = hCtx.createRadialGradient(cx + offset, cy, 1, cx + offset, cy, len * 0.5);
          hg.addColorStop(0.0, `rgba(${hv},${hv},${hv},${alpha * 0.8})`);
          hg.addColorStop(1.0, `rgba(${hv},${hv},${hv},0.0)`);
          hCtx.save();
          hCtx.translate(cx + offset, cy);
          hCtx.scale(1.0, thick / (len * 0.5));
          hCtx.fillStyle = hg;
          hCtx.beginPath();
          hCtx.arc(0, 0, len * 0.5, 0, Math.PI * 2);
          hCtx.fill();
          hCtx.restore();
        }
      }

      // Вспомогательная функция рисования антициклонического штормового вихря
      const drawStormOval = (sx, sy, rx, ry, isGreat) => {
        for (const offset of [-W, 0, W]) {
          const x = sx + offset;
          if (x + rx * 1.6 < 0 || x - rx * 1.6 > W) continue;

          // Внешний светлый вал облаков
          aCtx.save();
          aCtx.translate(x, sy);
          aCtx.scale(1.0, ry / rx);
          const outer = aCtx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx * 1.15);
          outer.addColorStop(0.0, isGreat ? 'rgba(65, 20, 12, 0.92)' : 'rgba(248, 224, 192, 0.78)');
          outer.addColorStop(0.45, isGreat ? 'rgba(214, 84, 34, 0.88)' : 'rgba(225, 165, 108, 0.55)');
          outer.addColorStop(0.78, isGreat ? 'rgba(248, 194, 134, 0.85)' : 'rgba(245, 208, 165, 0.42)');
          outer.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
          aCtx.fillStyle = outer;
          aCtx.beginPath();
          aCtx.arc(0, 0, rx * 1.15, 0, Math.PI * 2);
          aCtx.fill();

          // Закрученные спиральные рукава внутри шторма
          if (isGreat) {
            for (let arm = 0; arm < 5; arm++) {
              aCtx.beginPath();
              for (let t = 0; t < 24; t++) {
                const ang = arm * ((Math.PI * 2) / 5) + t * 0.26;
                const rad = (t / 24) * rx * 0.92;
                const px = Math.cos(ang) * rad;
                const py = Math.sin(ang) * rad;
                if (t === 0) aCtx.moveTo(px, py);
                else aCtx.lineTo(px, py);
              }
              aCtx.strokeStyle = arm % 2 === 0 ? 'rgba(255, 212, 162, 0.48)' : 'rgba(130, 36, 16, 0.48)';
              aCtx.lineWidth = 4.5 * sx;
              aCtx.stroke();
            }
          }
          aCtx.restore();

          // Поднятый рельеф шторма на heightMap
          hCtx.save();
          hCtx.translate(x, sy);
          hCtx.scale(1.0, ry / rx);
          const hg = hCtx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx * 1.1);
          hg.addColorStop(0.0, 'rgba(120, 120, 120, 0.6)');
          hg.addColorStop(0.65, 'rgba(255, 255, 255, 0.82)');
          hg.addColorStop(1.0, 'rgba(128, 128, 128, 0.0)');
          hCtx.fillStyle = hg;
          hCtx.beginPath();
          hCtx.arc(0, 0, rx * 1.1, 0, Math.PI * 2);
          hCtx.fill();
          hCtx.restore();
        }
      };

      // Большой Шторм на видимом боку + 14 малых штормовых овалов вдоль струйных течений
      drawStormOval(W * 0.61, H * 0.59, 92 * sx, 46 * sy, true);
      for (let s = 0; s < 14; s++) {
        drawStormOval(
          rng() * W,
          60 * sy + rng() * (H - 120 * sy),
          (16 + rng() * 24) * sx,
          (9 + rng() * 12) * sy,
          false
        );
      }

      // Мелкомасштабная зернистость атмосферы для фотореализма вблизи
      const imgData = aCtx.getImageData(0, 0, W, H);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const g = (rng() - 0.5) * 14;
        d[i] = Math.max(0, Math.min(255, d[i] + g));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + g * 0.85));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + g * 0.7));
      }
      aCtx.putImageData(imgData, 0, 0);

      const albedoMap = new THREE.CanvasTexture(albedoCanvas);
      albedoMap.colorSpace = THREE.SRGBColorSpace;
      albedoMap.wrapS = THREE.RepeatWrapping;
      albedoMap.wrapT = THREE.ClampToEdgeWrapping;
      albedoMap.needsUpdate = true;

      const heightMap = new THREE.CanvasTexture(heightCanvas);
      heightMap.wrapS = THREE.RepeatWrapping;
      heightMap.wrapT = THREE.ClampToEdgeWrapping;
      heightMap.needsUpdate = true;

      return { albedoMap, heightMap };
    },

    // 6. Фотореалистичные PBR-текстуры лунного/астероидного камня (Albedo + Sobel Normal + Roughness)
    createPhotorealisticRockTextures(THREE, size = 512) {
      const S = size;
      const sScale = S / 512;
      const rng = seededRandom(55109);
      const height = new Float32Array(S * S);

      // Базовый зернистый шум породы
      for (let i = 0; i < S * S; i++) {
        height[i] = 0.5 + (rng() - 0.5) * 0.14;
      }

      // Многомасштабные кратеры с поднятыми валами и впадинами (бесшовно по краям)
      for (let c = 0; c < 180; c++) {
        const cx = rng() * S;
        const cy = rng() * S;
        const rad = Math.max(2, (5 + Math.pow(rng(), 2.3) * 44) * sScale);
        const depth = 0.14 + (rad / (49 * sScale)) * 0.28;
        const rMax = Math.ceil(rad * 1.35);

        for (let dy = -rMax; dy <= rMax; dy++) {
          for (let dx = -rMax; dx <= rMax; dx++) {
            const dist = Math.hypot(dx, dy);
            if (dist > rMax) continue;
            const x = ((Math.floor(cx) + dx) % S + S) % S;
            const y = ((Math.floor(cy) + dy) % S + S) % S;
            const norm = dist / rad;
            let delta = 0;
            if (norm < 0.82) {
              const b = norm / 0.82;
              delta = -depth * (1 - b * b);
            } else {
              const rim = (norm - 0.96) / 0.24;
              delta = depth * 0.42 * Math.exp(-rim * rim * 2.5);
            }
            height[y * S + x] += delta;
          }
        }
      }

      // Острые трещины и страты расколотого базальта
      for (let f = 0; f < 42; f++) {
        let fx = rng() * S;
        let fy = rng() * S;
        let ang = rng() * Math.PI * 2;
        const steps = 25 + Math.floor(rng() * 55);
        for (let st = 0; st < steps; st++) {
          ang += (rng() - 0.5) * 0.45;
          fx += Math.cos(ang) * 2.0;
          fy += Math.sin(ang) * 2.0;
          const ix = ((Math.floor(fx) % S) + S) % S;
          const iy = ((Math.floor(fy) % S) + S) % S;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const px = (ix + kx + S) % S;
              const py = (iy + ky + S) % S;
              height[py * S + px] -= 0.12;
            }
          }
        }
      }

      const albedoCanvas = document.createElement('canvas');
      albedoCanvas.width = S;
      albedoCanvas.height = S;
      const aCtx = albedoCanvas.getContext('2d');
      const aImg = aCtx.createImageData(S, S);

      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = S;
      roughCanvas.height = S;
      const rCtx = roughCanvas.getContext('2d');
      const rImg = rCtx.createImageData(S, S);

      const normalCanvas = document.createElement('canvas');
      normalCanvas.width = S;
      normalCanvas.height = S;
      const nCtx = normalCanvas.getContext('2d');
      const nImg = nCtx.createImageData(S, S);

      const getH = (x, y) => height[((y + S) % S) * S + ((x + S) % S)];
      const strength = 3.2;

      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const idx = (y * S + x) * 4;
          const hVal = Math.max(0, Math.min(1, height[y * S + x]));

          // Albedo: тёмные трещины базальта -> пыльный реголит -> светлые выбросы
          const baseTone = 48 + hVal * 138;
          aImg.data[idx] = Math.min(255, baseTone * 1.04);
          aImg.data[idx + 1] = Math.min(255, baseTone * 0.99);
          aImg.data[idx + 2] = Math.min(255, baseTone * 0.95);
          aImg.data[idx + 3] = 255;

          // Roughness: пыль матовая (0.94), острые грани чуть острее (0.72)
          const roughVal = Math.round((0.94 - Math.max(0, hVal - 0.55) * 0.48) * 255);
          rImg.data[idx] = roughVal;
          rImg.data[idx + 1] = roughVal;
          rImg.data[idx + 2] = roughVal;
          rImg.data[idx + 3] = 255;

          // Tangent-space Sobel Normal Map
          const tl = getH(x - 1, y - 1);
          const tc = getH(x, y - 1);
          const tr = getH(x + 1, y - 1);
          const ml = getH(x - 1, y);
          const mr = getH(x + 1, y);
          const bl = getH(x - 1, y + 1);
          const bc = getH(x, y + 1);
          const br = getH(x + 1, y + 1);

          const dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
          const dy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

          let nx = -dx * strength;
          let ny = -dy * strength;
          let nz = 1.0;
          const len = Math.hypot(nx, ny, nz) || 1.0;
          nx /= len;
          ny /= len;
          nz /= len;

          nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
          nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
          nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
          nImg.data[idx + 3] = 255;
        }
      }

      aCtx.putImageData(aImg, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
      nCtx.putImageData(nImg, 0, 0);

      const albedoMap = new THREE.CanvasTexture(albedoCanvas);
      albedoMap.colorSpace = THREE.SRGBColorSpace;
      albedoMap.wrapS = THREE.RepeatWrapping;
      albedoMap.wrapT = THREE.RepeatWrapping;
      albedoMap.needsUpdate = true;

      const roughnessMap = new THREE.CanvasTexture(roughCanvas);
      roughnessMap.wrapS = THREE.RepeatWrapping;
      roughnessMap.wrapT = THREE.RepeatWrapping;
      roughnessMap.needsUpdate = true;

      const normalMap = new THREE.CanvasTexture(normalCanvas);
      normalMap.wrapS = THREE.RepeatWrapping;
      normalMap.wrapT = THREE.RepeatWrapping;
      normalMap.needsUpdate = true;

      return { albedoMap, normalMap, roughnessMap };
    },

    // 7. Яркая звезда с тонкими оптическими дифракционными лучами (Hubble/JWST)
    createDiffractionStarTexture(THREE) {
      const S = 128;
      const half = S / 2;
      const canvas = document.createElement('canvas');
      canvas.width = S;
      canvas.height = S;
      const ctx = canvas.getContext('2d');

      // Горизонтальный и вертикальный тонкие лучи дифракции
      const drawSpike = (isVert) => {
        ctx.save();
        ctx.translate(half, half);
        if (isVert) ctx.rotate(Math.PI / 2);
        const grad = ctx.createLinearGradient(-half, 0, half, 0);
        grad.addColorStop(0.0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.32, 'rgba(200,225,255,0.18)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.68, 'rgba(200,225,255,0.18)');
        grad.addColorStop(1.0, 'rgba(255,255,255,0)');
        ctx.scale(1, 0.04);
        ctx.fillStyle = grad;
        ctx.fillRect(-half, -half, S, S);
        ctx.restore();
      };
      drawSpike(false);
      drawSpike(true);

      // Яркое точечное ядро
      const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.35);
      core.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      core.addColorStop(0.18, 'rgba(240, 248, 255, 0.85)');
      core.addColorStop(0.55, 'rgba(180, 215, 255, 0.16)');
      core.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, S, S);

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    },

    // 8. Далёкая спиральная галактика для глубокого фона космоса
    createSpiralGalaxyTexture(THREE) {
      const S = 256;
      const half = S / 2;
      const rng = seededRandom(73319);
      const canvas = document.createElement('canvas');
      canvas.width = S;
      canvas.height = S;
      const ctx = canvas.getContext('2d');

      // Мягкое гало галактики
      const halo = ctx.createRadialGradient(half, half, 4, half, half, half * 0.92);
      halo.addColorStop(0.0, 'rgba(255, 232, 196, 0.82)');
      halo.addColorStop(0.14, 'rgba(220, 198, 175, 0.32)');
      halo.addColorStop(0.45, 'rgba(120, 155, 225, 0.10)');
      halo.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, S, S);

      // Два логарифмических спиральных рукава из светящихся пылевых сгустков
      for (let arm = 0; arm < 2; arm++) {
        const baseAngle = arm * Math.PI;
        for (let i = 0; i < 160; i++) {
          const t = i / 160;
          const ang = baseAngle + t * Math.PI * 2.35 + (rng() - 0.5) * 0.25;
          const r = 8 + t * (half * 0.78);
          const x = half + Math.cos(ang) * r;
          const y = half + Math.sin(ang) * r;
          const puffR = 4 + t * 14 + rng() * 6;
          const alpha = (1 - t) * (0.04 + rng() * 0.06);

          const g = ctx.createRadialGradient(x, y, 0, x, y, puffR);
          const col = t < 0.3 ? '255, 226, 185' : '155, 195, 255';
          g.addColorStop(0.0, `rgba(${col}, ${alpha})`);
          g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }
  };
})();
