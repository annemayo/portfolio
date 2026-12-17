// Interactions for the portfolio. Everything degrades gracefully: without JS the page is fully visible.
(function () {
  window.__ok = true;
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }

  /* theme toggle (remembered in this browser) */
  var tbtn = $('#theme');
  function isDark() {
    var t = root.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function label() { if (tbtn) tbtn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode'); }
  if (tbtn) tbtn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    label();
  });
  label();

  /* header state and scroll progress */
  var header = $('.site-header'), bar = $('#progress'), xp = $('.xp'), ticking = false;
  function onScroll() {
    var y = window.scrollY || 0, h = document.documentElement.scrollHeight - innerHeight;
    if (header) header.classList.toggle('scrolled', y > 40);
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (xp) {
      var r = xp.getBoundingClientRect();
      var p = (innerHeight * 0.6 - r.top) / r.height;
      xp.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    spy();
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);

  /* scroll spy for the home page links */
  var links = $$('.nav-links a[data-s]');
  function spy() {
    if (!links.length) return;
    var cur = 'home', y = innerHeight * 0.35;
    links.forEach(function (a) {
      var id = a.getAttribute('data-s');
      if (id === 'home') return;
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= y) cur = id;
    });
    links.forEach(function (a) {
      if (a.getAttribute('data-s') === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  /* reveal on scroll */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* count-up numbers */
  var counters = $$('[data-count]');
  function setCount(el, v) { el.textContent = Math.round(v) + (el.getAttribute('data-suffix') || ''); }
  function run(el) {
    var end = parseFloat(el.getAttribute('data-count')), t0 = null, dur = 1400;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      setCount(el, end * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach(function (el) { setCount(el, parseFloat(el.getAttribute('data-count'))); });
  } else {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { setCount(el, 0); co.observe(el); });
  }

  /* rotating word in the hero */
  var rot = $('.rot');
  if (rot && !reduce) {
    var ws = $$('span', rot), i = 0;
    setInterval(function () {
      if (document.hidden) return;
      ws[i].classList.remove('on'); i = (i + 1) % ws.length; ws[i].classList.add('on');
    }, 2600);
  }

  /* pointer effects: stage glow, phone parallax, card spotlight, magnetic buttons */
  if (fine && !reduce) {
    $$('.stage').forEach(function (st) {
      st.addEventListener('pointermove', function (e) {
        var r = st.getBoundingClientRect();
        st.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        st.style.setProperty('--my', (e.clientY - r.top) + 'px');
        var ph = $('.phones', st);
        if (ph) {
          ph.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
          ph.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        }
      });
    });
    $$('.spot').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--x', (e.clientX - r.left) + 'px');
        c.style.setProperty('--y', (e.clientY - r.top) + 'px');
      });
    });
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* copy email */
  var toast = $('#toast');
  function say(t) {
    if (!toast) return;
    toast.textContent = t; toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      function fallback() {
        var r = document.createRange(), n = $('.mail b');
        if (n) { r.selectNodeContents(n); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        say('Press Ctrl+C to copy');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () { say('Email copied'); }, fallback);
      } else fallback();
    });
  });

  /* arrow keys scroll the screenshot galleries */
  $$('.gallery').forEach(function (g) {
    g.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var f = $('figure', g);
      g.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * (f.offsetWidth + 22), behavior: 'smooth' });
      e.preventDefault();
    });
  });

  onScroll();
})();
