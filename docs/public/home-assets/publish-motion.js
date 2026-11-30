/**
 * 首页「把专业能力，发布成可信的 Skill」滚动联动补动脚本
 *
 * 离线复刻时移除了原站 SPA 脚本（否则它会重新挂载、覆盖静态快照），
 * 但这段卡片的滚动堆叠 + 左侧步骤高亮也依赖它，导致页面停在第 1 步、
 * 4 张卡片完全展开。本脚本用原生 JS 按原站 PublishSection 算法补回，
 * 不依赖任何框架，可直接离线运行。
 *
 * 原站算法（skill-hub.js 逆向）：
 *   s = clamp((200 - container.rect.top) / (324 * (n-1)), 0, 1)
 *   k = min(n-1, floor(s*(n-1) + .001))            // 当前高亮步骤
 *   for i in 卡片:
 *     pull  = Σ clamp(P-p,0,1)  (i >= p+1)          // P = s*(n-1)
 *     shade = Σ clamp(P-p,0,1)  (i <= p)
 *     y     = 364*i - (364-40)*pull
 *     gray  = max(0, round(245 - 8*shade))
 */
(function () {
  'use strict';

  var TOP = 200;          // sticky 吸顶位置
  var STEP = 364;         // 卡片初始间距 = 340(高) + 24
  var FINAL_GAP = 40;     // 堆叠后间距
  var CARD_H = 340;
  var LABELS = ['新建笔记', '整理资料', '扩展内容', '同步设备'];

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  ready(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 原站把进度绑在 sticky 容器的父级高容器上（1432px = 460 sticky + 972 行程）。
    // 用 sticky 元素本身算不出进度（吸顶后 rect.top 恒为 200），必须取外层容器。
    var sticky = document.querySelector('.sticky.top-\\[200px\\]');
    if (!sticky) return;
    var container = sticky.parentElement; // .hidden.md:block.w-full（高 1432px）

    var cards = [].slice.call(document.querySelectorAll('div.absolute.left-0.right-0.rounded-\\[12px\\]'))
      .filter(function (c) { return c.style.height === '340px' || getComputedStyle(c).height === '340px'; });
    if (!cards.length) cards = [].slice.call(container.querySelectorAll('div[style*="translateY"]'));

    var steps = LABELS.map(function (t) {
      var span = [].slice.call(document.querySelectorAll('span')).find(function (s) {
        return s.textContent.trim() === t && s.children.length === 0;
      });
      return span ? span.parentElement : null;
    }).filter(Boolean);
    if (!steps.length) return;

    var n = Math.max(cards.length, steps.length);
    var travel = (STEP - FINAL_GAP) * (n - 1); // 972
    if (travel <= 0) return;

    var ticking = false;

    function render() {
      ticking = false;
      var rect = container.getBoundingClientRect();
      // 进度用外层容器 rect，跟原站一致
      var s = clamp((TOP - rect.top) / travel, 0, 1);
      var P = s * (n - 1);
      var k = Math.min(n - 1, Math.floor(P + 0.001));

      // 左侧步骤高亮
      steps.forEach(function (row, i) {
        var dot = row.querySelector('span');
        var text = row.querySelector('span + span');
        if (i === k) {
          if (dot) dot.className = dot.className.replace(/bg-black\/15/g, 'bg-black');
          if (text) text.className = text.className.replace(/text-black\/40/g, 'font-semibold text-black');
        } else {
          if (dot) dot.className = dot.className.replace(/\bbg-black\b(?!\/)/g, 'bg-black/15');
          if (text) text.className = text.className.replace(/font-semibold text-black/g, 'text-black/40');
        }
      });

      // 右侧卡片收拢 + 底色压暗
      for (var i = 0; i < n; i++) {
        var card = cards[i];
        if (!card) continue;
        var pull = 0, shade = 0;
        for (var p = 0; p < n - 1; p++) {
          var seg = clamp(P - p, 0, 1);
          if (i >= p + 1) pull += seg;
          if (i <= p) shade += seg;
        }
        var y = STEP * i - (STEP - FINAL_GAP) * pull;
        var gray = Math.max(0, Math.round(document.documentElement.classList.contains("dark") ? 43 - 5 * shade : 245 - 8 * shade));
        card.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
        card.style.backgroundColor = 'rgb(' + gray + ',' + gray + ',' + gray + ')';
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(render);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    render(); // 首屏先按当前滚动位置算一次
  });
})();
