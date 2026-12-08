/* toc.js — "On this page" navigation for case studies.
 *
 * Built automatically from the section eyebrows (.section-label), so a new
 * case study gets it for free. Load it BEFORE motion.js.
 *
 *  - Wide screens (1240px+): a rail fixed in the left gutter. It fades in once
 *    the reader reaches the first section and highlights the section they are
 *    in. Ends with a "Back to top" link.
 *  - Narrower screens: a static "On this page" list under the project details,
 *    plus a round back-to-top button at the bottom right after some scrolling.
 */
(function () {
  function slug(text) {
    return text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function init() {
    var labels = Array.prototype.slice.call(document.querySelectorAll('section .section-label'));
    if (labels.length < 3) return;

    var items = [];
    labels.forEach(function (label) {
      var section = label.closest('section');
      if (!section) return;
      var text = label.textContent.trim();
      if (!section.id) section.id = slug(text) || 'section-' + items.length;
      items.push({ text: text, section: section });
    });
    if (items.length < 3) return;

    function buildList(className) {
      var ol = document.createElement('ol');
      ol.className = className;
      items.forEach(function (item) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + item.section.id;
        a.textContent = item.text;
        li.appendChild(a);
        ol.appendChild(li);
      });
      return ol;
    }

    // ---- Rail (wide screens) ----
    var rail = document.createElement('nav');
    rail.className = 'toc-rail';
    rail.setAttribute('aria-label', 'On this page');
    rail.innerHTML = '<p class="toc-title">On this page</p>';
    var railList = buildList('toc-list');
    rail.appendChild(railList);
    var top = document.createElement('a');
    top.className = 'toc-top';
    top.href = '#';
    top.textContent = '↑ Back to top';
    rail.appendChild(top);
    document.body.appendChild(rail);

    // ---- Inline list (narrow screens) ----
    var inline = document.createElement('nav');
    inline.className = 'toc-inline';
    inline.setAttribute('aria-label', 'On this page');
    inline.innerHTML = '<p class="toc-title">On this page</p>';
    inline.appendChild(buildList('toc-inline-list'));
    var anchor = document.querySelector('.case-summary') || document.querySelector('.meta-grid') || items[0].section;
    if (anchor !== items[0].section) anchor.insertAdjacentElement('afterend', inline);
    else anchor.insertAdjacentElement('beforebegin', inline);

    // ---- Back-to-top button (narrow screens) ----
    var fab = document.createElement('a');
    fab.className = 'to-top';
    fab.href = '#';
    fab.setAttribute('aria-label', 'Back to top');
    fab.innerHTML = '<span aria-hidden="true">↑</span>';
    document.body.appendChild(fab);

    [top, fab].forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0 });
        var skip = document.querySelector('.back-button') || document.querySelector('h1');
        if (skip) { skip.setAttribute('tabindex', '-1'); skip.focus({ preventScroll: true }); }
      });
    });

    // ---- Scroll spy + visibility ----
    var railLinks = Array.prototype.slice.call(railList.querySelectorAll('a'));
    var current = -1;
    var ticking = false;

    function update() {
      ticking = false;
      var line = window.innerHeight * 0.3;
      var active = -1;
      items.forEach(function (item, i) {
        if (item.section.getBoundingClientRect().top <= line) active = i;
      });
      if (active !== current) {
        current = active;
        railLinks.forEach(function (a, i) {
          var on = i === active;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      }
      rail.classList.toggle('is-visible', items[0].section.getBoundingClientRect().top < window.innerHeight * 0.6);
      fab.classList.toggle('is-visible', window.scrollY > window.innerHeight * 1.2);
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
