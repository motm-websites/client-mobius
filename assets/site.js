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
    document.querySelectorAll('.site-header a[href], .mobile-menu a[href], .site-footer a[href]').forEach(function (a) {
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
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(null); });

    // Mobile menu: full-screen dialog rendered at body level (outside .site-header, whose
    // backdrop-filter would otherwise become the containing block of a position:fixed panel)
    var toggle = document.querySelector('.menu-toggle');
    var menu = document.getElementById('mobile-nav');
    var menuOpen = false, hideTimer = null;
    var motionOff = window.matchMedia('(prefers-reduced-motion: reduce)');
    function focusables() {
      return Array.prototype.slice.call(menu.querySelectorAll('a[href], button:not([disabled])'))
        .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
    }
    function setMenu(open, restoreFocus) {
      if (!menu || !toggle || open === menuOpen) return;
      menuOpen = open;
      clearTimeout(hideTimer);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      doc.classList.toggle('menu-locked', open);
      if (open) {
        menu.hidden = false;
        void menu.offsetWidth;                       // start the 250ms transition from the hidden state
        menu.classList.add('is-open');
        var first = menu.querySelector('.mm-close'); if (first) first.focus();
      } else {
        menu.classList.remove('is-open');
        var finish = function () { if (!menuOpen) menu.hidden = true; };
        if (motionOff.matches) finish(); else hideTimer = setTimeout(finish, 260);
        if (restoreFocus !== false) toggle.focus();
      }
    }
    if (toggle && menu) {
      toggle.addEventListener('click', function () { setMenu(!menuOpen); });
      menu.querySelector('.mm-close').addEventListener('click', function () { setMenu(false); });
      // links close the menu (navigation continues; scroll lock is released first so /#engage can scroll)
      menu.querySelectorAll('a[href]').forEach(function (a) { a.addEventListener('click', function () { setMenu(false, false); }); });
      var acc = menu.querySelector('.mm-acc'), sub = document.getElementById('mm-solutions');
      if (acc && sub) acc.addEventListener('click', function () {
        var open = acc.getAttribute('aria-expanded') !== 'true';
        acc.setAttribute('aria-expanded', open ? 'true' : 'false');
        sub.hidden = !open;
      });
      document.addEventListener('keydown', function (e) {
        if (!menuOpen) return;
        if (e.key === 'Escape') { e.preventDefault(); setMenu(false); return; }
        if (e.key === 'Tab') {                       // keep focus inside the dialog
          var f = focusables(); if (!f.length) return;
          var i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
      var mqDesktop = window.matchMedia('(min-width: 1024px)');
      var onDesktop = function () { if (mqDesktop.matches) setMenu(false, false); };
      if (mqDesktop.addEventListener) mqDesktop.addEventListener('change', onDesktop); else if (mqDesktop.addListener) mqDesktop.addListener(onDesktop);
    }

    // Inner page header: slight parallax on the image (off for reduced motion and small screens)
    var plx = document.querySelector('.page-header .ph-parallax');
    if (plx && !motionOff.matches) {
      var ticking = false;
      var movePlx = function () {
        ticking = false;
        if (window.innerWidth < 768 || window.scrollY > 900) { plx.style.transform = ''; return; }
        plx.style.transform = 'translate3d(0,' + (window.scrollY * 0.08).toFixed(1) + 'px,0)';
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(movePlx); } }, { passive: true });
    }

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
