/* ==========================================================================
   VERNON — 3D Scroll-Scrubbed Storefront Hero Engine
   File: js/pages/storefront-hero.js
   Loads on: index.html only
   Reads:    [data-storefront-hero] attributes, 'vernon:themechange' event
   Provides: 60fps 90-frame light/dark entrance, smooth scroll lerp & instant tap-to-enter
   ========================================================================== */
(function () {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Starts moving immediately at millisecond 0 and glides to a soft landing
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /* --- 1. Storefront Hero Controller --- */

  class StorefrontHero {
    constructor(rootEl, options) {
      if (!rootEl) return;

      this.root = rootEl;
      this.stage = rootEl.querySelector('[data-hero-stage]');
      this.canvas = rootEl.querySelector('[data-hero-canvas]');
      if (!this.stage || !this.canvas) return;

      const userOpts = options || {};
      this.config = Object.assign({
        frameCount: Number(rootEl.dataset.frameCount) || 90,
        frameBase: rootEl.dataset.frameBase || 'assets/hero-frames/frame_',
        frameBaseDark: rootEl.dataset.frameBaseDark || 'assets/hero-frames-dark/frame_',
        frameExt: rootEl.dataset.frameExt || '.webp',
        lerpFactor: 0.14,            // Smooth medium damping during normal scrolling
        maxDpr: 2,
        cueFadeEnd: 0.16,
        revealStart: 0.78,
        revealEnd: 0.93,
        canvasExitStart: 0.92,
        preloadConcurrency: 10,
        nearEndThreshold: 0.80,      // Only gently finish gliding once user passes 80%
        desktopEnterMs: 1150,
        mobileEnterMs: 950,
        finishGlideMs: 420,
      }, userOpts);

      this.cueWrap = rootEl.querySelector('[data-hero-cue]');
      this.cueBtn = rootEl.querySelector('[data-hero-cue-btn]');
      this.skipBtn = rootEl.querySelector('[data-hero-skip]');
      this.themeBtn = rootEl.querySelector('[data-hero-theme]');
      this.progressWrap = rootEl.querySelector('[data-hero-progress]');
      this.progressBar = rootEl.querySelector('[data-hero-progress-bar]');
      this.revealEl = rootEl.querySelector('[data-hero-reveal]');

      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      this.frameSets = {
        light: this.createFrameSet(this.config.frameBase),
        dark: this.createFrameSet(this.config.frameBaseDark),
      };

      this.currentFrame = 0;
      this.targetFrame = 0;
      this.drawnFrameIdx = -1;
      this.drawnTheme = '';
      this.desiredFrameIdx = 0;
      this.cssWidth = 0;
      this.cssHeight = 0;
      this.dpr = 1;
      this.rafId = null;
      this.lastTime = 0;

      // Auto-enter & scroll-intent state (never traps upward scroll or scrollbar drag)
      this.autoScrollRafId = null;
      this.finishGlideTimer = null;
      this.lastScrollY = window.scrollY;
      this.lastInputSource = 'other';
      this.lastInputAt = 0;

      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.isReducedMotion = this.reducedMotionQuery.matches;

      this.bindEvents();
      this.init();
    }

    createFrameSet(basePath) {
      return {
        base: basePath,
        frames: new Array(this.config.frameCount).fill(null),
        loaded: new Uint8Array(this.config.frameCount),
        preloadingStarted: false,
      };
    }

    getFrameUrl(index, theme) {
      const activeTheme = theme || this.theme;
      const num = String(index + 1).padStart(3, '0');
      return this.frameSets[activeTheme].base + num + this.config.frameExt;
    }

    init() {
      const self = this;
      this.resizeCanvas();
      this.applyReducedMotionState();

      const initialTheme = this.theme;
      this.loadFrame(0, initialTheme, true).then(function () {
        self.drawNearestFrame(Math.round(self.currentFrame), true);
        if (!self.isReducedMotion) {
          self.preloadThemeFrames(initialTheme);
        }
      });

      if (!this.isReducedMotion) {
        const progress = this.getScrollProgress();
        this.targetFrame = progress * (this.config.frameCount - 1);
        this.currentFrame = this.targetFrame;
        this.updateOverlayChrome(progress);
      }
    }

    /* --- 2. Smart Progressive Preloader (Every 3rd Frame First, Then Gaps) --- */

    loadFrame(index, theme, highPriority) {
      const activeTheme = theme || this.theme;
      if (index < 0 || index >= this.config.frameCount) {
        return Promise.resolve(false);
      }

      const set = this.frameSets[activeTheme];
      if (set.frames[index]) {
        return Promise.resolve(Boolean(set.loaded[index]));
      }

      const self = this;
      return new Promise(function (resolve) {
        const imageObj = new Image();
        imageObj.decoding = 'async';
        if (highPriority && 'fetchPriority' in imageObj) {
          imageObj.fetchPriority = 'high';
        }
        set.frames[index] = imageObj;

        function onLoad() {
          set.loaded[index] = 1;
          if (activeTheme === self.theme) {
            const prevDist = self.drawnTheme === activeTheme && self.drawnFrameIdx >= 0
              ? Math.abs(self.drawnFrameIdx - self.desiredFrameIdx)
              : Infinity;
            if (Math.abs(index - self.desiredFrameIdx) < prevDist || self.drawnTheme !== activeTheme) {
              self.drawNearestFrame(self.desiredFrameIdx, true);
            }
          }
          resolve(true);
        }

        imageObj.onload = onLoad;
        imageObj.onerror = function () {
          resolve(false);
        };
        imageObj.src = self.getFrameUrl(index, activeTheme);
        if (imageObj.complete && imageObj.naturalWidth > 0) {
          onLoad();
        }
      });
    }

    preloadThemeFrames(theme) {
      const activeTheme = theme || this.theme;
      const set = this.frameSets[activeTheme];
      if (set.preloadingStarted) return;
      set.preloadingStarted = true;

      const total = this.config.frameCount;
      const queue = [];

      function add(idx) {
        if (!set.loaded[idx] && !queue.includes(idx)) {
          queue.push(idx);
        }
      }

      // Pass 1: Current frame + every 3rd frame (1, 4, 7... 90) so motion is instantly smooth
      add(0);
      add(clamp(Math.round(this.targetFrame), 0, total - 1));
      for (let i = 0; i < total; i += 3) {
        add(i);
      }
      add(total - 1);

      // Pass 2: Fill in all remaining frames in the background
      for (let i = 1; i < total; i++) {
        add(i);
      }

      const self = this;
      let cursor = 0;

      function runWorker() {
        if (self.isReducedMotion || cursor >= queue.length) return;
        const nextIdx = queue[cursor];
        cursor += 1;
        self.loadFrame(nextIdx, activeTheme, false).then(runWorker);
      }

      const workers = Math.min(this.config.preloadConcurrency, queue.length);
      for (let w = 0; w < workers; w++) {
        runWorker();
      }
    }

    /* --- 3. Retina Canvas Sizing & Cover-Fit Drawing --- */

    resizeCanvas() {
      const width = this.stage.clientWidth || window.innerWidth;
      const height = this.stage.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, this.config.maxDpr);
      if (width === this.cssWidth && height === this.cssHeight && dpr === this.dpr) return;

      this.cssWidth = width;
      this.cssHeight = height;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(width * dpr));
      this.canvas.height = Math.max(1, Math.round(height * dpr));

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
      this.drawNearestFrame(Math.round(this.currentFrame), true);
    }

    findNearestLoadedIndex(targetIdx, set) {
      if (set.loaded[targetIdx]) return targetIdx;
      for (let offset = 1; offset < this.config.frameCount; offset++) {
        if (targetIdx - offset >= 0 && set.loaded[targetIdx - offset]) return targetIdx - offset;
        if (targetIdx + offset < this.config.frameCount && set.loaded[targetIdx + offset]) return targetIdx + offset;
      }
      return -1;
    }

    drawNearestFrame(requestedIdx, force) {
      const clampedIdx = clamp(requestedIdx, 0, this.config.frameCount - 1);
      this.desiredFrameIdx = clampedIdx;

      const set = this.frameSets[this.theme];
      const bestIdx = this.findNearestLoadedIndex(clampedIdx, set);
      if (bestIdx === -1) return;
      if (!force && bestIdx === this.drawnFrameIdx && this.drawnTheme === this.theme) return;

      const imageObj = set.frames[bestIdx];
      if (!imageObj || !imageObj.naturalWidth || !this.cssWidth || !this.cssHeight) return;

      const imgAspect = imageObj.naturalWidth / imageObj.naturalHeight;
      const canvasAspect = this.cssWidth / this.cssHeight;
      const drawW = canvasAspect > imgAspect ? this.cssWidth : this.cssHeight * imgAspect;
      const drawH = canvasAspect > imgAspect ? this.cssWidth / imgAspect : this.cssHeight;
      const offsetX = (this.cssWidth - drawW) * 0.5;
      const offsetY = (this.cssHeight - drawH) * 0.5;

      this.ctx.fillStyle = this.theme === 'dark' ? '#18140F' : '#F6F6F6';
      this.ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
      this.ctx.drawImage(imageObj, offsetX, offsetY, drawW, drawH);

      if (this.drawnFrameIdx === -1) {
        this.canvas.style.backgroundImage = 'none';
      }
      this.drawnFrameIdx = bestIdx;
      this.drawnTheme = this.theme;
    }

    /* --- 4. Scroll Math, Silky Lerp & Instant Click-to-Enter --- */

    getHeroRunwayBounds() {
      const rect = this.root.getBoundingClientRect();
      const docTop = window.scrollY + rect.top;
      const stageHeight = this.stage.offsetHeight || window.innerHeight;
      const scrollable = Math.max(this.root.offsetHeight - stageHeight, 1);
      return { docTop: docTop, scrollable: scrollable };
    }

    getScrollProgress() {
      const rect = this.root.getBoundingClientRect();
      const stageHeight = this.stage.offsetHeight || window.innerHeight;
      const scrollable = Math.max(this.root.offsetHeight - stageHeight, 1);
      return clamp(-rect.top / scrollable, 0, 1);
    }

    cancelAutoEnter() {
      if (this.autoScrollRafId !== null) {
        cancelAnimationFrame(this.autoScrollRafId);
        this.autoScrollRafId = null;
      }
      clearTimeout(this.finishGlideTimer);
      this.finishGlideTimer = null;
    }

    // Instant-start (0ms delay) cinematic entrance using easeOutCubic & direct frame sync
    enterStoreSmoothly(customDurationMs) {
      const bounds = this.getHeroRunwayBounds();
      const targetY = Math.round(bounds.docTop + bounds.scrollable * 0.99);
      const startY = window.scrollY;
      const distance = targetY - startY;

      this.cancelAutoEnter();
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }

      if (distance <= 2) return;

      if (this.isReducedMotion) {
        window.scrollTo(0, targetY);
        return;
      }

      const defaultDuration = window.innerWidth <= 768
        ? this.config.mobileEnterMs
        : this.config.desktopEnterMs;
      const durationMs = customDurationMs || defaultDuration;
      const startTime = performance.now();
      const self = this;

      function animateFrame(now) {
        const elapsed = now - startTime;
        const t = clamp(elapsed / durationMs, 0, 1);
        const eased = easeOutCubic(t);
        const nextY = startY + distance * eased;

        self.lastScrollY = nextY;
        window.scrollTo(0, nextY);

        // Draw exact frame directly in sync (bypasses scroll lerp lag completely)
        const heroProgress = clamp((nextY - bounds.docTop) / bounds.scrollable, 0, 1);
        const exactFrame = heroProgress * (self.config.frameCount - 1);
        self.currentFrame = exactFrame;
        self.targetFrame = exactFrame;
        self.drawNearestFrame(Math.round(exactFrame), false);
        self.updateOverlayChrome(heroProgress);

        if (t < 1) {
          self.autoScrollRafId = requestAnimationFrame(animateFrame);
        } else {
          self.autoScrollRafId = null;
        }
      }

      // Kick off immediately on frame 0 with zero delay
      this.autoScrollRafId = requestAnimationFrame(animateFrame);
    }

    startAnimationLoop() {
      if (this.rafId !== null || this.autoScrollRafId !== null) return;
      const self = this;
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(function (now) {
        self.lerpToTargetFrame(now);
      });
    }

    // Smooth medium damping (0.14) glides through chunky mouse-wheel steps at 60fps
    lerpToTargetFrame(now) {
      if (this.isReducedMotion || this.autoScrollRafId !== null) {
        this.rafId = null;
        return;
      }

      const dt = clamp(now - this.lastTime, 4, 50);
      this.lastTime = now;
      const alpha = 1 - Math.pow(1 - this.config.lerpFactor, dt / 16.6667);
      const delta = this.targetFrame - this.currentFrame;

      this.currentFrame = Math.abs(delta) < 0.008 ? this.targetFrame : this.currentFrame + delta * alpha;

      const progress = this.currentFrame / (this.config.frameCount - 1);
      this.drawNearestFrame(Math.round(this.currentFrame), false);
      this.updateOverlayChrome(progress);

      if (Math.abs(this.targetFrame - this.currentFrame) >= 0.008) {
        const self = this;
        this.rafId = requestAnimationFrame(function (next) {
          self.lerpToTargetFrame(next);
        });
      } else {
        this.rafId = null;
      }
    }

    /* --- 5. Visual Chrome & Header State Sync --- */

    updateOverlayChrome(progress) {
      const cueFadeEnd = this.config.cueFadeEnd;
      const revealStart = this.config.revealStart;
      const revealEnd = this.config.revealEnd;
      const canvasExitStart = this.config.canvasExitStart;

      const cueOpacity = clamp(1 - progress / cueFadeEnd, 0, 1);
      const hidden = cueOpacity <= 0.005 ? 'hidden' : 'visible';
      const pointer = cueOpacity <= 0.05 ? 'none' : 'auto';

      if (this.cueWrap) {
        this.cueWrap.style.opacity = cueOpacity.toFixed(4);
        this.cueWrap.style.transform = 'translateY(' + ((1 - cueOpacity) * 16).toFixed(2) + 'px)';
        this.cueWrap.style.visibility = hidden;
      }
      if (this.cueBtn) {
        this.cueBtn.style.pointerEvents = pointer;
      }
      [this.skipBtn, this.themeBtn].forEach(function (btn) {
        if (!btn) return;
        btn.style.opacity = cueOpacity.toFixed(4);
        btn.style.visibility = hidden;
        btn.style.pointerEvents = pointer;
      });

      if (this.progressBar) {
        this.progressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
      }
      if (this.progressWrap) {
        this.progressWrap.style.opacity = (1 - smoothstep(0.88, 0.97, progress)).toFixed(4);
      }

      const exitT = progress > canvasExitStart
        ? clamp((progress - canvasExitStart) / (1 - canvasExitStart), 0, 1)
        : 0;
      this.canvas.style.opacity = (1 - exitT).toFixed(4);

      if (this.revealEl) {
        const revealT = smoothstep(revealStart, revealEnd, progress);
        this.revealEl.style.opacity = revealT.toFixed(4);
        this.revealEl.style.transform = 'translateY(' + ((1 - revealT) * 28).toFixed(2) + 'px)';
        this.revealEl.classList.toggle('is-interactive', revealT > 0.25);
        this.revealEl.setAttribute('aria-hidden', revealT <= 0.05 ? 'true' : 'false');
      }

      const nextState = progress >= 0.95 ? 'interior' : progress <= 0.08 ? 'top' : 'scrubbing';
      if (document.body.dataset.heroState !== nextState) {
        document.body.dataset.heroState = nextState;
      }
    }

    applyReducedMotionState() {
      this.root.classList.toggle('is-reduced-motion', this.isReducedMotion);
      if (this.isReducedMotion) {
        if (this.rafId !== null) cancelAnimationFrame(this.rafId);
        this.rafId = null;
        this.cancelAutoEnter();
        this.currentFrame = 0;
        this.targetFrame = 0;
        this.canvas.style.opacity = '1';
        document.body.dataset.heroState = 'top';
        if (this.frameSets[this.theme].loaded[0]) {
          this.drawNearestFrame(0, true);
        }
        return;
      }

      const progress = this.getScrollProgress();
      this.targetFrame = progress * (this.config.frameCount - 1);
      this.currentFrame = this.targetFrame;
      this.updateOverlayChrome(progress);
      this.drawNearestFrame(Math.round(this.currentFrame), true);
      if (!this.frameSets[this.theme].preloadingStarted) {
        this.preloadThemeFrames(this.theme);
      }
    }

    /* --- 6. Event Listeners (Free Manual Scroll, >80% Glide Finish & Instant Tap) --- */

    bindEvents() {
      const self = this;

      function handleScroll() {
        if (self.isReducedMotion || self.autoScrollRafId !== null) return;

        const currentY = window.scrollY;
        const deltaY = currentY - self.lastScrollY;
        self.lastScrollY = currentY;

        const progress = self.getScrollProgress();
        self.targetFrame = progress * (self.config.frameCount - 1);
        self.startAnimationLoop();

        // Never hijack upward scrolling
        if (deltaY < -1) {
          self.cancelAutoEnter();
          return;
        }

        // Only if the user already scrolled downward past 80% and pauses, gently finish entry
        const isRecentWheelOrTouch =
          (self.lastInputSource === 'wheel' || self.lastInputSource === 'touch') &&
          (performance.now() - self.lastInputAt < 500);

        if (
          deltaY > 0 &&
          isRecentWheelOrTouch &&
          progress >= self.config.nearEndThreshold &&
          progress < 0.96
        ) {
          clearTimeout(self.finishGlideTimer);
          self.finishGlideTimer = setTimeout(function () {
            const latest = self.getScrollProgress();
            if (latest >= self.config.nearEndThreshold && latest < 0.96) {
              self.enterStoreSmoothly(self.config.finishGlideMs);
            }
          }, 150);
        }
      }

      function handleResize() {
        self.resizeCanvas();
        handleScroll();
      }

      // Cancel programmatic animation immediately if user wheels, touches, or drags scrollbar
      window.addEventListener('wheel', function () {
        self.lastInputSource = 'wheel';
        self.lastInputAt = performance.now();
        self.cancelAutoEnter();
      }, { passive: true });

      window.addEventListener('touchstart', function () {
        self.lastInputSource = 'touch';
        self.lastInputAt = performance.now();
        self.cancelAutoEnter();
      }, { passive: true });

      window.addEventListener('mousedown', function () {
        self.lastInputSource = 'other';
        self.cancelAutoEnter();
      }, { passive: true });

      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('resize', handleResize, { passive: true });
      window.addEventListener('orientationchange', handleResize, { passive: true });

      // Swap light/dark 90-frame set smoothly with no flicker
      window.addEventListener('vernon:themechange', function (event) {
        const nextTheme = event && event.detail && event.detail.theme === 'dark' ? 'dark' : 'light';
        if (nextTheme === self.theme) return;

        self.theme = nextTheme;
        const targetIdx = clamp(Math.round(self.currentFrame), 0, self.config.frameCount - 1);

        if (self.frameSets[nextTheme].loaded[targetIdx]) {
          self.drawNearestFrame(targetIdx, true);
        }

        self.loadFrame(targetIdx, nextTheme, true).then(function () {
          if (self.theme !== nextTheme) return;
          self.drawNearestFrame(targetIdx, true);
          if (!self.isReducedMotion) {
            self.preloadThemeFrames(nextTheme);
          }
        });
      });

      // Instant-start click/tap handlers (ENTER button, SCROLL TO ENTER cue, storefront door canvas)
      if (this.skipBtn) {
        this.skipBtn.addEventListener('click', function () {
          self.enterStoreSmoothly();
        });
      }

      if (this.cueBtn) {
        this.cueBtn.addEventListener('click', function () {
          self.enterStoreSmoothly();
        });
      }

      this.canvas.addEventListener('click', function () {
        const progress = self.getScrollProgress();
        if (progress < 0.85) {
          self.enterStoreSmoothly();
        }
      });

      if (this.reducedMotionQuery.addEventListener) {
        this.reducedMotionQuery.addEventListener('change', function (event) {
          self.isReducedMotion = event.matches;
          self.resizeCanvas();
          self.applyReducedMotionState();
        });
      }
    }
  }

  window.StorefrontHero = StorefrontHero;

  function mountHeroes() {
    const heroElements = document.querySelectorAll('[data-storefront-hero]');
    heroElements.forEach(function (el) {
      if (!el._storefrontHero) {
        el._storefrontHero = new StorefrontHero(el);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHeroes, { once: true });
  } else {
    mountHeroes();
  }
})();
