/* First Suite — تثبيت التطبيق على الشاشة الرئيسية + تحديث الخدمة */
(function () {
  var V = 'v8-100';
  var DISMISS_KEY = 'fs.pwa.dismiss.v1';
  var DISMISS_DAYS = 30;
  var standalone = false;
  try {
    standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch (e) {}

  var deferred = null;
  var bar = null;

  function isIOS() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function isSafari() {
    var ua = navigator.userAgent || '';
    return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome|Android/.test(ua);
  }

  function recentlyDismissed() {
    try {
      var t = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return !!t && Date.now() - t < DISMISS_DAYS * 24 * 60 * 60 * 1000;
    } catch (e) {
      return false;
    }
  }

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (e) {}
    hide();
  }

  function hide() {
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    bar = null;
  }

  function el(tag, style, text) {
    var node = document.createElement(tag);
    if (style) node.setAttribute('style', style);
    if (text) node.textContent = text;
    return node;
  }

  function show(mode) {
    if (standalone || bar || recentlyDismissed()) return;

    bar = el(
      'div',
      [
        'position:fixed',
        'left:10px',
        'right:10px',
        'bottom:calc(10px + env(safe-area-inset-bottom, 0px))',
        'z-index:2147483000',
        'display:flex',
        'align-items:center',
        'gap:10px',
        'padding:12px 14px',
        'border-radius:16px',
        'background:linear-gradient(180deg,#5fa5ff,#2f6fd0)',
        'color:#fff',
        'box-shadow:0 10px 26px rgba(21,58,109,.28)',
        'direction:rtl',
        'font-family:inherit',
        'font-size:14px',
        'line-height:1.45',
      ].join(';'),
    );
    bar.setAttribute('dir', 'rtl');
    bar.setAttribute('role', 'dialog');

    var text;
    if (mode === 'ios') {
      text = isSafari()
        ? 'ثبّت التطبيق على شاشتك: اضغط زر المشاركة ⤴ تحت، وبعدين «إضافة إلى الشاشة الرئيسية».'
        : 'ثبّت التطبيق على شاشتك: افتح الصفحة في Safari الأول، وبعدين اضغط زر المشاركة ⤴ واختار «إضافة إلى الشاشة الرئيسية».';
    } else {
      text = 'ثبّت «فرست سويت» على شاشتك الرئيسية وافتحه زي أي تطبيق.';
    }

    var label = el('div', 'flex:1;min-width:0;', text);
    bar.appendChild(label);

    if (mode === 'prompt') {
      var go = el(
        'button',
        [
          'flex:0 0 auto',
          'border:0',
          'border-radius:11px',
          'background:#fff',
          'color:#2f6fd0',
          'font:inherit',
          'font-weight:700',
          'padding:9px 14px',
          'cursor:pointer',
        ].join(';'),
        'تثبيت',
      );
      go.type = 'button';
      go.addEventListener('click', function () {
        if (!deferred) return;
        var ev = deferred;
        deferred = null;
        hide();
        try {
          ev.prompt();
        } catch (e) {}
      });
      bar.appendChild(go);
    }

    var close = el(
      'button',
      [
        'flex:0 0 auto',
        'border:0',
        'background:rgba(255,255,255,.18)',
        'color:#fff',
        'font:inherit',
        'font-size:16px',
        'line-height:1',
        'width:30px',
        'height:30px',
        'border-radius:9px',
        'cursor:pointer',
      ].join(';'),
      '×',
    );
    close.type = 'button';
    close.setAttribute('aria-label', 'إخفاء');
    close.addEventListener('click', dismiss);
    bar.appendChild(close);

    document.body.appendChild(bar);
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferred = event;
    show('prompt');
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    hide();
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (e) {}
  });

  function maybeShowIOS() {
    if (standalone || !isIOS()) return;
    show('ios');
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(maybeShowIOS, 1200);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(maybeShowIOS, 1200);
    });
  }

  // تسجيل الخدمة: بتخلي التطبيق يفتح من غير نت، وبتجيب أي تحديث لوحده
  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloading) return;
      try {
        if (sessionStorage.getItem('fs.sw.reloaded') === '1') return;
        sessionStorage.setItem('fs.sw.reloaded', '1');
      } catch (e) {}
      reloading = true;
      window.location.reload();
    });
    var register = function () {
      navigator.serviceWorker.register('./sw.js?v=' + V, { scope: './' }).catch(function () {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }
})();
