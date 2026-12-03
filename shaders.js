// ============================================================================
// ФОТОРЕАЛИСТИЧНЫЕ GLSL-ШЕЙДЕРЫ: БЕЗОПАСНЫЙ safePow (БЕЗ NaN/ЧЁРНОГО МИГАНИЯ),
// ДЕТАЛИЗИРОВАННЫЙ ГАЗОВЫЙ ГИГАНТ С ТЕНЬЮ ОТ КОЛЕЦ, 3D-СПУТНИК И ОСКОЛКИ
// ============================================================================

(function () {
  const NOISE_LIB = /* glsl */ `
    float safePow(float x, float y) {
      return pow(max(x, 0.00001), y);
    }

    float hash31(vec3 p) {
      p = fract(p * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float noise3(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);

      float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
      float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
      float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
      float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
      float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
      float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
      float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
      float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

      float nx00 = mix(n000, n100, f.x);
      float nx10 = mix(n010, n110, f.x);
      float nx01 = mix(n001, n101, f.x);
      float nx11 = mix(n011, n111, f.x);

      float nxy0 = mix(nx00, nx10, f.y);
      float nxy1 = mix(nx01, nx11, f.y);

      return mix(nxy0, nxy1, f.z);
    }

    float fbm3(vec3 p) {
      float v = 0.0;
      float a = 0.5;
      vec3 shift = vec3(100.0);
      for (int i = 0; i < 5; i++) {
        v += a * noise3(p);
        p = p * 2.04 + shift;
        a *= 0.5;
      }
      return v;
    }

    float fbm3Low(vec3 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 3; i++) {
        v += a * noise3(p);
        p = p * 2.08 + vec3(37.1, 19.4, 53.2);
        a *= 0.5;
      }
      return v;
    }

    float ridged3(vec3 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
        v += a * n * n;
        p = p * 2.18 + vec3(17.3, 41.1, 29.7);
        a *= 0.5;
      }
      return v;
    }

    // Реалистичный многомасштабный рельеф лунного реголита и кратеров
    float craterLayer(vec3 p, float scale) {
      vec3 cp = p * scale;
      vec3 baseCell = floor(cp - 0.5);
      float minDist = 1.25;
      for (int x = 0; x <= 1; x++) {
        for (int y = 0; y <= 1; y++) {
          for (int z = 0; z <= 1; z++) {
            vec3 cell = baseCell + vec3(float(x), float(y), float(z));
            vec3 rnd = vec3(
              hash31(cell),
              hash31(cell + vec3(19.1, 7.7, 3.3)),
              hash31(cell + vec3(5.5, 31.2, 13.9))
            );
            vec3 center = cell + 0.14 + rnd * 0.72;
            minDist = min(minDist, length(center - cp));
          }
        }
      }
      float bowl = smoothstep(0.06, 0.42, minDist);
      float rim = exp(-safePow((minDist - 0.42) * 8.5, 2.0)) * 0.24;
      return (bowl - 0.52) * 0.36 + rim;
    }

    float moonSurfaceHeight(vec3 p) {
      float maria = fbm3Low(p * 1.45) * 0.48;
      float fineRock = fbm3(p * 7.2) * 0.18;
      float microGrit = noise3(p * 24.0) * 0.05;
      float bigCraters = craterLayer(p, 2.15) * 0.85;
      float smallCraters = craterLayer(p + vec3(4.3, 1.7, 8.9), 5.4) * 0.34;
      return maria + fineRock + microGrit + bigCraters + smallCraters;
    }

    // Высота расколотой лунной породы для 3D-осколков (страты + микрократеры + зерно)
    float shardRockHeight(vec3 p) {
      float strata = ridged3(p * 3.1) * 0.46;
      float microCraters = craterLayer(p * 1.2 + vec3(2.3, 5.1, 1.7), 3.2) * 0.42;
      float grit = noise3(p * 18.0) * 0.12;
      return strata + microCraters + grit;
    }
  `;

  window.COSMIC_SHADERS = {
    // ------------------------------------------------------------------------
    // 1. ГЛУБОКИЙ ФОТОРЕАЛИСТИЧНЫЙ КОСМОС (пылевые рукава Млечного Пути)
    // ------------------------------------------------------------------------
    skyVertex: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    skyFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform float uTime;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir);
        float galacticPlane = exp(-safePow((dir.y * 0.85 - dir.x * 0.48 + 0.12) * 3.0, 2.0));
        float warp = fbm3Low(dir * 2.2 + vec3(0.0, uTime * 0.002, 0.0));
        float dust = fbm3(dir * 3.8 + vec3(warp * 1.2));
        float fineDust = fbm3Low(dir * 7.5 - vec3(warp * 1.6));
        float darkRift = smoothstep(0.36, 0.72, fbm3Low(dir * 5.2 - vec3(warp)));

        vec3 deepVoid = vec3(0.0025, 0.0035, 0.0065);
        vec3 sapphireBand = vec3(0.012, 0.022, 0.048) * galacticPlane * safePow(dust, 1.8) * (1.0 - darkRift * 0.68);
        vec3 violetWisp = vec3(0.022, 0.009, 0.032) * galacticPlane * safePow(fineDust, 2.4) * (1.0 - darkRift * 0.5);

        float leftGlow = smoothstep(0.25, -0.9, dir.x) * smoothstep(-0.7, 0.5, dir.y);
        vec3 amberNebula = vec3(0.048, 0.018, 0.007) * safePow(warp, 2.4) * leftGlow;

        vec3 col = clamp(deepVoid + sapphireBand + violetWisp + amberNebula, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,

    // ------------------------------------------------------------------------
    // 2. МАССИВНЫЙ ДЕТАЛИЗИРОВАННЫЙ ГАЗОВЫЙ ГИГАНТ СЛЕВА (NASA Juno/Cassini)
    // ------------------------------------------------------------------------
    gasGiantVertex: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vPosObj;
      varying vec3 vWorldPos;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;
      void main() {
        vPosObj = normalize(position);
        mat3 mRot = mat3(modelMatrix);
        vBasisX = normalize(mRot * vec3(1.0, 0.0, 0.0));
        vBasisY = normalize(mRot * vec3(0.0, 1.0, 0.0));
        vBasisZ = normalize(mRot * vec3(0.0, 0.0, 1.0));

        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mRot * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    gasGiantFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uPlanetCenter;
      uniform vec3 uRingNormal;
      uniform float uRingInner;
      uniform float uRingOuter;
      uniform sampler2D uCloudMap;
      uniform sampler2D uCloudHeightMap;

      varying vec3 vNormalW;
      varying vec3 vPosObj;
      varying vec3 vWorldPos;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;

      void main() {
        vec3 baseN = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 p = normalize(vPosObj);

        // 1. Встречные широтные струйные течения в 3D (ноль UV-швов!)
        float jetWind = sin(p.y * 14.0) * 0.045 + cos(p.y * 6.0) * 0.025;
        float ang = uTime * jetWind;
        float ca = cos(ang);
        float sa = sin(ang);
        vec3 pFlow = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);

        // 2. Трёхступенчатое доменное искажение облачных поясов и вихрей Кельвина-Гельмгольца
        vec3 q = vec3(
          fbm3Low(pFlow * 3.1 + vec3(uTime * 0.008, 0.0, 0.0)),
          fbm3Low(pFlow * 3.1 + vec3(5.2, 1.3, 2.8)),
          fbm3Low(pFlow * 3.1 + vec3(1.7, 9.2, 4.1))
        );
        float f1 = fbm3(pFlow * 6.5 + q * 2.4);
        float f2 = ridged3(pFlow * 11.0 + vec3(f1 * 2.2, -q.y * 1.5, q.z * 2.2));
        float streaks = fbm3(vec3(pFlow.x * 14.0 + q.x * 3.0, pFlow.y * 38.0 + f1 * 2.5, pFlow.z * 14.0 + q.z * 3.0));

        float lat = pFlow.y * 12.5 + q.y * 2.1 + f1 * 1.45;
        float beltA = sin(lat * 1.4) * 0.5 + 0.5;
        float beltB = cos(lat * 3.1 + f1 * 2.2) * 0.5 + 0.5;

        // 3. Палитра Juno/Saturn высокого контраста
        vec3 darkAbyss = vec3(0.025, 0.012, 0.010);
        vec3 darkUmber = vec3(0.14, 0.042, 0.016);
        vec3 burntRust = vec3(0.42, 0.13, 0.032);
        vec3 copperOchre = vec3(0.72, 0.34, 0.11);
        vec3 ivoryHighlight = vec3(0.95, 0.78, 0.56);

        vec3 albedo = mix(darkAbyss, darkUmber, smoothstep(0.10, 0.68, beltA));
        albedo = mix(albedo, burntRust, smoothstep(0.24, 0.84, beltB) * 0.85);
        albedo = mix(albedo, copperOchre, smoothstep(0.40, 0.90, streaks * 0.7 + f1 * 0.35) * 0.82);
        albedo = mix(albedo, ivoryHighlight, smoothstep(0.70, 0.95, f2 * streaks) * 0.80);

        // Антициклонический Большой Шторм на видимом освещённом боку
        vec3 stormCenter = normalize(vec3(0.72, -0.16, 0.67));
        vec3 dStorm = p - stormCenter;
        float stormDist = length(vec3(dStorm.x * 1.15, dStorm.y * 2.0, dStorm.z * 1.15));
        float stormMask = smoothstep(0.27, 0.03, stormDist);
        float stormSwirl = fbm3(p * 18.0 + vec3(sin(stormDist * 26.0), cos(stormDist * 26.0), uTime * 0.025));
        float stormEye = smoothstep(0.08, 0.0, stormDist);
        float stormRim = exp(-safePow((stormDist - 0.15) * 14.0, 2.0));

        vec3 stormCol = mix(burntRust * 1.2, copperOchre, stormSwirl);
        stormCol = mix(stormCol, darkUmber * 0.8, stormEye * 0.75);
        stormCol += ivoryHighlight * stormRim * 0.52;
        albedo = mix(albedo, stormCol, stormMask * 0.92);

        // Лёгкая макро-вариация из uCloudMap (15%) для дополнительной глубины
        float u = atan(p.z, p.x) / 6.283185307 + 0.5;
        float v = asin(clamp(p.y, -0.9999, 0.9999)) / 3.14159265 + 0.5;
        vec3 macroMap = texture2D(uCloudMap, vec2(u + uTime * (jetWind * 0.25), v)).rgb;
        albedo = mix(albedo, macroMap, 0.15);

        // 4. Рельеф облачных гряд по конечным разностям (косой свет у терминатора!)
        float eps = 0.008;
        float hC = f1 + f2 * 0.5 + stormRim * 0.3;
        float hX = fbm3((pFlow + vec3(eps, 0.0, 0.0)) * 6.5 + q * 2.4) + ridged3((pFlow + vec3(eps, 0.0, 0.0)) * 11.0) * 0.5;
        float hY = fbm3((pFlow + vec3(0.0, eps, 0.0)) * 6.5 + q * 2.4) + ridged3((pFlow + vec3(0.0, eps, 0.0)) * 11.0) * 0.5;
        float hZ = fbm3((pFlow + vec3(0.0, 0.0, eps)) * 6.5 + q * 2.4) + ridged3((pFlow + vec3(0.0, 0.0, eps)) * 11.0) * 0.5;
        vec3 gradObj = vec3(hX - hC, hY - hC, hZ - hC) / eps;
        vec3 gradWorld = vBasisX * gradObj.x + vBasisY * gradObj.y + vBasisZ * gradObj.z;
        vec3 N = normalize(baseN - gradWorld * 0.055);

        // 5. Реальная полосатая тень, которую кольца отбрасывают на облака гиганта
        float ringShadow = 1.0;
        vec3 relP = vWorldPos - uPlanetCenter;
        float denom = dot(L, uRingNormal);
        if (abs(denom) > 0.001) {
          float tHit = -dot(relP, uRingNormal) / denom;
          if (tHit > 0.0) {
            vec3 hitPt = relP + L * tHit;
            float rHit = length(hitPt);
            if (rHit > uRingInner && rHit < uRingOuter) {
              float rt = (rHit - uRingInner) / (uRingOuter - uRingInner);
              float cassini = smoothstep(0.03, 0.085, abs(rt - 0.58));
              float bands = 0.45 + 0.45 * sin(rt * 78.0);
              float fade = smoothstep(0.0, 0.1, rt) * smoothstep(1.0, 0.85, rt);
              float ringOpacity = clamp(cassini * bands * fade, 0.0, 0.85);
              ringShadow = 1.0 - ringOpacity * 0.72;
            }
          }
        }

        // 6. Драматичный терминатор и многослойная атмосфера Rayleigh/Mie
        float ndl = dot(N, L);
        float diffuse = smoothstep(-0.06, 0.72, ndl) * ringShadow;
        float terminatorSunset = exp(-safePow((ndl + 0.02) * 5.2, 2.0)) * 0.40 * ringShadow;

        float ndv = clamp(dot(baseN, V), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 3.8);
        float horizonGlow = safePow(1.0 - ndv, 9.2);
        float sunMask = smoothstep(-0.22, 0.54, dot(baseN, L));

        vec3 atmoScatter = vec3(1.0, 0.44, 0.11) * fresnel * (0.12 + 0.68 * sunMask);
        vec3 razorRim = mix(vec3(1.0, 0.68, 0.30), vec3(0.86, 0.92, 1.0), 0.2) * horizonGlow * (0.20 + 0.58 * sunMask);
        vec3 sunsetGlow = vec3(0.88, 0.28, 0.06) * terminatorSunset;

        vec3 col = albedo * (0.008 + diffuse * 0.92) + sunsetGlow + atmoScatter + razorRim;
        col = clamp(col, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,

    // ------------------------------------------------------------------------
    // 3. АТМОСФЕРНОЕ ГАЛО ПЛАНЕТЫ
    // ------------------------------------------------------------------------
    haloVertex: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    haloFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float viewDot = clamp(-dot(N, V), 0.0, 1.0);
        float edge = safePow(1.0 - viewDot, 4.8) * smoothstep(0.0, 0.22, viewDot);
        float sunMask = smoothstep(-0.35, 0.65, dot(-N, normalize(uSunDir)));
        float alpha = clamp(edge * (0.18 + 0.92 * sunMask) * uIntensity, 0.0, 1.0);
        vec3 col = clamp(uColor * alpha * 1.45, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,

    // ------------------------------------------------------------------------
    // 4. ДАЛЬНИЕ ФОНОВЫЕ ПЛАНЕТЫ (реалистичный полумесяц)
    // ------------------------------------------------------------------------
    distantPlanetFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform vec3 uSunDir;
      uniform float uSeed;
      varying vec3 vNormalW;
      varying vec3 vPosObj;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float n = fbm3Low(vPosObj * 3.8 + vec3(uSeed));
        vec3 surf = uBaseColor * (0.55 + 0.7 * n);
        float ndl = dot(N, L);
        float diff = smoothstep(-0.12, 0.75, ndl);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float rim = safePow(1.0 - ndv, 4.0) * smoothstep(-0.25, 0.55, ndl);

        vec3 col = clamp(surf * (0.015 + diff * 0.78) + uRimColor * rim * 1.05, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,

    // ------------------------------------------------------------------------
    // 5. РЕАЛИСТИЧНЫЕ КОЛЬЦА ПЛАНЕТЫ С НАСТОЯЩЕЙ ТЕНЬЮ ОТ САМОЙ ПЛАНЕТЫ
    // ------------------------------------------------------------------------
    ringVertex: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    ringFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      uniform float uTime;
      uniform vec3 uPlanetCenter;
      uniform float uPlanetRadius;
      uniform vec3 uSunDir;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInnerRadius) / (uOuterRadius - uInnerRadius), 0.0, 1.0);
        float angle = atan(vLocalPos.y, vLocalPos.x);

        float ringlets1 = sin(t * 74.0) * 0.5 + 0.5;
        float ringlets2 = sin(t * 210.0 + 1.7) * 0.5 + 0.5;
        float ringlets3 = noise3(vec3(t * 42.0, cos(angle) * 2.5, sin(angle) * 2.5 - uTime * 0.04));

        float cassiniGap = smoothstep(0.035, 0.09, abs(t - 0.58));
        float enckeGap = smoothstep(0.012, 0.032, abs(t - 0.84));
        float edgeFade = smoothstep(0.0, 0.10, t) * smoothstep(1.0, 0.82, t);

        vec3 rel = vWorldPos - uPlanetCenter;
        vec3 L = normalize(uSunDir);
        float proj = dot(rel, L);
        float planetShadow = 1.0;
        if (proj < 0.0) {
          float perpDist = length(rel - L * proj);
          planetShadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.04, perpDist);
        }

        float density = edgeFade * cassiniGap * enckeGap *
          (0.24 + 0.36 * ringlets1 + 0.22 * ringlets2 + 0.32 * ringlets3);

        vec3 warmIce = vec3(1.0, 0.62, 0.28);
        vec3 amberDust = vec3(0.82, 0.34, 0.09);
        vec3 col = mix(warmIce, amberDust, safePow(t, 0.85)) * (0.12 + 0.88 * planetShadow);

        float sparkle = safePow(noise3(vec3(cos(angle) * 22.0, sin(angle) * 22.0, t * 55.0)), 4.5);
        col += vec3(1.0, 0.82, 0.55) * sparkle * planetShadow * 0.9;

        col = clamp(col, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, clamp(density * 0.56, 0.0, 1.0));
      }
    `,

    // ------------------------------------------------------------------------
    // 6. ГЛАВНЫЙ 3D-СПУТНИК: ЧЁТКАЯ ПОЛУПРОЗРАЧНАЯ АВАТАРКА + ВЫРВАННЫЕ КУСКИ
    // ------------------------------------------------------------------------
    moonVertex: /* glsl */ `
      ${NOISE_LIB}
      uniform float uTime;
      uniform float uHover;
      uniform float uTotalDamage;
      uniform float uFastMode;
      uniform vec4 uImpacts[4];

      varying vec3 vObjDir;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;

      void main() {
        vec3 dir = normalize(position);
        vObjDir = dir;

        float h = moonSurfaceHeight(dir);
        float disp = (h - 0.32) * 0.068;

        float dent = 0.0;
        for (int i = 0; i < 4; i++) {
          float strength = uImpacts[i].w;
          if (strength > 0.001) {
            float d = distance(dir, normalize(uImpacts[i].xyz));
            float rimPush = exp(-safePow((d - 0.52 * strength) * 7.5, 2.0)) * 0.065 * strength;
            float craterSink = exp(-d * d * 7.0) * 0.18 * strength;
            dent += rimPush - craterSink;
          }
        }

        vec3 displaced = position + normal * (disp + dent);

        mat3 modelRot = mat3(modelMatrix);
        vBasisX = normalize(modelRot * vec3(1.0, 0.0, 0.0));
        vBasisY = normalize(modelRot * vec3(0.0, 1.0, 0.0));
        vBasisZ = normalize(modelRot * vec3(0.0, 0.0, 1.0));

        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(modelRot * normal);

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    moonFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform sampler2D uAvatarTex;
      uniform float uAvatarOpacity;
      uniform float uAvatarScale;
      uniform float uAvatarAspect;
      uniform float uTime;
      uniform float uHover;
      uniform float uTotalDamage;
      uniform float uFastMode;
      uniform vec4 uImpacts[4];

      varying vec3 vObjDir;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;

      void main() {
        vec3 dir = normalize(vObjDir);

        float jaggedEdgeNoise = ridged3(dir * 5.8) * 0.16 + fbm3Low(dir * 11.0) * 0.08;
        float edgeGlow = 0.0;
        float impactInfluence = 0.0;

        for (int i = 0; i < 4; i++) {
          float strength = uImpacts[i].w;
          if (strength > 0.001) {
            float d = distance(dir, normalize(uImpacts[i].xyz));
            float biteRadius = 0.36 * strength + jaggedEdgeNoise * strength;
            if (d < biteRadius) {
              discard;
            }
            float rimHeat = smoothstep(biteRadius + 0.16, biteRadius, d) * strength;
            edgeGlow = max(edgeGlow, rimHeat);
            impactInfluence = max(impactInfluence, smoothstep(biteRadius + 0.72, biteRadius, d) * strength);
          }
        }

        vec3 V = normalize(cameraPosition - vWorldPos);

        float eps = 0.011;
        float h0 = 0.0;
        vec3 gradObj = vec3(0.0);
        if (uFastMode < 0.5) {
          h0 = moonSurfaceHeight(dir);
          float hx = moonSurfaceHeight(normalize(dir + vec3(eps, 0.0, 0.0)));
          float hy = moonSurfaceHeight(normalize(dir + vec3(0.0, eps, 0.0)));
          float hz = moonSurfaceHeight(normalize(dir + vec3(0.0, 0.0, eps)));
          gradObj = vec3(hx - h0, hy - h0, hz - h0) / eps;
        } else {
          // Облегчённый рельеф для слабых устройств (~55% экономии GPU)
          h0 = fbm3Low(dir * 2.2) * 0.55 + craterLayer(dir, 2.15) * 0.65;
          float hx = fbm3Low(normalize(dir + vec3(eps, 0.0, 0.0)) * 2.2) * 0.55;
          float hy = fbm3Low(normalize(dir + vec3(0.0, eps, 0.0)) * 2.2) * 0.55;
          float hz = fbm3Low(normalize(dir + vec3(0.0, 0.0, eps)) * 2.2) * 0.55;
          gradObj = vec3(hx - h0, hy - h0, hz - h0) / eps;
        }
        vec3 gradWorld = vBasisX * gradObj.x + vBasisY * gradObj.y + vBasisZ * gradObj.z;

        vec3 N = normalize(vNormalW - gradWorld * 0.21);

        vec3 L_planet = normalize(vec3(-1.0, 0.12, 0.44));
        vec3 L_key = normalize(vec3(0.42, 0.38, 0.84));

        float diffPlanet = safePow(max(dot(N, L_planet), 0.0), 0.85);
        float diffKey = safePow(max(dot(N, L_key), 0.0), 0.82);

        float fineGrain = fbm3(dir * 20.0);
        vec3 mariaCol = vec3(0.10, 0.11, 0.13);
        vec3 highlandCol = vec3(0.42, 0.44, 0.48);
        vec3 rockAlbedo = mix(mariaCol, highlandCol, clamp(h0 * 0.92 + fineGrain * 0.25, 0.0, 1.0));

        vec3 rockLit =
          rockAlbedo * 0.22 +
          rockAlbedo * diffKey * vec3(0.95, 0.97, 1.05) * 1.08 +
          rockAlbedo * diffPlanet * vec3(1.25, 0.56, 0.18) * 0.72;

        float frontFacing = smoothstep(-0.05, 0.24, dir.z);
        float theta = acos(clamp(dir.z, -1.0, 1.0));
        float radial = (theta / 1.18) * uAvatarScale;
        vec2 radialDir = length(dir.xy) > 0.0001 ? normalize(dir.xy) : vec2(0.0);

        vec2 sphereUv = radialDir * radial;
        if (uAvatarAspect < 1.0) {
          sphereUv.y *= uAvatarAspect;
        } else {
          sphereUv.x /= uAvatarAspect;
        }
        sphereUv += gradObj.xy * 0.009;

        vec2 texUv = sphereUv * 0.5 + 0.5;
        vec3 rawAvatar = texture2D(uAvatarTex, clamp(texUv, 0.002, 0.998)).rgb;
        vec3 liftedAvatar = pow(max(rawAvatar, vec3(0.00001)), vec3(0.84)) * 1.42;

        float circleMask = smoothstep(1.02, 0.68, radial) * frontFacing;
        float boxBounds =
          smoothstep(0.0, 0.05, texUv.x) * smoothstep(1.0, 0.95, texUv.x) *
          smoothstep(0.0, 0.05, texUv.y) * smoothstep(1.0, 0.95, texUv.y);
        float avatarMask = circleMask * boxBounds * uAvatarOpacity;

        float sphere3DShade = 0.68 + 0.44 * clamp(diffKey * 0.85 + diffPlanet * 0.35, 0.0, 1.15);
        float rockReliefOverlay = 0.84 + 0.32 * clamp(h0 + fineGrain * 0.2, 0.0, 1.0);
        vec3 avatarLit = liftedAvatar * sphere3DShade * rockReliefOverlay;

        vec3 surfaceCol = mix(rockLit, mix(rockLit, avatarLit, 0.88) + liftedAvatar * (0.14 + 0.08 * uHover), avatarMask);

        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float ndvBase = clamp(dot(normalize(vNormalW), V), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 3.4);
        float rimSharp = safePow(1.0 - ndvBase, 5.8);
        vec3 rimTint = mix(vec3(0.82, 0.88, 0.98), vec3(1.0, 0.72, 0.42), 0.22 + 0.4 * uHover);
        surfaceCol += rimTint * (fresnel * (0.28 + 0.26 * uHover) + rimSharp * (0.45 + 0.32 * uHover));

        if (uTotalDamage > 0.001 || edgeGlow > 0.001) {
          float majorCracks = ridged3(dir * 5.2);
          float microCracks = ridged3(dir * 13.5 + vec3(3.1));
          float crackMask = smoothstep(0.62 - uTotalDamage * 0.22, 0.94, majorCracks * 0.78 + microCracks * 0.32);

          float magma = clamp(crackMask * (impactInfluence * 1.35 + uTotalDamage * 0.75) + safePow(edgeGlow, 1.6) * 1.35, 0.0, 1.5);
          vec3 crimson = vec3(1.0, 0.16, 0.08);
          vec3 molten = vec3(1.0, 0.68, 0.22);
          vec3 whiteHot = vec3(1.0, 0.94, 0.78);

          vec3 glowCol = mix(crimson, molten, clamp(magma, 0.0, 1.0));
          glowCol = mix(glowCol, whiteHot, smoothstep(0.85, 1.35, magma));

          surfaceCol *= (1.0 - clamp(edgeGlow * 0.65 + crackMask * impactInfluence * 0.45, 0.0, 0.75));
          surfaceCol += glowCol * magma * 2.15;
        }

        surfaceCol = clamp(surfaceCol, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(surfaceCol, 1.0);
      }
    `,

    // ------------------------------------------------------------------------
    // 7. РАСКАЛЁННАЯ МАНТИЯ / ВНУТРЕННЕЕ ЯДРО
    // ------------------------------------------------------------------------
    moltenCoreVertex: /* glsl */ `
      ${NOISE_LIB}
      uniform float uTime;
      varying vec3 vObjDir;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(position);
        vObjDir = dir;
        float jagged = ridged3(dir * 5.5) * 0.08;
        vec3 p = position + normal * jagged;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    moltenCoreFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform float uTime;
      uniform float uHeat;
      varying vec3 vObjDir;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vObjDir);
        float flow = fbm3(dir * 5.5 + vec3(uTime * 0.22, -uTime * 0.15, 0.0));
        float crust = smoothstep(0.32, 0.72, ridged3(dir * 7.2 + vec3(flow)));

        vec3 darkBasalt = vec3(0.06, 0.025, 0.02);
        vec3 lavaRed = vec3(1.0, 0.22, 0.06);
        vec3 lavaGold = vec3(1.0, 0.72, 0.24);

        vec3 lava = mix(lavaRed, lavaGold, safePow(flow, 1.6));
        vec3 col = clamp(mix(darkBasalt, lava * (1.2 + uHeat * 1.4), crust * (0.55 + 0.45 * uHeat)), vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,

    // ------------------------------------------------------------------------
    // 8. РЕАЛИСТИЧНЫЙ ШЕЙДЕР 3D-ОСКОЛКОВ ПОСЛЕ РАЗРУШЕНИЯ (С МИКРОРЕЛЬЕФОМ)
    // ------------------------------------------------------------------------
    shardVertex: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;
      void main() {
        vLocalPos = position;
        mat3 mRot = mat3(modelMatrix);
        vBasisX = normalize(mRot * vec3(1.0, 0.0, 0.0));
        vBasisY = normalize(mRot * vec3(0.0, 1.0, 0.0));
        vBasisZ = normalize(mRot * vec3(0.0, 0.0, 1.0));

        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mRot * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    shardFragment: /* glsl */ `
      ${NOISE_LIB}
      uniform float uHeat;
      uniform float uHover;
      uniform vec3 uAccentColor;
      uniform float uSeed;
      uniform float uFastMode;

      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vBasisX;
      varying vec3 vBasisY;
      varying vec3 vBasisZ;

      void main() {
        vec3 baseN = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);

        vec3 p = vLocalPos * 2.8 + vec3(uSeed * 7.13);
        float eps = 0.014;
        float h0 = 0.0;
        vec3 gradObj = vec3(0.0);
        if (uFastMode < 0.5) {
          h0 = shardRockHeight(p);
          float hx = shardRockHeight(p + vec3(eps, 0.0, 0.0));
          float hy = shardRockHeight(p + vec3(0.0, eps, 0.0));
          float hz = shardRockHeight(p + vec3(0.0, 0.0, eps));
          gradObj = vec3(hx - h0, hy - h0, hz - h0) / eps;
        } else {
          h0 = fbm3Low(p * 1.8) * 0.65;
          float hx = fbm3Low((p + vec3(eps, 0.0, 0.0)) * 1.8) * 0.65;
          float hy = fbm3Low((p + vec3(0.0, eps, 0.0)) * 1.8) * 0.65;
          float hz = fbm3Low((p + vec3(0.0, 0.0, eps)) * 1.8) * 0.65;
          gradObj = vec3(hx - h0, hy - h0, hz - h0) / eps;
        }
        vec3 gradWorld = vBasisX * gradObj.x + vBasisY * gradObj.y + vBasisZ * gradObj.z;

        // Острые каменные гребни, кратеры и сколотые грани
        vec3 N = normalize(baseN - gradWorld * 0.34);

        float rockN = fbm3(p);
        float micro = noise3(p * 9.0);
        float veins = ridged3(p * 2.2);

        vec3 L_planet = normalize(vec3(-1.0, 0.14, 0.48));
        vec3 L_star = normalize(vec3(0.48, 0.52, 0.82));

        float dPlanet = max(dot(N, L_planet), 0.0);
        float dStar = max(dot(N, L_star), 0.0);
        vec3 H = normalize(L_star + V);
        float spec = safePow(max(dot(N, H), 0.0), 32.0) * (0.14 + 0.22 * micro);

        // Затенение глубоких трещин (ambient occlusion)
        float creviceAO = smoothstep(0.08, 0.72, h0);
        vec3 darkBasalt = vec3(0.048, 0.054, 0.068);
        vec3 lightRegolith = vec3(0.38, 0.40, 0.44);
        vec3 base = mix(darkBasalt, lightRegolith, clamp(rockN * 0.9 + h0 * 0.38 + micro * 0.16, 0.0, 1.0));

        vec3 col =
          base * (0.10 + 0.12 * creviceAO) +
          base * dStar * vec3(0.96, 0.99, 1.06) * (1.15 * (0.45 + 0.55 * creviceAO)) +
          base * dPlanet * vec3(1.22, 0.52, 0.16) * 0.82 +
          vec3(0.88, 0.92, 1.0) * spec;

        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 2.8);
        vec3 baseRim = vec3(0.76, 0.82, 0.92) * fresnel * 0.48;
        vec3 hoverRim = uAccentColor * (fresnel * 1.45 + smoothstep(0.68, 0.96, veins) * 0.55) * uHover;

        float ember = smoothstep(0.56, 0.95, veins) * uHeat;
        vec3 emberCol = mix(vec3(1.0, 0.18, 0.06), vec3(1.0, 0.68, 0.22), ember) * ember * 2.4;

        col = clamp(col + baseRim + hoverRim + emberCol, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  };
})();
