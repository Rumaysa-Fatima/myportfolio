/* lightbox.js — click any case study image to explore it full screen.
 *
 * Applies to every <img> inside a .figure. Opens a full-screen viewer where
 * the image can be zoomed (buttons, + / - keys, mouse wheel, pinch, double-click)
 * and dragged around. Esc or the close button returns to the page.
 * Add data-explore to a <figure> to show the "Click to explore" hint at all
 * times (use it for dense diagrams such as user flows).
 */
(function () {
  var MIN = 1, MAX = 6, STEP = 1.4;

  function init() {
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.figure img'));
    if (!imgs.length) return;

    // ---- Viewer markup ----
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Image viewer');
    dlg.innerHTML =
      '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
      '<div class="lb-bar">' +
        '<p class="lb-caption"></p>' +
        '<div class="lb-controls">' +
          '<button type="button" class="lb-btn" data-act="out" aria-label="Zoom out">−</button>' +
          '<span class="lb-zoom" aria-live="polite">100%</span>' +
          '<button type="button" class="lb-btn" data-act="in" aria-label="Zoom in">+</button>' +
          '<button type="button" class="lb-btn lb-text" data-act="reset">Fit</button>' +
          '<button type="button" class="lb-btn lb-close" data-act="close" aria-label="Close viewer">✕</button>' +
        '</div>' +
      '</div>' +
      '<p class="lb-hint">Scroll or pinch to zoom · drag to move · Esc to close</p>';
    document.body.appendChild(dlg);

    var stage = dlg.querySelector('.lb-stage');
    var big = dlg.querySelector('.lb-img');
    var caption = dlg.querySelector('.lb-caption');
    var zoomLabel = dlg.querySelector('.lb-zoom');
    var scale = 1, x = 0, y = 0, opener = null;

    function apply() {
      big.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      zoomLabel.textContent = Math.round(scale * 100) + '%';
      stage.classList.toggle('is-zoomed', scale > 1);
    }
    function clamp() {
      var r = stage.getBoundingClientRect();
      var w = big.offsetWidth * scale, h = big.offsetHeight * scale;
      var mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2);
      x = Math.min(mx, Math.max(-mx, x));
      y = Math.min(my, Math.max(-my, y));
    }
    // Zoom towards a point (cx, cy) given relative to the stage centre.
    function zoomTo(next, cx, cy) {
      next = Math.min(MAX, Math.max(MIN, next));
      cx = cx || 0; cy = cy || 0;
      var k = next / scale;
      x = cx - (cx - x) * k;
      y = cy - (cy - y) * k;
      scale = next;
      if (scale === 1) { x = 0; y = 0; }
      clamp(); apply();
    }
    function fromCentre(clientX, clientY) {
      var r = stage.getBoundingClientRect();
      return [clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2)];
    }

    function open(img) {
      opener = img;
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      var fig = img.closest('figure');
      var cap = fig && fig.querySelector('figcaption');
      caption.textContent = cap ? cap.textContent : img.alt;
      scale = 1; x = 0; y = 0; apply();
      document.documentElement.classList.add('lb-open');
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    }
    function close() {
      if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
    }
    dlg.addEventListener('close', function () {
      document.documentElement.classList.remove('lb-open');
      if (opener) opener.focus();
    });

    // ---- Make the page images openable ----
    imgs.forEach(function (img) {
      var fig = img.closest('figure');
      fig.classList.add('is-zoomable');
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Open larger view: ' + (img.alt || 'image'));
      var hint = document.createElement('span');
      hint.className = 'zoom-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '⤢ Click to explore';
      img.insertAdjacentElement('afterend', hint);
      img.addEventListener('click', function () { open(img); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); }
      });
    });

    // ---- Controls ----
    dlg.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (btn) {
        var act = btn.getAttribute('data-act');
        if (act === 'in') zoomTo(scale * STEP);
        else if (act === 'out') zoomTo(scale / STEP);
        else if (act === 'reset') zoomTo(1);
        else if (act === 'close') close();
        return;
      }
      // Click on the dark backdrop (not the image) closes when not zoomed.
      if (e.target === stage && scale === 1) close();
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(scale * STEP); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomTo(scale / STEP); }
      else if (e.key === '0') { e.preventDefault(); zoomTo(1); }
      else if (scale > 1 && /^Arrow/.test(e.key)) {
        e.preventDefault();
        var d = 60;
        if (e.key === 'ArrowLeft') x += d; if (e.key === 'ArrowRight') x -= d;
        if (e.key === 'ArrowUp') y += d; if (e.key === 'ArrowDown') y -= d;
        clamp(); apply();
      }
    });
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var c = fromCentre(e.clientX, e.clientY);
      zoomTo(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), c[0], c[1]);
    }, { passive: false });
    big.addEventListener('dblclick', function (e) {
      var c = fromCentre(e.clientX, e.clientY);
      zoomTo(scale > 1 ? 1 : 2.5, c[0], c[1]);
    });

    // ---- Drag to pan, pinch to zoom ----
    var pointers = new Map(), startDist = 0, startScale = 1, last = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.lb-bar')) return;
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        startDist = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        startScale = scale;
      }
      last = [e.clientX, e.clientY];
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        var dist = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        var c = fromCentre((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
        zoomTo(startScale * dist / startDist, c[0], c[1]);
      } else if (scale > 1 && last) {
        x += e.clientX - last[0];
        y += e.clientY - last[1];
        clamp(); apply();
        stage.classList.add('is-dragging');
      }
      last = [e.clientX, e.clientY];
    });
    function up(e) {
      pointers.delete(e.pointerId);
      if (!pointers.size) { last = null; stage.classList.remove('is-dragging'); }
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    window.addEventListener('resize', function () { if (dlg.open) { clamp(); apply(); } });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
