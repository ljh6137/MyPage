(function () {
  var root = document.documentElement;

  // theme: stored choice > system preference (apply ASAP to avoid flash)
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}
  function apply(theme) { root.setAttribute('data-theme', theme); }
  apply(stored || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  if (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').addEventListener) {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (!stored) apply(e.matches ? 'dark' : 'light');
    });
  }

  function init() {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
      if (!btn) return;
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      stored = next;
      try { localStorage.setItem('theme', next); } catch (err) {}
      apply(next);
    });

    // header elevation on scroll
    var header = document.querySelector('.site-header');
    function onScroll() {
      if (header) header.classList.toggle('scrolled', window.scrollY > 24);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // scroll reveals
    var items = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(function (el) { io.observe(el); });
    } else {
      items.forEach(function (el) { el.classList.add('in'); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
// ---- article tools: floor guide / top / copy link ----
(function () {
  function initTools() {
    var tools = document.querySelector('[data-post-tools]');
    if (!tools) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Floor guide: build TOC from h2s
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
        if (open) tocPanel.removeAttribute('hidden'); else tocPanel.setAttribute('hidden', '');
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

    // Back to top
    var topBtn = tools.querySelector('[data-to-top]');
    if (topBtn) {
      function onToolsScroll() {
        topBtn.classList.toggle('is-hidden', window.scrollY < window.innerHeight * 0.6);
      }
      window.addEventListener('scroll', onToolsScroll, { passive: true });
      onToolsScroll();
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    }

    // Copy link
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
    document.addEventListener('DOMContentLoaded', initTools);
  } else {
    initTools();
  }
})();