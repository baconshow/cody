// The landing page's own script (site/index.html and site/pt.html). The page's words come from window.CODY_TEXT,
// which each page sets, so both languages share this file.
var TEXT = window.CODY_TEXT || {};

(function () {
  var root = document.documentElement, key = 'cody-site-theme';
  try { var kept = localStorage.getItem(key); if (kept === 'light' || kept === 'dark') root.dataset.theme = kept; } catch (e) { /* no storage */ }
  document.getElementById('theme').addEventListener('click', function () {
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem(key, root.dataset.theme); } catch (e) { /* no storage */ }
  });
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the Cody in the corner: its eyes and head follow the pointer; a tap opens the stage, where you talk and it answers
  (function alive() {
    var ENDPOINT = 'https://cody-live-901010425057.us-central1.run.app';
    var DRAWING = '<svg class="cody-svg" viewBox="0 0 132 118" aria-hidden="true"><g class="head">'
      + '<g class="sprout"><path d="M60 22 C59 14 57 9 54 5" fill="none" stroke="#4a7a2a" stroke-width="4" stroke-linecap="round"/>'
      + '<ellipse cx="45" cy="7" rx="9" ry="4.5" fill="#45aa34" transform="rotate(-14 45 7)"/>'
      + '<ellipse cx="64" cy="2" rx="9" ry="4.5" fill="#32952a" transform="rotate(-38 64 2)"/></g>'
      + '<rect x="24" y="84" width="14" height="30" rx="5" fill="#d9560f"/><rect x="48" y="84" width="14" height="30" rx="5" fill="#d9560f"/>'
      + '<rect x="72" y="84" width="14" height="30" rx="5" fill="#d9560f"/><rect x="94" y="84" width="14" height="30" rx="5" fill="#d9560f"/>'
      + '<rect x="112" y="46" width="16" height="24" rx="6" fill="#e8601a"/>'
      + '<rect x="10" y="20" width="108" height="72" rx="15" fill="#f0661f"/>'
      + '<rect x="16" y="23" width="96" height="6" rx="3" fill="#f78540" opacity="0.7"/>'
      + '<g class="face"><g class="eye"><rect x="36" y="34" width="13" height="34" rx="4" fill="#0d0c0c"/><rect x="38.5" y="38" width="4.5" height="4.5" fill="#fff"/></g>'
      + '<g class="eye"><rect x="80" y="34" width="13" height="34" rx="4" fill="#0d0c0c"/><rect x="82.5" y="38" width="4.5" height="4.5" fill="#fff"/></g></g>'
      + '</g></svg>';
    var buddy = document.getElementById('buddy'), stage = document.getElementById('stage'), big = document.getElementById('stage-cody');
    var heard = document.getElementById('stage-heard'), said = document.getElementById('stage-said'), status = document.getElementById('stage-status');
    var form = document.getElementById('stage-form'), input = document.getElementById('stage-text');
    buddy.insertAdjacentHTML('afterbegin', DRAWING);
    big.innerHTML = DRAWING;
    var bodies = [buddy.querySelector('svg'), big.querySelector('svg')];

    // eyes and head turn to the pointer
    window.addEventListener('pointermove', function (e) {
      bodies.forEach(function (svg) {
        var box = svg.getBoundingClientRect();
        if (!box.width) return;
        var dx = (e.clientX - (box.left + box.width / 2)) / window.innerWidth, dy = (e.clientY - (box.top + box.height / 2)) / window.innerHeight;
        dx = Math.max(-1, Math.min(1, dx * 2.4)); dy = Math.max(-1, Math.min(1, dy * 2.4));
        svg.querySelector('.face').style.transform = 'translate(' + (dx * 7).toFixed(1) + 'px,' + (dy * 5).toFixed(1) + 'px)';
        svg.querySelector('.head').style.transform = 'rotate(' + (dx * 5).toFixed(1) + 'deg)';
      });
    }, { passive: true });

    var Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
    var history = [], busy = false, hearing = null, open = false;
    function mood(name, text) {
      ['listening', 'thinking', 'speaking'].forEach(function (m) { stage.classList.toggle(m, m === name); buddy.classList.toggle(m, m === name); });
      status.textContent = text;
      document.dispatchEvent(new CustomEvent('cody-mood', { detail: name }));
    }
    function rest() { mood('', Recognizer ? TEXT.tap : TEXT.type); }
    function listen() {
      if (!open || busy || hearing || !Recognizer) return;
      var session = new Recognizer();
      session.lang = TEXT.speech || navigator.language || 'en-US';
      session.interimResults = true;
      session.onstart = function () { mood('listening', TEXT.listening); };
      session.onresult = function (e) {
        var result = e.results[e.results.length - 1];
        heard.textContent = result[0].transcript;
        if (result.isFinal) ask(result[0].transcript.trim());
      };
      session.onerror = function (e) {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { form.hidden = false; status.textContent = TEXT.blocked; }
      };
      session.onend = function () { hearing = null; if (!busy && !stage.classList.contains('speaking')) rest(); };
      hearing = session;
      try { session.start(); } catch (error) { hearing = null; }
    }
    function speak(text) {
      said.textContent = text;
      if (!window.speechSynthesis || !open) { rest(); listen(); return; }
      var line = new SpeechSynthesisUtterance(text);
      line.lang = TEXT.speech || navigator.language || 'en-US';
      line.onstart = function () { mood('speaking', TEXT.talking); };
      line.onend = line.onerror = function () { rest(); listen(); };       // then it listens again: a conversation
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(line);
    }
    function ask(text) {
      if (busy || !text) return;
      busy = true;
      if (hearing) { try { hearing.stop(); } catch (error) { /* already stopped */ } }
      heard.textContent = text; said.textContent = '';
      mood('thinking', TEXT.thinking);
      fetch(ENDPOINT + '/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text, history: history.slice(-6) }) })
        .then(function (response) { return response.json().then(function (body) { return { ok: response.ok, body: body }; }); })
        .then(function (result) {
          var answer = result.ok ? result.body.text : (result.body.error || TEXT.asleep);
          if (result.ok) history.push({ role: 'user', text: text }, { role: 'assistant', text: answer });
          busy = false;
          speak(answer);
        })
        .catch(function () { busy = false; said.textContent = TEXT.unreachable; rest(); });
    }
    function show(on) {
      open = on;
      if (on) {
        stage.hidden = false; form.hidden = Boolean(Recognizer);
        requestAnimationFrame(function () { stage.classList.add('open'); });
        document.dispatchEvent(new CustomEvent('cody-stage', { detail: true }));
        // the tap that opened it lets the sound and the microphone start: the first time Cody says hello, then listens
        if (!said.textContent) speak(TEXT.hello); else { rest(); listen(); }
        (Recognizer ? big : input).focus();
      } else {
        stage.classList.remove('open');
        document.dispatchEvent(new CustomEvent('cody-stage', { detail: false }));
        if (hearing) { try { hearing.abort(); } catch (error) { /* already stopped */ } }
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        setTimeout(function () { if (!open) stage.hidden = true; }, 500);
        rest(); buddy.focus();
      }
    }
    buddy.addEventListener('click', function () { show(true); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-talk]'), function (b) { b.addEventListener('click', function () { show(true); }); });
    big.addEventListener('click', function () {
      if (stage.classList.contains('speaking') && window.speechSynthesis) { window.speechSynthesis.cancel(); return; }
      listen();
    });
    document.getElementById('stage-close').addEventListener('click', function () { show(false); });
    stage.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(false); });
    form.addEventListener('submit', function (e) { e.preventDefault(); var text = input.value.trim(); input.value = ''; ask(text); });
  })();

  // the background: a quiet grid of little asterisks; the ones near the pointer grow, warm up and turn
  (function field() {
    var canvas = document.getElementById('field'), ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var STEP = 88, REACH = 260, RAYS = 6, stars = [], w = 0, h = 0, mouse = { x: -999, y: -999 }, frame = 0, clock = 0;
    function size() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      stars = [];
      for (var row = 0, y = STEP / 2; y < h + STEP; y += STEP, row += 1) {
        for (var x = (row % 2 ? STEP : STEP / 2); x < w + STEP; x += STEP) {
          stars.push({ x: x, y: y, seed: ((x * 13 + y * 7) % 628) / 100, heat: 0 });
        }
      }
      draw();
    }
    function star(x, y, radius, turn) {
      ctx.beginPath();
      for (var i = 0; i < RAYS; i += 1) {
        var angle = turn + i * Math.PI / (RAYS / 2);
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      }
      ctx.stroke();
    }
    function draw() {
      var style = getComputedStyle(root), ink = style.getPropertyValue('--ink-2').trim(), hot = style.getPropertyValue('--button').trim();
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';
      for (var i = 0; i < stars.length; i += 1) {
        var d = stars[i];
        var near = Math.max(0, 1 - Math.hypot(d.x - mouse.x, d.y - mouse.y) / REACH);
        d.heat += (near * near - d.heat) * 0.08;                    // warms up fast, cools down slowly
        var breath = 0.5 + 0.5 * Math.sin(clock * 2 + d.seed);      // each one twinkles on its own beat
        ctx.globalAlpha = 0.1 + breath * 0.1 + d.heat * 0.75;
        ctx.strokeStyle = d.heat > 0.04 ? hot : ink;
        ctx.lineWidth = 1.25 + d.heat * 1.5;
        star(d.x, d.y, 3.5 + breath + d.heat * 9, d.seed + clock * 0.3 + d.heat * 1.6);
      }
      ctx.globalAlpha = 1;
    }
    function tick() { clock += 0.006; draw(); frame = requestAnimationFrame(tick); }
    function run() { cancelAnimationFrame(frame); if (!still && !document.hidden) frame = requestAnimationFrame(tick); }
    window.addEventListener('resize', size, { passive: true });
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; if (still) { for (var k = 0; k < 24; k += 1) draw(); } }, { passive: true });
    document.addEventListener('visibilitychange', run);
    new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    size(); run();
  })();

  var rise = document.querySelectorAll('.rise');
  var line = document.getElementById('tagline');
  var words = line.textContent.trim().split(/\s+/);
  line.textContent = '';
  words.forEach(function (text, i) {
    var span = document.createElement('span');
    span.className = 'w';
    span.textContent = text;
    line.appendChild(span);
    if (i < words.length - 1) line.appendChild(document.createTextNode(' '));
  });
  var spans = line.querySelectorAll('.w');
  if (still || !('IntersectionObserver' in window)) {
    rise.forEach(function (el) { el.classList.add('in'); });
    spans.forEach(function (el) { el.classList.add('on'); });
    return;
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); seen.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  rise.forEach(function (el) { seen.observe(el); });

  // the tagline lights up word by word while it crosses the middle of the screen
  var waiting = false;
  function light() {
    waiting = false;
    var box = line.getBoundingClientRect();
    var start = window.innerHeight * 0.85, end = window.innerHeight * 0.35;
    var done = (start - box.top) / (start - end + box.height);
    var count = Math.round(Math.max(0, Math.min(1, done)) * spans.length);
    spans.forEach(function (el, i) { el.classList.toggle('on', i < count); });
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(light); } }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask, { passive: true });
  light();
})();

// the thank-you box: the card link and the Pix codes come from thanks/pay.json, written when the site is published
// (tools/thanks.py). Until one of them exists the button stays "soon". Paying happens at the bank or at the card
// company: this page never sees a card, a name or an amount.
(function () {
  var slot = document.getElementById('thanks-open'), box = document.getElementById('thanks');
  if (!slot || !box || !box.showModal || !window.fetch) return;
  var money = function (cents) { return 'R$ ' + (cents / 100).toFixed(2).replace('.', ','); };
  fetch('thanks/pay.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (pay) {
    var card = typeof pay.card === 'string' && pay.card.indexOf('https://buy.stripe.com/') === 0 ? pay.card : '';
    var pix = (Array.isArray(pay.pix) ? pay.pix : []).filter(function (p) {
      return p && typeof p.code === 'string' && /^pix-[a-z0-9]+\.svg$/.test(p.image);
    });
    if (!card && !pix.length) return;
    if (card) { document.getElementById('thanks-card').href = card; document.getElementById('thanks-card-way').hidden = false; }
    if (pix.length) {
      var way = document.getElementById('thanks-pix-way'), chips = document.getElementById('thanks-chips');
      var image = document.getElementById('thanks-qr'), hint = document.getElementById('thanks-hint'), chosen = null;
      var choose = function (p, button) {
        chosen = p;
        image.src = 'thanks/' + p.image;
        hint.textContent = p.cents ? '' : 'Você digita o valor no app do banco.';
        Array.prototype.forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      };
      pix.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = p.cents ? money(p.cents) : 'Outro valor';
        b.addEventListener('click', function () { choose(p, b); });
        chips.appendChild(b);
      });
      choose(pix[Math.min(1, pix.length - 1)], chips.children[Math.min(1, pix.length - 1)]);
      document.getElementById('thanks-copy').addEventListener('click', function () {
        var done = function (ok) { hint.textContent = ok ? 'Código copiado. Cole no app do banco.' : 'Não deu para copiar. Use o código QR.'; };
        if (!navigator.clipboard) return done(false);
        navigator.clipboard.writeText(chosen.code).then(function () { done(true); }, function () { done(false); });
      });
      way.hidden = false;
      if (/^pt\b/i.test(TEXT.speech || navigator.language || '')) box.insertBefore(way, document.getElementById('thanks-card-way'));
    }
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'button';
    open.textContent = TEXT.thanks;
    open.addEventListener('click', function () { box.showModal(); });
    slot.replaceWith(open);
    document.getElementById('thanks-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  }).catch(function () { /* the button stays "soon" */ });
})();
