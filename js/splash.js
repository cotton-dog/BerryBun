/**
 * 莓莓兔开屏动画模块（独立文件）
 * 以后想改文字、速度、停留时间，只需要改下面 CONFIG 里的数字就行！
 */
const SPLASH_CONFIG = {
  appName: '莓莓兔',
  slogan: '甜甜的每一天',
  scale: 1,
  showSlogan: true,
  speed: 0.75,        // 动画播放速度（越大越快）
  elasticity: 0.8,    // Q弹程度
  earSway: 7,         // 耳朵晃动幅度
  dropHeight: 65,     // 小草莓掉落高度
  breathAmp: 4,       // 呼吸起伏幅度
  durationMs: 3600    // 开屏总共显示多久后自动进入桌面（毫秒，3600 = 3.6秒）
};

export function initSplash() {
  const frame = document.getElementById('phoneFrame');
  if (!frame) return;

  // 创建开屏遮罩层，直接插进手机外壳里
  const overlay = document.createElement('div');
  overlay.id = 'splashOverlay';
  overlay.className = 'splash-overlay';
  overlay.innerHTML = `
    <div id="bgBloom" class="splash-bloom"></div>
    <main class="splash-main">
      <div id="iconScaleWrapper" class="splash-icon-wrap">
        <svg id="bunnySvg" viewBox="0 0 320 270" class="splash-bunny-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="strawberryGrad" x1="25%" y1="15%" x2="80%" y2="90%">
              <stop offset="0%" stop-color="#FDE1E8" />
              <stop offset="45%" stop-color="#FCD1DC" />
              <stop offset="100%" stop-color="#F6A5B8" />
            </linearGradient>
            <radialGradient id="blushGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#FFC7D6" stop-opacity="0.88" />
              <stop offset="65%" stop-color="#FFD1DC" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#FFD1DC" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="earPinkGrad" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stop-color="#FFF0F5" />
              <stop offset="55%" stop-color="#FDE4EC" />
              <stop offset="100%" stop-color="#FAD4E1" />
            </linearGradient>
            <radialGradient id="groundShadowGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#A68981" stop-opacity="0.16" />
              <stop offset="100%" stop-color="#A68981" stop-opacity="0" />
            </radialGradient>
          </defs>

          <ellipse id="groundShadow" cx="160" cy="232" rx="88" ry="12" fill="url(#groundShadowGrad)" />

          <g id="bunnyRoot">
            <g id="leftEarGroup">
              <path d="M 106 96 C 84 94, 54 142, 42 184 C 35 207, 47 224, 66 222 C 84 220, 96 196, 102 162" fill="#FFFFFF" stroke="#A68981" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M 96 122 C 81 144, 63 176, 57 198 C 54 209, 61 215, 70 212 C 80 209, 89 190, 94 166 Z" fill="url(#earPinkGrad)" />
            </g>

            <g id="rightEarGroup">
              <path d="M 214 96 C 236 94, 266 142, 278 184 C 285 207, 273 224, 254 222 C 236 220, 224 196, 218 162" fill="#FFFFFF" stroke="#A68981" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M 224 122 C 239 144, 257 176, 263 198 C 266 209, 259 215, 250 212 C 240 209, 231 190, 226 166 Z" fill="url(#earPinkGrad)" />
            </g>

            <g id="pawsGroup">
              <path d="M 105 201 C 96 206, 95 224, 111 229 C 127 234, 151 232, 154 221 C 156 213, 146 203, 132 202" fill="#FFFFFF" stroke="#A68981" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M 140 227 C 141 223, 140 220, 138 218" fill="none" stroke="#A68981" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />
              <path d="M 131 229 C 132 225, 131 222, 129 220" fill="none" stroke="#A68981" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />
              <path d="M 215 201 C 224 206, 225 224, 209 229 C 193 234, 169 232, 166 221 C 164 213, 174 203, 188 202" fill="#FFFFFF" stroke="#A68981" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M 180 227 C 179 223, 180 220, 182 218" fill="none" stroke="#A68981" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />
              <path d="M 189 229 C 188 225, 189 222, 191 220" fill="none" stroke="#A68981" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />
              <path d="M 152 224 Q 160 226 168 224" fill="none" stroke="#A68981" stroke-width="3.6" stroke-linecap="round" />
            </g>

            <g id="headGroup">
              <path d="M 160 80 C 208 80, 238 112, 238 152 C 238 188, 212 208, 160 208 C 108 208, 82 188, 82 152 C 82 112, 112 80, 160 80 Z" fill="#FFFFFF" stroke="#A68981" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" />
              <g id="leftBlush">
                <ellipse cx="108" cy="171" rx="20" ry="13" fill="url(#blushGrad)" />
                <g stroke="#F7B8C8" stroke-width="2.2" stroke-linecap="round" opacity="0.75">
                  <line x1="99" y1="168" x2="96" y2="174" />
                  <line x1="106" y1="168" x2="103" y2="174" />
                  <line x1="113" y1="168" x2="110" y2="174" />
                </g>
              </g>
              <g id="rightBlush">
                <ellipse cx="212" cy="171" rx="20" ry="13" fill="url(#blushGrad)" />
                <g stroke="#F7B8C8" stroke-width="2.2" stroke-linecap="round" opacity="0.75">
                  <line x1="207" y1="168" x2="204" y2="174" />
                  <line x1="214" y1="168" x2="211" y2="174" />
                  <line x1="221" y1="168" x2="218" y2="174" />
                </g>
              </g>
              <g id="faceFeatures">
                <g id="eyesNormal">
                  <ellipse cx="122" cy="153" rx="9.5" ry="4.4" transform="rotate(-10 122 153)" fill="#9E7E75" />
                  <ellipse cx="198" cy="153" rx="9.5" ry="4.4" transform="rotate(10 198 153)" fill="#9E7E75" />
                </g>
                <g id="eyesHappy" opacity="0">
                  <path d="M 113 155 Q 122 145 131 154" fill="none" stroke="#9E7E75" stroke-width="4.2" stroke-linecap="round" />
                  <path d="M 189 154 Q 198 145 207 155" fill="none" stroke="#9E7E75" stroke-width="4.2" stroke-linecap="round" />
                </g>
                <path d="M 155.5 154.5 C 155.5 152, 164.5 152, 164.5 154.5 C 164.5 157, 161.2 159, 160 159 C 158.8 159, 155.5 157, 155.5 154.5 Z" fill="#F7B2C4" />
                <path d="M 149 164.5 C 151 170.5, 158 170, 160 164.5 C 162 170, 169 170.5, 171 164.5" fill="none" stroke="#A68981" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
              </g>
            </g>

            <g id="strawberryGroup">
              <g transform="translate(192, 82) rotate(26)">
                <path d="M 0 -24 C 18 -24, 28 -10, 24 8 C 20 22, 8 30, 0 30 C -8 30, -20 22, -24 8 C -28 -10, -18 -24, 0 -24 Z" fill="url(#strawberryGrad)" stroke="#A68981" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
                <ellipse cx="-10" cy="-6" rx="3.2" ry="6" transform="rotate(-18 -10 -6)" fill="#FFFFFF" opacity="0.6" />
                <ellipse cx="-8" cy="10" rx="2.1" ry="3.2" transform="rotate(-10 -8 10)" fill="#FFF9FA" opacity="0.9" />
                <ellipse cx="2" cy="17" rx="2.1" ry="3.2" fill="#FFF9FA" opacity="0.9" />
                <ellipse cx="11" cy="8" rx="2.1" ry="3.2" transform="rotate(14 11 8)" fill="#FFF9FA" opacity="0.9" />
                <ellipse cx="2" cy="2" rx="2.1" ry="3.2" fill="#FFF9FA" opacity="0.9" />
                <ellipse cx="11" cy="-7" rx="2" ry="3" transform="rotate(18 11 -7)" fill="#FFF9FA" opacity="0.9" />
                <path d="M -2 -22 C -12 -24, -19 -28, -20 -20 C -14 -16, -9 -15, -5 -16 C -9 -10, -8 -4, -3 -7 C 0 -11, 2 -12, 4 -7 C 8 -4, 10 -10, 6 -16 C 11 -14, 16 -15, 20 -20 C 18 -27, 11 -24, 3 -22 L 4 -31 C 2 -33, -1 -33, -2 -31 Z" fill="#C5D8A4" stroke="#A68981" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
              </g>
            </g>

            <g id="burstEffects" opacity="0">
              <path id="burst1" d="M 0 0 C -3 -4, -8 -1, -5 3 L 0 8 L 5 3 C 8 -1, 3 -4, 0 0 Z" fill="#F8A8BC" />
              <path id="burst2" d="M 0 -7 Q 1.5 -1.5 7 0 Q 1.5 1.5 0 7 Q -1.5 1.5 -7 0 Q -1.5 -1.5 0 -7 Z" fill="#FCD37F" />
              <path id="burst3" d="M 0 -5.5 Q 1.2 -1.2 5.5 0 Q 1.2 1.2 0 5.5 Q -1.2 1.2 -5.5 0 Q -1.2 -1.2 0 -5.5 Z" fill="#F7B2C4" />
              <circle id="burst4" cx="0" cy="0" r="3.2" fill="#C5D8A4" />
            </g>
          </g>
        </svg>
      </div>

      <div id="brandTitle" class="splash-brand-title"></div>

      <div id="sloganWrapper" class="splash-slogan-wrap">
        <p id="brandSlogan" class="splash-slogan"></p>
        <div class="splash-dots">
          <span class="splash-loader-dot" style="background:#F6A5B8;"></span>
          <span class="splash-loader-dot" style="background:#FCD1DC;"></span>
          <span class="splash-loader-dot" style="background:#C5D8A4;"></span>
        </div>
      </div>
    </main>
  `;
  frame.appendChild(overlay);

  const el = {
    bgBloom: overlay.querySelector('#bgBloom'),
    iconScaleWrapper: overlay.querySelector('#iconScaleWrapper'),
    groundShadow: overlay.querySelector('#groundShadow'),
    bunnyRoot: overlay.querySelector('#bunnyRoot'),
    leftEarGroup: overlay.querySelector('#leftEarGroup'),
    rightEarGroup: overlay.querySelector('#rightEarGroup'),
    strawberryGroup: overlay.querySelector('#strawberryGroup'),
    eyesNormal: overlay.querySelector('#eyesNormal'),
    eyesHappy: overlay.querySelector('#eyesHappy'),
    leftBlush: overlay.querySelector('#leftBlush'),
    rightBlush: overlay.querySelector('#rightBlush'),
    burstEffects: overlay.querySelector('#burstEffects'),
    burst1: overlay.querySelector('#burst1'),
    burst2: overlay.querySelector('#burst2'),
    burst3: overlay.querySelector('#burst3'),
    burst4: overlay.querySelector('#burst4'),
    brandTitle: overlay.querySelector('#brandTitle'),
    brandSlogan: overlay.querySelector('#brandSlogan'),
    sloganWrapper: overlay.querySelector('#sloganWrapper'),
    loaderDots: overlay.querySelectorAll('.splash-loader-dot')
  };

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeOutBack = (t, overshoot = 1.7) => {
    const x = clamp01(t);
    return 1 + (overshoot + 1) * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
  };
  const easeOutElastic = (t, strength = 1.0) => {
    const x = clamp01(t);
    if (x === 0 || x === 1) return x;
    return 1 + Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) * 0.85 * strength;
  };
  const easeOutBounce = (t) => {
    let x = clamp01(t);
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  };

  // 逐字拆分标题
  const charElements = [];
  Array.from(SPLASH_CONFIG.appName).forEach((ch) => {
    const span = document.createElement('span');
    span.className = 'splash-brand-char';
    span.textContent = ch;
    span.style.opacity = '0';
    el.brandTitle.appendChild(span);
    charElements.push(span);
  });

  el.iconScaleWrapper.style.transform = `scale(${SPLASH_CONFIG.scale})`;
  el.brandSlogan.textContent = SPLASH_CONFIG.slogan;

  let animTime = 0;
  let lastFrameTs = null;
  let rafId = null;
  let closed = false;

  function updateTimeline(t) {
    const { elasticity: elast, earSway: earAmp, dropHeight: dropH, breathAmp } = SPLASH_CONFIG;

    const bloomP = easeOutCubic(t / 0.8);
    el.bgBloom.style.opacity = (bloomP * 0.95).toFixed(3);
    el.bgBloom.style.transform = `scale(${0.45 + bloomP * 0.7})`;

    let bunnyY = 0, bunnyScaleX = 1, bunnyScaleY = 1, bunnyOpacity = 1;
    if (t < 0.12) {
      bunnyY = 95; bunnyScaleX = 0.78; bunnyScaleY = 1.22; bunnyOpacity = 0;
    } else if (t < 1.05) {
      const p = (t - 0.12) / 0.93;
      bunnyOpacity = clamp01(p * 3.5);
      bunnyY = (1 - easeOutElastic(p, elast)) * 95;
      const sq = Math.sin(p * Math.PI * 3.0) * Math.exp(-3.4 * p) * 0.16 * elast;
      bunnyScaleX = 1 - sq; bunnyScaleY = 1 + sq;
    } else {
      const wave = Math.sin((t - 1.05) * 2.4);
      bunnyY = -wave * breathAmp;
      const breathSq = wave * 0.022 * (breathAmp / 6);
      bunnyScaleX = 1 + breathSq; bunnyScaleY = 1 - breathSq;
    }

    let sbY = 0, sbScaleX = 1, sbScaleY = 1, sbOpacity = 0, sbRot = 0;
    if (t < 0.65) {
      sbY = -dropH; sbOpacity = 0;
    } else if (t < 1.35) {
      const p = (t - 0.65) / 0.7;
      sbOpacity = clamp01(p * 4.5);
      const fall = easeOutBounce(p);
      sbY = -(1 - fall) * dropH;
      sbRot = (1 - fall) * -18;
      if (p > 0.34 && p < 0.65) {
        const imp = Math.sin(((p - 0.34) / 0.31) * Math.PI);
        sbScaleX = 1 + imp * 0.18 * elast;
        sbScaleY = 1 - imp * 0.16 * elast;
        bunnyScaleX += imp * 0.045 * elast;
        bunnyScaleY -= imp * 0.045 * elast;
        bunnyY += imp * 4 * elast;
      }
    } else {
      sbOpacity = 1;
      sbRot = Math.sin((t - 1.35) * 2.4 - 0.6) * 3.5;
    }

    el.bunnyRoot.style.opacity = bunnyOpacity.toFixed(3);
    el.bunnyRoot.setAttribute('transform', `translate(160, ${225 + bunnyY}) scale(${bunnyScaleX.toFixed(4)}, ${bunnyScaleY.toFixed(4)}) translate(-160, -225)`);

    const shadowScale = clamp01(1 - Math.abs(bunnyY) / 140) * bunnyOpacity;
    el.groundShadow.setAttribute('transform', `translate(160, 232) scale(${(0.75 + shadowScale * 0.25).toFixed(3)}, 1) translate(-160, -232)`);

    el.strawberryGroup.style.opacity = sbOpacity.toFixed(3);
    el.strawberryGroup.setAttribute('transform', `translate(192, ${95 + sbY}) rotate(${sbRot.toFixed(2)}) scale(${sbScaleX.toFixed(4)}, ${sbScaleY.toFixed(4)}) translate(-192, -95)`);

    if (t >= 0.9 && t <= 1.65) {
      const bp = (t - 0.9) / 0.75;
      const spread = easeOutCubic(bp);
      const bAlpha = bp < 0.25 ? bp / 0.25 : 1 - (bp - 0.25) / 0.75;
      el.burstEffects.style.opacity = clamp01(bAlpha).toFixed(3);
      const scaleB = 0.5 + spread * 0.75;
      el.burst1.setAttribute('transform', `translate(${224 + spread * 26}, ${64 - spread * 24}) scale(${scaleB})`);
      el.burst2.setAttribute('transform', `translate(${168 - spread * 22}, ${58 - spread * 20}) rotate(${spread * 60}) scale(${scaleB})`);
      el.burst3.setAttribute('transform', `translate(${232 + spread * 28}, ${94 - spread * 8}) rotate(${-spread * 50}) scale(${scaleB})`);
      el.burst4.setAttribute('transform', `translate(${206 + spread * 10}, ${48 - spread * 28}) scale(${scaleB})`);
    } else {
      el.burstEffects.style.opacity = '0';
    }

    let leftEarAngle = 0, rightEarAngle = 0;
    if (t < 1.3) {
      const p = clamp01((t - 0.12) / 1.18);
      const sway = Math.sin(p * Math.PI * 3.5) * Math.exp(-2.6 * p) * earAmp;
      leftEarAngle = sway; rightEarAngle = -sway;
    } else {
      const gentle = Math.sin((t - 1.3) * 2.4 - 0.7) * (earAmp * 0.28);
      let twitch = 0;
      if (t > 1.55 && t < 1.95) {
        const tp = (t - 1.55) / 0.4;
        twitch = Math.sin(tp * Math.PI * 4) * Math.sin(tp * Math.PI) * (earAmp * 0.55);
      }
      leftEarAngle = gentle + twitch; rightEarAngle = -gentle - twitch;
    }
    el.leftEarGroup.setAttribute('transform', `rotate(${leftEarAngle.toFixed(2)} 104 100)`);
    el.rightEarGroup.setAttribute('transform', `rotate(${rightEarAngle.toFixed(2)} 216 100)`);

    const isHappySquint = (t >= 1.35 && t <= 2.35) || (t >= 4.4 && t <= 5.1);
    if (isHappySquint) {
      el.eyesNormal.setAttribute('opacity', '0');
      el.eyesHappy.setAttribute('opacity', '1');
    } else {
      const isBlink = t >= 3.1 && t <= 3.24;
      el.eyesNormal.setAttribute('opacity', '1');
      el.eyesHappy.setAttribute('opacity', '0');
      if (isBlink) el.eyesNormal.setAttribute('transform', 'translate(0, 153) scale(1, 0.25) translate(0, -153)');
      else el.eyesNormal.removeAttribute('transform');
    }

    const blushPulse = isHappySquint ? 0.95 + Math.sin(t * 7) * 0.08 : 0.78 + Math.sin(t * 2.4) * 0.12;
    el.leftBlush.style.opacity = clamp01(blushPulse).toFixed(3);
    el.rightBlush.style.opacity = clamp01(blushPulse).toFixed(3);

    charElements.forEach((span, idx) => {
      const start = 1.15 + idx * 0.12;
      if (t < start) {
        span.style.opacity = '0';
        span.style.transform = 'translateY(22px) scale(0.5)';
      } else {
        const p = clamp01((t - start) / 0.58);
        const yVal = (1 - easeOutBack(p, 1.5 * elast)) * 22;
        const sVal = 0.5 + 0.5 * easeOutBack(p, 1.3 * elast);
        const idleWave = t > start + 0.58 ? Math.sin((t - start) * 2.6 - idx * 0.6) * 2.2 : 0;
        span.style.opacity = clamp01(p * 2.8).toFixed(3);
        span.style.transform = `translateY(${(yVal + idleWave).toFixed(2)}px) scale(${sVal.toFixed(3)})`;
      }
    });

    if (SPLASH_CONFIG.showSlogan) {
      const sp = clamp01((t - 1.6) / 0.5);
      el.sloganWrapper.style.opacity = easeOutCubic(sp).toFixed(3);
      el.sloganWrapper.style.transform = `translateY(${((1 - easeOutCubic(sp)) * 10).toFixed(2)}px)`;
      el.loaderDots.forEach((dot, i) => {
        const hop = Math.max(0, Math.sin(t * 4.5 - i * 0.9)) * 5;
        dot.style.transform = `translateY(${-hop.toFixed(2)}px)`;
      });
    } else {
      el.sloganWrapper.style.opacity = '0';
    }
  }

  function closeSplash() {
    if (closed) return;
    closed = true;
    overlay.classList.add('hide');
    setTimeout(() => {
      if (rafId) cancelAnimationFrame(rafId);
      overlay.remove();
    }, 500);
  }

  function loop(ts) {
    if (closed) return;
    if (lastFrameTs === null) lastFrameTs = ts;
    const rawDt = Math.min(0.05, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;
    animTime += rawDt * SPLASH_CONFIG.speed;
    updateTimeline(animTime);
    rafId = requestAnimationFrame(loop);
  }

  // 轻点屏幕可以提前跳过开屏
  overlay.addEventListener('click', closeSplash);

  // 启动动画，到点自动淡出
  rafId = requestAnimationFrame(loop);
  setTimeout(closeSplash, SPLASH_CONFIG.durationMs);
}