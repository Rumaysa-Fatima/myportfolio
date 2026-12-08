/* cursor.js — the portfolio's custom cursor and particle trail.
 * Runs only on devices with a mouse or trackpad. The trail is skipped
 * when the visitor prefers reduced motion. Needs no markup: it adds
 * its own .cursor and .cursor-dot elements.
 */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var colors = ['#B09B9B', '#A78989', '#633B48', '#5E4545', '#C49CA9'];
  var PARTICLE_GAP = 40; // ms between trail particles

  function init() {
    var cursor = document.querySelector('.cursor') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'cursor' }));
    var dot = document.querySelector('.cursor-dot') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'cursor-dot' }));
    cursor.setAttribute('aria-hidden', 'true');
    dot.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.add('has-custom-cursor');

    var mouseX = -100, mouseY = -100, cx = -100, cy = -100, dx = -100, dy = -100;
    var lastParticle = 0;

    document.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      var now = performance.now();
      if (!reduceMotion && now - lastParticle > PARTICLE_GAP) {
        lastParticle = now;
        spawn(mouseX, mouseY);
      }
    }, { passive: true });

    function spawn(x, y) {
      var p = document.createElement('div');
      var size = Math.random() * 6 + 4;
      p.className = 'trail-particle';
      p.setAttribute('aria-hidden', 'true');
      p.style.width = p.style.height = size + 'px';
      p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      p.style.left = (x + (Math.random() - 0.5) * 20) + 'px';
      p.style.top = (y + (Math.random() - 0.5) * 20) + 'px';
      document.body.appendChild(p);
      setTimeout(function () { p.remove(); }, 800);
    }

    (function frame() {
      cx += (mouseX - cx) * 0.15;
      cy += (mouseY - cy) * 0.15;
      dx += (mouseX - dx) * 0.25;
      dy += (mouseY - dy) * 0.25;
      cursor.style.left = cx + 'px';
      cursor.style.top = cy + 'px';
      dot.style.left = dx + 'px';
      dot.style.top = dy + 'px';
      requestAnimationFrame(frame);
    })();

    // Grow the ring over anything clickable (works for content added later too).
    var INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, .project-card';
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest && e.target.closest(INTERACTIVE)) {
        cursor.classList.add('is-hovering');
        dot.classList.add('is-hovering');
      }
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest && e.target.closest(INTERACTIVE) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(INTERACTIVE))) {
        cursor.classList.remove('is-hovering');
        dot.classList.remove('is-hovering');
      }
    });
    // "view →" pill: replaces the ring while the pointer is over a project card
    // (home and all projects). It rides on the ring's eased position.
    var cards = document.querySelectorAll('.project-card');
    if (cards.length) {
      var pill = document.createElement('div');
      pill.className = 'cursor-pill';
      pill.setAttribute('aria-hidden', 'true');
      pill.textContent = 'view →';
      document.body.appendChild(pill);
      (function follow() {
        pill.style.left = cx + 'px';
        pill.style.top = cy + 'px';
        requestAnimationFrame(follow);
      })();
      cards.forEach(function (card) {
        card.addEventListener('mouseenter', function () {
          pill.classList.add('is-visible');
          document.documentElement.classList.add('pill-active');
        });
        card.addEventListener('mouseleave', function () {
          pill.classList.remove('is-visible');
          document.documentElement.classList.remove('pill-active');
        });
      });
    }

    // Hide when the mouse leaves the window.
    document.addEventListener('mouseleave', function () { mouseX = mouseY = -100; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
