/* First Suite — سطر الإصدار وفحص التحديث */
(function () {
  var V = 'v8-155';
  function buildLine() {
    try {
      if (document.getElementById('fs-build-line')) return;
      var box = document.createElement('div');
      box.id = 'fs-build-line';
      box.setAttribute('dir', 'rtl');
      box.textContent = 'الإصدار ' + V;
      box.setAttribute('style', 'margin:18px auto 8px;text-align:center;font-size:11px;line-height:1.6;color:#7d8ea6;opacity:.85;direction:rtl');
      document.body.appendChild(box);
    } catch (e) {}
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(buildLine, 600);
  } else {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(buildLine, 600); });
  }
  if (!('serviceWorker' in navigator)) return;
  var last = 0;
  function check(force) {
    var now = Date.now();
    if (!force && now - last < 10 * 60 * 1000) return;
    last = now;
    navigator.serviceWorker.getRegistration().then(function (r) {
      if (!r) return;
      try { r.update(); } catch (e) {}
      if (r.waiting) { try { r.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} }
    }).catch(function () {});
  }
  window.addEventListener('load', function () { check(true); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { check(false); setTimeout(function () { check(false); }, 4000); }
  });
  window.addEventListener('online', function () { check(true); });
})();
