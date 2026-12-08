/* motion.js — one entrance animation for the whole portfolio.
 *
 * Every revealed element rises the same 16px and fades in. Elements that
 * enter the viewport together appear one after another in reading order
 * (heading, then text, then image), never by class or direction.
 *
 * What gets revealed:
 *  - Every direct child of a <section> (one unit each).
 *  - For a grid (.stats-grid, .card-grid, .meta-grid, .project-grid or any
 *    element with data-reveal-group), each of its children instead, so the
 *    cards in a row appear one by one.
 *  - Anything marked data-reveal (use for content outside a section, like
 *    the h1, subtitle or next-project card).
 *  - data-reveal="none" opts an element and everything inside it out.
 * Nothing inside an element that is already revealed is revealed again.
 *
 * Also drives the scroll progress bar (.scroll-progress) when present.
 */
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEP = 90;          // ms between items that appear together
  var MAX_DELAY = 450;    // never make anyone wait longer than this
  var GROUPS = '.stats-grid, .card-grid, .meta-grid, .project-grid, [data-reveal-group]';

  function initProgress() {
    var bar = document.querySelector('.scroll-progress');
    if (!bar) return;
    var ticking = false;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  function collectTargets() {
    var set = [];
    function add(el) {
      if (!el || el.nodeType !== 1) return;
      if (el.matches('script, style, template, br, hr.section-break, .section-break, .navbar, .scroll-progress, .cursor, .cursor-dot')) return;
      if (getComputedStyle(el).position === 'fixed') return;   // fixed chrome never animates in
      if (el.closest('[data-reveal="none"]')) return;
      if (set.indexOf(el) === -1) set.push(el);
    }

    document.querySelectorAll('[data-reveal]').forEach(add);

    document.querySelectorAll('section').forEach(function (section) {
      if (section.closest('[data-reveal="none"]')) return;
      Array.prototype.forEach.call(section.children, function (child) {
        if (child.tagName === 'SECTION') return;          // nested sections handle themselves
        if (child.matches(GROUPS)) {
          Array.prototype.forEach.call(child.children, add);
        } else {
          add(child);
        }
      });
    });

    // Drop anything that sits inside another target, so nothing animates twice.
    var targets = set.filter(function (el) {
      return !set.some(function (other) { return other !== el && other.contains(el); });
    });
    // Reading order.
    targets.sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return targets;
  }

  function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    var targets = collectTargets();
    if (!targets.length) return;

    targets.forEach(function (el) {
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    });
    document.documentElement.classList.add('motion-ready');

    var order = new Map();
    targets.forEach(function (el, i) { order.set(el, i); });

    var pending = [];
    var scheduled = false;

    function flush() {
      scheduled = false;
      pending.sort(function (a, b) { return order.get(a) - order.get(b); });
      pending.forEach(function (el, i) {
        el.style.setProperty('--reveal-delay', Math.min(i * STEP, MAX_DELAY) + 'ms');
        el.classList.add('is-revealed');
      });
      pending = [];
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        pending.push(entry.target);
      });
      if (pending.length && !scheduled) {
        scheduled = true;
        requestAnimationFrame(flush);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { observer.observe(el); });

    // After the entrance, hand the element back to its own styles so hover
    // lifts and border transitions behave exactly as the component defines.
    document.addEventListener('transitionend', function (e) {
      var el = e.target;
      if (e.propertyName === 'opacity' && el.classList && el.classList.contains('is-revealed')) {
        el.style.removeProperty('--reveal-delay');
        el.removeAttribute('data-reveal');
        el.classList.remove('is-revealed');
      }
    });

    // Anchor jumps and Ctrl+F: show everything rather than leave gaps.
    window.addEventListener('hashchange', function () { targets.forEach(function (el) { el.classList.add('is-revealed'); }); });
  }

  function init() { initProgress(); initReveal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
