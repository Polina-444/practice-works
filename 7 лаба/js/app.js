
(function () {
  var BREAKPOINT = 768;                       
  var header = document.querySelector('.site-header');
  var buttons = document.querySelectorAll('[data-view]');
  var toggle = document.querySelector('.menu-toggle');
  var manual = null;                         

  try {
    var saved = localStorage.getItem('booklab-view');
    if (saved === 'desktop' || saved === 'mobile') manual = saved;
  } catch (e) 

  function apply() {
    var auto = window.innerWidth <= BREAKPOINT ? 'mobile' : 'desktop';
    var mode = manual || auto;

    body.classList.toggle('view-mobile', manual === 'mobile');
    body.classList.toggle('view-desktop', manual === 'desktop');
    body.classList.toggle('is-mobile', mode === 'mobile');

    var active = manual || 'auto';
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === active));
    });

    if (mode === 'desktop') closeMenu();     
  }

  function closeMenu() {
    header.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      manual = b.dataset.view === 'auto' ? null : b.dataset.view;
      try {
        if (manual) localStorage.setItem('booklab-view', manual);
        else localStorage.removeItem('booklab-view');
      } catch (e) {}
      apply();
    });
  });

  toggle.addEventListener('click', function () {
    var open = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('.cat').forEach(function (cat) {
    cat.addEventListener('click', function (e) {
      e.preventDefault();
      document.querySelectorAll('.cat').forEach(function (c) { c.removeAttribute('aria-current'); });
      cat.setAttribute('aria-current', 'true');
    });
  });

  window.addEventListener('resize', apply);
  apply();
})();
