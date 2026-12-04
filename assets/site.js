/* MOBIUS+ site behaviour: header, mega menu, mobile menu, reveal, read-more */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  function ready(fn) {
    if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var header = document.querySelector('.site-header');

    // Theme: light by default; dark only after the visitor chooses it (saved in localStorage)
    function currentTheme() { return doc.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
    function applyTheme(theme) {
      if (theme === 'dark') doc.setAttribute('data-theme', 'dark'); else doc.removeAttribute('data-theme');
      var dark = theme === 'dark';
      document.querySelectorAll('.theme-toggle').forEach(function (b) {
        b.setAttribute('aria-pressed', dark ? 'true' : 'false');
        b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        var l = b.querySelector('.tt-label');
        if (l) l.textContent = dark ? 'Light theme' : 'Dark theme';
      });
    }
    applyTheme(currentTheme());
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('mobius-theme', next); } catch (e) {}
      });
    });

    // Header background on scroll
    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 12); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Active link
    var path = window.location.pathname.replace(/\/$/, '') || '/';
    document.querySelectorAll('.site-header a[href], .site-footer a[href]').forEach(function (a) {
      var href = (a.getAttribute('href') || '').replace(/\/$/, '') || '/';
      if (href === path) { a.classList.add('is-active'); a.setAttribute('aria-current', 'page'); }
    });

    // Desktop mega menus
    var items = Array.prototype.slice.call(document.querySelectorAll('.nav-item'));
    function closeAll(except) {
      items.forEach(function (li) {
        if (li === except) return;
        li.classList.remove('is-open');
        var b = li.querySelector('button.nav-trigger');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
    items.forEach(function (li) {
      var btn = li.querySelector('button.nav-trigger');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !li.classList.contains('is-open');
        closeAll(li);
        li.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      var t;
      li.addEventListener('mouseenter', function () {
        if (!window.matchMedia('(hover: hover)').matches) return;
        clearTimeout(t); closeAll(li); li.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      });
      li.addEventListener('mouseleave', function () {
        if (!window.matchMedia('(hover: hover)').matches) return;
        t = setTimeout(function () { li.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }, 120);
      });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.nav-item')) closeAll(null); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAll(null);
        if (header && header.classList.contains('menu-open')) toggleMenu(false);
      }
    });

    // Mobile menu
    var toggle = document.querySelector('.menu-toggle');
    function toggleMenu(force) {
      if (!header || !toggle) return;
      var open = typeof force === 'boolean' ? force : !header.classList.contains('menu-open');
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('no-scroll', open);
    }
    if (toggle) toggle.addEventListener('click', function () { toggleMenu(); });
    document.querySelectorAll('.mobile-nav a').forEach(function (a) { a.addEventListener('click', function () { toggleMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080) toggleMenu(false); });

    // Read more (text stays in the DOM; only display is toggled)
    document.querySelectorAll('[data-readmore]').forEach(function (card) {
      var btn = card.querySelector('.readmore');
      if (!btn) return;
      card.classList.add('is-collapsed');
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var collapsed = card.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        btn.querySelector('.lbl').textContent = collapsed ? 'Read more' : 'Show less';
      });
    });

    // Scroll reveal
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
      els.forEach(function (el, i) {
        el.style.transitionDelay = ((i % 4) * 60) + 'ms';
        io.observe(el);
      });
    }

    // Homepage 07: qualitative operating-profile selector (all panel text stays in the DOM)
    document.querySelectorAll('[data-interact]').forEach(function (box) {
      var btns = Array.prototype.slice.call(box.querySelectorAll('.profile-btn'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          btns.forEach(function (o) {
            var on = o === b;
            o.setAttribute('aria-pressed', on ? 'true' : 'false');
            var panel = document.getElementById(o.getAttribute('aria-controls'));
            if (panel) panel.classList.toggle('is-active', on);
          });
        });
      });
    });

    // FAQ accordion (first item open; button + aria-expanded; CSS animates the height)
    document.querySelectorAll('[data-faq] .faq-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        var open = !item.classList.contains('is-open');
        item.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    // Footer columns: collapsible on mobile, always open on wider screens
    var footerCols = Array.prototype.slice.call(document.querySelectorAll('.footer-col'));
    var mqFooter = window.matchMedia('(max-width: 700px)');
    function syncFooter() { footerCols.forEach(function (d) { d.open = !mqFooter.matches; }); }
    if (footerCols.length) {
      syncFooter();
      if (mqFooter.addEventListener) mqFooter.addEventListener('change', syncFooter); else if (mqFooter.addListener) mqFooter.addListener(syncFooter);
      footerCols.forEach(function (d) {
        d.querySelector('summary').addEventListener('click', function (e) { if (!mqFooter.matches) e.preventDefault(); });
      });
    }
  });
})();
