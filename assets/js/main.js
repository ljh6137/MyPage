/* NHIL-OS v4.2 // Core UI Controller */
(function () {
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    stored = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    applyTheme(next);
    window.dispatchEvent(new CustomEvent('nhil:theme', { detail: { theme: next } }));
    return next;
  }

  applyTheme(stored || 'dark');
  window.NHIL = window.NHIL || {};
  window.NHIL.toggleTheme = toggleTheme;

  function initCore() {
    // Theme toggle buttons
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
      if (!btn) return;
      toggleTheme();
    });

    // Header elevation + scroll progress bar
    var header = document.querySelector('.site-header');
    var progressBar = document.querySelector('[data-scroll-progress]');
    function onScroll() {
      var y = window.scrollY || 0;
      if (header) header.classList.toggle('scrolled', y > 20);
      if (progressBar) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
        progressBar.style.width = pct.toFixed(2) + '%';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mobile nav drawer
    var mobileBtn = document.querySelector('[data-mobile-menu]');
    var nav = document.getElementById('site-nav');
    if (mobileBtn && nav) {
      mobileBtn.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a')) {
          nav.classList.remove('is-open');
          mobileBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Scroll reveals (reveal anything in or already scrolled past viewport)
    var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    function revealVisible() {
      var vh = window.innerHeight || 900;
      items.forEach(function (el) {
        if (el.classList.contains('in')) return;
        var rect = el.getBoundingClientRect();
        if (rect.top < vh * 1.15) {
          el.classList.add('in');
        }
      });
    }
    revealVisible();
    setTimeout(revealVisible, 250);
    window.addEventListener('scroll', revealVisible, { passive: true });
    window.addEventListener('hashchange', function () { setTimeout(revealVisible, 80); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px 8% 0px' });
      items.forEach(function (el) {
        if (!el.classList.contains('in')) io.observe(el);
      });
    } else {
      items.forEach(function (el) { el.classList.add('in'); });
    }

    // Stardate & session uptime readout in footer
    var stardateEl = document.querySelector('[data-stardate]');
    var uptimeEl = document.querySelector('[data-uptime]');
    var startTs = Date.now();
    function updateClock() {
      var now = new Date();
      if (stardateEl) {
        var startYear = new Date(now.getFullYear(), 0, 0);
        var diff = now - startYear;
        var doy = Math.floor(diff / 86400000);
        stardateEl.textContent = now.getFullYear() + '.' + String(doy).padStart(3, '0');
      }
      if (uptimeEl) {
        var s = Math.floor((Date.now() - startTs) / 1000);
        var hh = String(Math.floor(s / 3600)).padStart(2, '0');
        var mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
        var ss = String(s % 60).padStart(2, '0');
        uptimeEl.textContent = hh + ':' + mm + ':' + ss;
      }
    }
    if (stardateEl || uptimeEl) {
      updateClock();
      setInterval(updateClock, 1000);
    }

    // Transmission matrix filter (Home page)
    initTransmissionFilter();

    // Post tools (TOC, back to top, copy link)
    initPostTools();
  }

  function initTransmissionFilter() {
    var grid = document.getElementById('tx-grid');
    if (!grid) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.tx-card'));
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-filter-cat]'));
    var searchInput = document.querySelector('[data-filter-input]');
    var viewBtns = Array.prototype.slice.call(document.querySelectorAll('[data-view-mode]'));
    var emptyEl = document.getElementById('tx-empty');
    var resetBtn = document.querySelector('[data-filter-reset]');

    var state = { cat: 'ALL', query: '' };

    function applyFilter() {
      var q = state.query.trim().toLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var cat = card.getAttribute('data-cat') || '';
        var hay = (card.getAttribute('data-search') || '').toLowerCase();
        var catOk = state.cat === 'ALL' || cat === state.cat;
        var qOk = !q || hay.indexOf(q) !== -1;
        var show = catOk && qOk;
        card.hidden = !show;
        if (show) {
          card.classList.add('in');
          visible++;
        }
      });
      if (emptyEl) emptyEl.hidden = visible > 0;
    }

    function setCategory(cat) {
      state.cat = cat || 'ALL';
      pills.forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-filter-cat') === state.cat);
      });
      applyFilter();
    }

    window.NHIL.filterByCategory = function (cat) {
      setCategory(cat);
      var sec = document.getElementById('transmissions');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    pills.forEach(function (p) {
      p.addEventListener('click', function () {
        setCategory(p.getAttribute('data-filter-cat'));
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.query = searchInput.value;
        applyFilter();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.query = '';
        if (searchInput) searchInput.value = '';
        setCategory('ALL');
      });
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-view-mode');
        grid.setAttribute('data-view', mode);
        viewBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });
  }

  function initPostTools() {
    var tools = document.querySelector('[data-post-tools]');
    if (!tools) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var body = document.querySelector('.post-body');
    var headings = body ? body.querySelectorAll('h2') : [];
    var tocBtn = tools.querySelector('[data-toc-toggle]');
    var tocPanel = tools.querySelector('[data-toc-panel]');
    var tocList = tools.querySelector('[data-toc-list]');

    function closeToc() {
      if (!tocPanel || tocPanel.hasAttribute('hidden')) return;
      tocPanel.setAttribute('hidden', '');
      tocBtn.setAttribute('aria-expanded', 'false');
    }

    if (headings.length && tocList && tocBtn && tocPanel) {
      Array.prototype.forEach.call(headings, function (h, i) {
        if (!h.id) h.id = 'section-' + (i + 1);
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a);
        tocList.appendChild(li);
      });
      tocBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = tocPanel.hasAttribute('hidden');
        if (open) tocPanel.removeAttribute('hidden');
        else tocPanel.setAttribute('hidden', '');
        tocBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      tocPanel.addEventListener('click', function (e) { e.stopPropagation(); });
      tocList.addEventListener('click', closeToc);
      document.addEventListener('click', closeToc);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeToc();
      });
    } else if (tocBtn) {
      tocBtn.setAttribute('hidden', '');
    }

    var topBtn = tools.querySelector('[data-to-top]');
    if (topBtn) {
      function onToolsScroll() {
        topBtn.classList.toggle('is-hidden', window.scrollY < window.innerHeight * 0.5);
      }
      window.addEventListener('scroll', onToolsScroll, { passive: true });
      onToolsScroll();
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    }

    var copyBtn = tools.querySelector('[data-copy-link]');
    if (copyBtn) {
      var toast = copyBtn.querySelector('[data-copy-label]');
      function flash() {
        if (!toast) return;
        toast.removeAttribute('hidden');
        setTimeout(function () { toast.setAttribute('hidden', ''); }, 1500);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = window.location.href;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); flash(); } catch (err) {}
        document.body.removeChild(ta);
      }
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).then(flash, fallback);
        } else {
          fallback();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCore);
  } else {
    initCore();
  }
})();

// ============ LAB: visitor footprint + NHIL easter egg ============
(function () {
  'use strict';

  var KEY = 'nhil.visited';

  function readVisited() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function writeVisited(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  // record opened transmissions (local-only, never uploaded)
  function recordVisit() {
    try {
      if (document.body && document.body.getAttribute('data-page-layout') === 'post' && location.pathname) {
        var list = readVisited();
        if (list.indexOf(location.pathname) === -1) {
          list.push(location.pathname);
          writeVisited(list);
        }
      }
    } catch (e) {}
  }
  if (document.body) {
    recordVisit();
  } else {
    document.addEventListener('DOMContentLoaded', recordVisit);
  }

  function toast(msg) {
    if (!document.body) return;
    var el = document.createElement('div');
    el.className = 'nhil-toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2400);
  }

  // easter egg: type N-H-I-L anywhere (outside inputs) -> warp pulse
  var buf = '';
  window.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (!e.key || e.key.length !== 1) return;
    buf = (buf + e.key.toUpperCase()).slice(-4);
    if (buf === 'NHIL') {
      buf = '';
      if (window.NHIL && typeof window.NHIL.triggerWarp === 'function') {
        window.NHIL.triggerWarp();
        toast('WARP PULSE ENGAGED // NHIL 授权已确认');
      } else {
        toast('NHIL // SIGNAL RECEIVED');
      }
    }
  });
})();