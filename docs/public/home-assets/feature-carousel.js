/**
 * 首页「SkillHub 核心能力」卡片轮播补动脚本
 *
 * 离线快照移除了原站 SPA 脚本，所以三张卡片停在第 1 张展开态、左右按钮
 * 没有绑定事件、也不会自动轮播。本脚本按 skill-hub.js 逆向的 FeatureCards
 * 算法用原生 JS 补回：首屏展开、左右切换、循环克隆、自动播放、暂停恢复。
 *
 * 原站参数：
 *   cardWidth = min(634, innerWidth - 32)，step = cardWidth + 16
 *   expandedLeft = innerWidth >= 768 ? 40 : 16
 *   collapsedX = base + [24, 96, 168] * scale，collapsedY = [27, 14, 27] * scale
 *   collapsedRotate = [-4, 0, 4]，zIndex = [30, 20, 10]
 *   opening: duration 1.05s / delay .62s / ease [.16, 1, .3, 1]
 *   move:    duration 1.8s / ease [.16, 1, .3, 1]
 *   autoplay: first 4s, then 3s（展开后、未聚焦、页面可见时）
 *
 * 兼容 pages/home 原站快照和 templates/generic/home 去品牌模板。
 */
(function () {
  'use strict';

  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var OPEN_MS = 1050;
  var OPEN_DELAY = 620;
  var MOVE_MS = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1800;
  var AUTO_FIRST = 4000;
  var AUTO_NEXT = 3000;
  var COLLAPSE_X = [24, 96, 168];
  var COLLAPSE_Y = [27, 14, 27];
  var COLLAPSE_R = [-4, 0, 4];
  var Z_INDEX = [30, 20, 10];
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function metrics() {
    var P = window.innerWidth;
    var cardW = Math.min(634, P - 32);
    var scale = cardW / 634;
    var step = cardW + 16;
    var cardH = 300 * scale;
    var left = P >= 768 ? 40 : 16;
    var contentW = Math.min(822 * scale, P - 32);
    var base = Math.max(16, (P - contentW) / 2);
    return { P: P, cardW: cardW, scale: scale, step: step, cardH: cardH, left: left, base: base };
  }

  function xForSlot(slot, m) { return m.left + slot * m.step; }

  function readX(el) {
    var match = (el.style.transform || '').match(/translateX\((-?[\d.]+)px\)/);
    return match ? parseFloat(match[1]) : NaN;
  }

  function setRaw(el, x, y, rotate, duration, delay) {
    el.style.transition = duration ? 'transform ' + duration + 'ms ' + EASE : 'none';
    if (delay) el.style.transitionDelay = delay + 'ms';
    else el.style.transitionDelay = '';
    el.style.transform = 'translateX(' + x + 'px) translateY(' + (y || 0) + 'px) rotate(' + (rotate || 0) + 'deg)';
  }

  function init() {
    var section = document.querySelector('section[aria-roledescription="carousel"][data-carousel-state]');
    if (!section) return;
    var stage = section.querySelector('div.relative.w-full');
    var cards = [].slice.call(section.querySelectorAll('[data-carousel-card="original"]'));
    if (!stage || cards.length !== 3) return;

    var prevBtn = section.querySelector('button[aria-label="上一张卡片"]');
    var nextBtn = section.querySelector('button[aria-label="下一张卡片"]');
    var controlBox = prevBtn && prevBtn.parentElement;
    var live = section.querySelector('p[aria-live]');

    // 快照里可能残留一个静态 clone，位置是按抓取时视口写死的；重建时清掉。
    [].slice.call(section.querySelectorAll('[data-carousel-card="clone"]')).forEach(function (c) {
      if (c.parentNode) c.parentNode.removeChild(c);
    });

    var m = metrics();
    var slots = cards.map(function (card, i) {
      var x = readX(card);
      return isNaN(x) ? i : Math.round((x - m.left) / m.step);
    });
    var moving = false;
    var paused = false;
    var started = false;
    var autoTimer = null;
    var clones = [];

    function applyMetrics() {
      stage.style.height = (m.cardH + 76) + 'px';
      cards.forEach(function (card, i) {
        card.style.width = m.cardW + 'px';
        card.style.height = m.cardH + 'px';
        card.style.zIndex = String(Z_INDEX[i]);
        var inner = card.querySelector('div[style*="transform: scale"]');
        if (inner) inner.style.transform = 'scale(' + m.scale + ')';
      });
      if (controlBox) controlBox.style.top = (m.cardH + 24) + 'px';
    }

    function setControlsDisabled(disabled) {
      [prevBtn, nextBtn].forEach(function (btn) {
        if (!btn) return;
        btn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        btn.tabIndex = disabled ? -1 : 0;
      });
    }

    function updateLive() {
      if (!live) return;
      var active = slots.indexOf(0);
      if (active < 0) active = 0;
      var link = cards[active].querySelector('a[aria-label]');
      var label = link ? link.getAttribute('aria-label') : '卡片 ' + (active + 1);
      live.textContent = '当前卡片：' + label;
    }

    function scheduleAuto(delay) {
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      if (REDUCED || !started || paused || document.hidden || moving) return;
      autoTimer = setTimeout(function () {
        autoTimer = null;
        move(-1);
        scheduleAuto(AUTO_NEXT);
      }, delay);
    }

    function pause() {
      paused = true;
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    }

    function resume() {
      paused = false;
      scheduleAuto(AUTO_NEXT);
    }

    function nextSlot(slot, dir) {
      if (dir < 0) return slot === -1 ? 1 : slot - 1;
      return slot === 2 ? 0 : slot + 1;
    }

    function move(dir) {
      if (moving) return;
      moving = true;
      section.setAttribute('data-carousel-moving', 'true');
      setControlsDisabled(true);
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      m = metrics();
      applyMetrics();
      clones = [];

      cards.forEach(function (card, i) {
        var from = slots[i];
        var to = nextSlot(from, dir);
        var wraps = dir < 0 ? from === -1 : from === 2;

        if (wraps) {
          // 卡片从最左绕回最右（或反向）时，先在目标侧放一个视觉替身，
          // 避免原卡片跨屏飞过；动画结束后再把原卡片瞬移到目标位。
          var clone = card.cloneNode(true);
          clone.setAttribute('data-carousel-card', 'clone');
          clone.setAttribute('aria-hidden', 'true');
          clone.style.pointerEvents = 'none';
          clone.style.width = m.cardW + 'px';
          clone.style.height = m.cardH + 'px';
          clone.style.zIndex = String(Z_INDEX[i]);
          var jumpFrom = dir < 0 ? from + 3 : from - 3;
          setRaw(clone, xForSlot(jumpFrom, m), 0, 0, 0);
          stage.appendChild(clone);
          void clone.offsetWidth;
          setRaw(clone, xForSlot(to, m), 0, 0, MOVE_MS);
          clones.push({ clone: clone, card: card, to: to });
          card.style.visibility = 'hidden';
          card.style.transition = 'none';
        } else {
          setRaw(card, xForSlot(to, m), 0, 0, MOVE_MS);
        }
        slots[i] = to;
      });

      updateLive();

      setTimeout(function () {
        clones.forEach(function (item) {
          item.card.style.visibility = '';
          setRaw(item.card, xForSlot(item.to, m), 0, 0, 0);
          if (item.clone.parentNode) item.clone.parentNode.removeChild(item.clone);
        });
        clones = [];
        moving = false;
        section.setAttribute('data-carousel-moving', 'false');
        setControlsDisabled(false);
        scheduleAuto(AUTO_NEXT);
      }, MOVE_MS);
    }

    function open() {
      applyMetrics();
      if (REDUCED) {
        cards.forEach(function (card, i) {
          setRaw(card, xForSlot(slots[i], m), 0, 0, 0);
        });
        started = true;
        updateLive();
        return;
      }

      cards.forEach(function (card, i) {
        setRaw(card, m.base + COLLAPSE_X[i] * m.scale, COLLAPSE_Y[i] * m.scale, COLLAPSE_R[i], 0);
      });
      if (controlBox) {
        controlBox.style.transition = 'none';
        controlBox.style.opacity = '0';
        controlBox.style.transform = 'translateY(12px)';
      }
      void stage.offsetWidth;

      cards.forEach(function (card, i) {
        setRaw(card, xForSlot(slots[i], m), 0, 0, OPEN_MS, OPEN_DELAY);
      });
      if (controlBox) {
        setTimeout(function () {
          controlBox.style.transition = 'opacity 180ms ease, transform 180ms ease';
          controlBox.style.opacity = '1';
          controlBox.style.transform = 'translateY(0)';
        }, OPEN_DELAY + OPEN_MS * 0.72);
      }
      setTimeout(function () {
        section.setAttribute('data-carousel-state', 'expanded');
        started = true;
        updateLive();
        scheduleAuto(AUTO_FIRST);
      }, 3700);
    }

    if (prevBtn) prevBtn.addEventListener('click', function (e) { e.preventDefault(); pause(); move(1); });
    if (nextBtn) nextBtn.addEventListener('click', function (e) { e.preventDefault(); pause(); move(-1); });
    section.addEventListener('mouseenter', pause);
    section.addEventListener('mouseleave', resume);
    section.addEventListener('focusin', pause);
    section.addEventListener('focusout', function (e) {
      if (!section.contains(e.relatedTarget)) resume();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else resume();
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        m = metrics();
        applyMetrics();
        if (!moving) {
          cards.forEach(function (card, i) {
            setRaw(card, xForSlot(slots[i], m), 0, 0, 0);
          });
        }
      }, 120);
    });

    open();
  }

  ready(init);
})();
