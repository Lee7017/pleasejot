/**
 * 首页逐字落下 / 副标题逐字滑入补动脚本
 *
 * 离线快照移除了原站 SPA 脚本，而 h1 / 副标题的逐字动画由 Framer Motion
 * 的 GradualSpacing 组件在运行时驱动；抓到的 HTML 只保留了动画结束态
 * （opacity:1、transform:none、filter:blur(0px)），所以重新打开不会动。
 *
 * 本脚本按 skill-hub.js 逆向出的原参数用原生 JS + CSS keyframes 补回：
 *   标题三块：duration .5s / delayMultiple .03s / initialDelay 100 / 430 / 700ms
 *             hidden { opacity:0; y:24; blur(10px) }
 *   眼睛 SVG：duration .5s / delay .65s，沿用同一 hidden 状态
 *   副标题：  duration .4s / delayMultiple .02s / initialDelay 700ms
 *             hidden { opacity:0; x:20 }
 *   缓动：    cubic-bezier(.16, 1, .3, 1)
 *
 * 识别方式按 DOM 结构（h1 内带 aria-label 的 span 容器），不按具体文案，
 * 这样 pages/home 原站快照和 templates/generic/home 去品牌模板都能用。
 */
(function () {
  'use strict';

  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var STYLE_ID = 'gs-gradual-spacing-style';

  var CSS = [
    '@keyframes gs-char-drop {',
    '  from { opacity: 0; transform: translateY(24px); filter: blur(10px); }',
    '  to   { opacity: 1; transform: translateY(0);    filter: blur(0px); }',
    '}',
    '@keyframes gs-char-slide {',
    '  from { opacity: 0; transform: translateX(20px); }',
    '  to   { opacity: 1; transform: translateX(0); }',
    '}',
    '.gs-char {',
    '  animation-timing-function: ' + EASE + ';',
    '  animation-fill-mode: both;',
    '  will-change: transform, opacity, filter;',
    '}',
    '@media (prefers-reduced-motion: reduce) {',
    '  .gs-char { animation: none !important; opacity: 1 !important; transform: none !important; filter: none !important; }',
    '}'
  ].join('\n');

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function apply(el, delay, duration, kind) {
    if (!el || el.classList.contains('gs-char')) return;
    el.classList.add('gs-char');
    el.style.animationName = kind === 'drop' ? 'gs-char-drop' : 'gs-char-slide';
    el.style.animationDuration = duration + 'ms';
    el.style.animationDelay = delay + 'ms';
    el.style.animationTimingFunction = EASE;
    el.style.animationFillMode = 'both';
  }

  function charChildren(box) {
    return [].slice.call(box.children).filter(function (ch) {
      return ch.getAttribute && ch.getAttribute('aria-hidden') === 'true' && ch.hasAttribute('style');
    });
  }

  function animateGroup(box, initialDelay, delayMultiple, duration, kind) {
    if (!box) return;
    charChildren(box).forEach(function (ch, i) {
      apply(ch, initialDelay + i * delayMultiple, duration, kind);
    });
  }

  function run() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    injectStyle();

    // 标题三块的 initialDelay 依次为 100 / 430 / 700ms。
    // 按 DOM 顺序识别，不写死品牌文案，去品牌模板同样生效。
    var titleStarts = [100, 430, 700];
    // skillpay 的 h1 本身没有 aria-label，逐字块在 h1 内两层 span 上；
    // 外层 span 没有带 style 的子字节点，会被 charChildren 过滤掉。
    var titleGroups = [].slice.call(document.querySelectorAll('h1 span[aria-label]'))
      .filter(function (box) { return charChildren(box).length > 0; });
    titleGroups.forEach(function (box, i) {
      animateGroup(box, titleStarts[Math.min(i, titleStarts.length - 1)], 30, 500, 'drop');
    });

    var subGroups = [].slice.call(document.querySelectorAll('div.mt-5 > span[aria-label]'))
      .filter(function (box) { return charChildren(box).length > 0; });
    subGroups.forEach(function (box) {
      animateGroup(box, 700, 20, 400, 'slide');
    });

    var eye = document.querySelector('h1[aria-label] span[aria-hidden="true"][class*="-left-2"][style]');
    apply(eye, 650, 500, 'drop');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
