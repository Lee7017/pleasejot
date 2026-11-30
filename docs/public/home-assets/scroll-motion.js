/**
 * 全站滚动动效补动脚本
 *
 * 离线快照移除了 Framer Motion 运行时。原站这些动画最终态被写成了
 * `opacity:1; transform:none; filter:blur(0px)` 之类的 inline style，
 * 页面打开时直接可见，但不再随滚动揭示 / 数字递增 / 视差移动。
 * 本脚本用 IntersectionObserver + rAF 按原站参数补回，零依赖。
 *
 * 覆盖：
 *   1. A2AReveal：opacity 0→1、y 24→0、blur 10→0，duration .7s
 *   2. fadeUp：opacity 0→1、y 36→0，duration 按原 transition（.75/.8/.9s）
 *   3. ContestReveal：opacity 0→1、y 20→0，duration 550ms
 *   4. StatsSection / ContestStats 数字递增
 *   5. ContestParallax 图片视差（amount 16）
 *
 * 明确排除：逐字 span、核心能力轮播、发布区 sticky 堆叠、hover 灰度切换图
 * 和折叠面板；这些由各自的补动脚本或 CSS 负责。
 */
(function () {
  'use strict';

  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function firstTime(value) {
    if (!value) return 0;
    var first = String(value).split(',')[0].trim();
    var n = parseFloat(first) || 0;
    return /ms$/.test(first) ? n : n * 1000;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function excluded(el) {
    if (!el || !el.getAttribute) return true;
    var st = el.getAttribute('style') || '';
    if (el.classList && el.classList.contains('gs-char')) return true;
    if (/grayscale|0\.15s/.test(st)) return true;      // hover 灰度切换图
    if (/grid-template-rows:\s*0fr/.test(st)) return true; // 折叠面板
    if (el.closest && el.closest('section[aria-roledescription="carousel"]')) return true;
    if (el.closest && el.closest('[class*="sticky"]')) return true; // 发布区堆叠
    return false;
  }

  function isReveal(el) {
    var st = el.getAttribute('style') || '';
    return /opacity:\s*1/.test(st) && /transform:\s*none/.test(st) && !excluded(el);
  }

  function variantFor(el) {
    var st = el.getAttribute('style') || '';
    var cs = window.getComputedStyle(el);
    var dur = firstTime(cs.transitionDuration);
    var delay = firstTime(cs.transitionDelay);

    if (/filter:\s*blur\(0px\)/.test(st)) {
      return { y: 24, blur: 10, dur: dur || 700, delay: delay };
    }
    if (/filter:\s*none/.test(st)) {
      return { y: 24, blur: 0, dur: dur || 700, delay: delay };
    }
    if (/550ms/.test(st)) {
      return { y: 20, blur: 0, dur: 550, delay: delay };
    }
    if (!dur) {
      return { y: 24, blur: 0, dur: 550, delay: 0 };
    }
    return { y: dur <= 750 ? 36 : 24, blur: 0, dur: dur, delay: delay };
  }

  function restoreReveals() {
    var items = [].slice.call(document.querySelectorAll('body *'))
      .filter(isReveal)
      .map(function (el) {
        var v = variantFor(el);
        el.setAttribute('data-sr-motion', 'reveal');
        el.style.transition = 'none';
        el.style.opacity = '0';
        el.style.transform = 'translateY(' + v.y + 'px)';
        if (v.blur) el.style.filter = 'blur(' + v.blur + 'px)';
        // 响应式隐藏分支（md:hidden / lg:hidden）当前尺寸下宽高为 0，
        // IntersectionObserver 永远不会触发；直接放到最终态，避免换尺寸后仍隐藏。
        var rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          show(el, v);
          return null;
        }
        return { el: el, v: v };
      })
      .filter(Boolean);

    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (it) { show(it.el, it.v); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var it = items.filter(function (x) { return x.el === entry.target; })[0];
        if (it) show(it.el, it.v);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

    items.forEach(function (it) { io.observe(it.el); });
  }

  function show(el, v) {
    var parts = [
      'opacity ' + v.dur + 'ms ' + EASE + ' ' + v.delay + 'ms',
      'transform ' + v.dur + 'ms ' + EASE + ' ' + v.delay + 'ms'
    ];
    if (v.blur) parts.push('filter ' + v.dur + 'ms ' + EASE + ' ' + v.delay + 'ms');
    el.style.transition = parts.join(', ');
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    if (v.blur) el.style.filter = 'blur(0px)';
  }

  function animateNumber(el, target, duration, power) {
    var start = performance.now();
    var decimals = /^\d+\.\d+$/.test(String(target)) ? 1 : 0;
    function tick(now) {
      var p = clamp((now - start) / duration, 0, 1);
      var eased = 1 - Math.pow(1 - p, power);
      var value = target * eased;
      el.textContent = decimals ? value.toFixed(decimals) : String(Math.round(value));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = decimals ? target.toFixed(decimals) : String(target);
    }
    requestAnimationFrame(tick);
  }

  function restoreCounters() {
    var groups = [];

    [].slice.call(document.querySelectorAll('[style*="0.8s"] .tabular-nums, [style*="0.9s"] .tabular-nums')).forEach(function (el) {
      var match = (el.textContent || '').trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
      if (!match || Number(match[1]) <= 0) return;
      groups.push({ el: el, target: Number(match[1]), suffix: match[2], dur: 2000, power: 4 });
    });

    var contest = document.querySelector('section[aria-label="大赛数据"]');
    if (contest) {
      [].slice.call(contest.querySelectorAll('.tabular-nums')).forEach(function (el) {
        var card = el.closest('div[class*="min-h-"]');
        if (!card || !/已投稿|参与创作者|参与学校/.test(card.textContent || '')) return;
        var target = Number((el.textContent || '').trim());
        if (!target || isNaN(target)) return;
        groups.push({ el: el, target: target, suffix: '', dur: 1400, power: 3 });
      });
    }

    if (!groups.length) return;
    var seen = [];
    groups.forEach(function (g) {
      if (seen.indexOf(g.el) >= 0) return;
      seen.push(g.el);
      g.el.setAttribute('data-sr-motion', 'counter');
      var raw = g.el.textContent;
      g.el.textContent = '0' + (g.suffix ? ' ' + g.suffix : '');
      var fired = false;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting || fired) return;
        fired = true;
        io.disconnect();
        animateNumber(g.el, g.target, g.dur, g.power);
        if (g.suffix) {
          // 数字动画结束后补回单位；动画中用纯数字，避免频繁重排。
          setTimeout(function () {
            g.el.textContent = String(g.target) + ' ' + g.suffix;
          }, g.dur + 40);
        }
      }, { threshold: 0.1 });
      io.observe(g.el);
      void raw;
    });
  }

  function restoreParallax() {
    var layers = [].slice.call(document.querySelectorAll('div[class*="-inset-y-6"][style*="translateY"]'));
    if (!layers.length || REDUCED) return;
    var ticking = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      layers.forEach(function (el) {
        if (!el.getAttribute('data-sr-motion')) el.setAttribute('data-sr-motion', 'parallax');
        var rect = el.getBoundingClientRect();
        var progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        var y = 16 * (1 - 2 * progress);
        el.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
      });
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function init() {
    if (REDUCED) return;
    // 先登记数字节点：restoreReveals() 会改写父元素的 transition，
    // 之后再按 `0.8s` 选择器就找不到了。
    restoreCounters();
    restoreReveals();
    restoreParallax();
  }

  ready(init);
})();
