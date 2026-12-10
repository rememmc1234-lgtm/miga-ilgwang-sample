/* 미가 기장일광본점 · sample site scripts */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- hours (Asia/Seoul) ---------------- */
  var HOURS = {
    0: { open: '11:00', close: '21:00', lo: '19:50', break: null, label: '일' },
    1: null,
    2: { open: '11:00', close: '21:30', lo: '20:20', break: ['15:00', '16:30'], label: '화' },
    3: { open: '11:00', close: '21:30', lo: '20:20', break: ['15:00', '16:30'], label: '수' },
    4: { open: '11:00', close: '21:30', lo: '20:20', break: ['15:00', '16:30'], label: '목' },
    5: { open: '11:00', close: '21:30', lo: '20:20', break: ['15:00', '16:30'], label: '금' },
    6: { open: '11:00', close: '21:30', lo: '20:20', break: null, label: '토' }
  };

  function seoulNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var out = {};
      parts.forEach(function (p) { out[p.type] = p.value; });
      var h = parseInt(out.hour, 10) % 24;
      return { day: map[out.weekday], mins: h * 60 + parseInt(out.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function toMins(t) {
    var a = t.split(':');
    return parseInt(a[0], 10) * 60 + parseInt(a[1], 10);
  }

  function statusNow() {
    var now = seoulNow();
    var today = HOURS[now.day];
    var m = now.mins;
    if (!today) return { state: 'closed', text: '월요일 정기휴무' };
    var open = toMins(today.open), close = toMins(today.close), lo = toMins(today.lo);
    if (m < open) return { state: 'soon', text: '오늘 ' + today.open + ' 오픈' };
    if (m >= close) return { state: 'closed', text: '오늘 영업 종료 · ' + today.close };
    if (today.break && m >= toMins(today.break[0]) && m < toMins(today.break[1])) {
      return { state: 'break', text: '브레이크타임 · ' + today.break[1] + ' 오픈' };
    }
    if (m >= lo) return { state: 'soon', text: '라스트오더 지남 · ' + today.close + ' 종료' };
    return { state: 'open', text: '영업 중 · ' + today.lo + ' 라스트오더' };
  }

  function paintStatus() {
    var s = statusNow();
    $$('[data-open-status]').forEach(function (el) {
      el.hidden = false;
      el.setAttribute('data-state', s.state);
      var t = $('.status-chip__text', el);
      if (t) t.textContent = s.text;
    });
    $$('[data-open-text]').forEach(function (el) { el.textContent = s.text; });
    var dot = $('[data-open-dot]');
    if (dot) {
      dot.style.background = s.state === 'open' ? '#59a05f'
        : s.state === 'break' ? '#c9a227'
        : s.state === 'soon' ? '#cf5f2c' : '#8a8178';
    }
    var now = seoulNow();
    $$('#hoursList li').forEach(function (li) {
      li.classList.toggle('is-today', parseInt(li.getAttribute('data-day'), 10) === now.day);
    });
  }

  /* ---------------- demo badge ---------------- */
  var badge = $('#demoBadge');
  if (badge) {
    var closeBtn = $('#demoBadgeClose');
    try { if (sessionStorage.getItem('miga-demo-hidden') === '1') badge.hidden = true; } catch (e) {}
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        badge.hidden = true;
        try { sessionStorage.setItem('miga-demo-hidden', '1'); } catch (e) {}
      });
    }
  }

  /* ---------------- header + mobile nav ---------------- */
  var header = $('#siteHeader');
  var toggle = $('#navToggle');
  var mobileNav = $('#mobileNav');

  function closeNav() {
    if (!mobileNav || mobileNav.hidden) return;
    mobileNav.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '메뉴 열기');
  }

  if (toggle && mobileNav) {
    toggle.addEventListener('click', function () {
      var open = mobileNav.hidden;
      mobileNav.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    $$('a, [data-close-nav]', mobileNav).forEach(function (el) {
      el.addEventListener('click', closeNav);
    });
  }

  /* ---------------- reveal ---------------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- menu tabs ---------------- */
  var tabs = $$('.tab');
  var groups = $$('.menu-group');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var f = tab.getAttribute('data-filter');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      groups.forEach(function (g) {
        g.hidden = !(f === 'all' || g.getAttribute('data-cat') === f);
      });
    });
  });

  /* ---------------- modals ---------------- */
  var lastFocus = null;
  var openModal = null;

  function openSheet(id, trigger) {
    var modal = document.getElementById(id);
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    if (openModal) closeSheet(openModal);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    openModal = modal;
    var close = $('.modal__close', modal);
    if (close) close.focus({ preventScroll: true });
  }

  function closeSheet(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () { modal.hidden = true; }, 260);
    if (openModal === modal) openModal = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  $$('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-open');
      var map = { reserve: 'reserveModal', coupon: 'couponModal', qr: 'qrModal' };
      openSheet(map[key] || key, btn);
    });
  });

  $$('.modal').forEach(function (modal) {
    $$('[data-close]', modal).forEach(function (el) {
      el.addEventListener('click', function () { closeSheet(modal); });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (openModal) closeSheet(openModal);
      closeNav();
    }
    if (e.key === 'Tab' && openModal) {
      var f = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', openModal)
        .filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------- coupon ---------------- */
  var couponCard = $('#couponCard');
  if (couponCard) {
    couponCard.addEventListener('click', function () { openSheet('couponModal', couponCard); });
    couponCard.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet('couponModal', couponCard); }
    });
  }

  var gift = $('#couponGift');
  var giftModal = $('#couponGiftModal');
  $$('.pill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      $$('.pill').forEach(function (p) { p.classList.toggle('is-active', p === pill); });
      var text = pill.getAttribute('data-coupon') || '';
      if (gift) gift.textContent = text;
      if (giftModal) giftModal.textContent = text;
    });
  });

  /* ---------------- qr url copy ---------------- */
  var toast = $('#toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    requestAnimationFrame(function () { toast.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-on');
      setTimeout(function () { toast.hidden = true; }, 320);
    }, 1900);
  }

  $$('.qr-card__url').forEach(function (el) {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function () {
      var text = el.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('https://' + text).then(function () {
          showToast('주소를 복사했습니다');
        }, function () { showToast(text); });
      } else {
        showToast(text);
      }
    });
  });

  /* ---------------- init ---------------- */
  paintStatus();
  setInterval(paintStatus, 60 * 1000);
})();
