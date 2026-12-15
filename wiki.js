(function () {
  var up = (document.getElementById('search') || document.body).getAttribute('data-up') || '';

  // category filters on kind pages
  var buttons = document.querySelectorAll('.filters button');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      buttons.forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.getAttribute('data-filter');
      document.querySelectorAll('ul.list li, table.compare tbody tr').forEach(function (li) {
        li.style.display = !f || (' ' + li.getAttribute('data-cats') + ' ').indexOf(' ' + f + ' ') >= 0 ? '' : 'none';
      });
    });
  });

  // sortable tables: the button in a numeric column's heading sorts by it, highest first, then lowest first
  document.querySelectorAll('table.sortable').forEach(function (t) {
    var heads = t.querySelectorAll('thead th');
    heads.forEach(function (th, i) {
      if (!th.hasAttribute('data-sort')) { return; }
      var button = document.createElement('button');
      button.className = 'sort'; button.type = 'button'; button.textContent = '\u21C5'; button.setAttribute('aria-label', 'Sort');
      th.appendChild(button);
      button.addEventListener('click', function () {
        var desc = th.getAttribute('data-dir') !== 'desc';
        heads.forEach(function (x) { x.removeAttribute('data-dir'); });
        th.setAttribute('data-dir', desc ? 'desc' : 'asc');
        var body = t.tBodies[0], rows = Array.prototype.slice.call(body.rows);
        rows.sort(function (a, b) {
          var x = parseFloat(a.cells[i].textContent), y = parseFloat(b.cells[i].textContent);
          x = isNaN(x) ? -1 : x; y = isNaN(y) ? -1 : y;
          return desc ? y - x : x - y;
        });
        rows.forEach(function (r) { body.appendChild(r); });
      });
    });
  });

  // section menus: one open at a time, closed by a click elsewhere or Escape
  var menus = document.querySelectorAll('nav.sections details');
  document.addEventListener('click', function (e) {
    menus.forEach(function (d) { if (!d.contains(e.target)) { d.removeAttribute('open'); } });
  });

  // search over search-index.js (works when the files are opened from disk too).
  // Names that start with the query first, then names with a word that starts with it, then the rest; shorter names first.
  var input = document.getElementById('search'), results = document.getElementById('results'), sel = -1;
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark() { results.querySelectorAll('a').forEach(function (a, i) { a.classList.toggle('sel', i === sel); }); }
  if (input && window.WIKI_INDEX) {
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase(), tiers = [[], [], []];
      sel = -1;
      if (!q) { results.innerHTML = ''; return; }
      window.WIKI_INDEX.forEach(function (r) {
        var n = r[0].toLowerCase(), i = n.indexOf(q);
        if (i === 0) { tiers[0].push(r); } else if (n.indexOf(' ' + q) >= 0) { tiers[1].push(r); } else if (i > 0) { tiers[2].push(r); }
      });
      var rows = [];
      tiers.forEach(function (t) { t.sort(function (a, b) { return a[0].length - b[0].length; }); rows = rows.concat(t); });
      results.innerHTML = rows.slice(0, 25).map(function (r) {
        return '<li><a href="' + up + r[2] + '">' + esc(r[0]) + ' <span>' + esc(r[1]) + '</span></a></li>';
      }).join('');
    });
    input.addEventListener('keydown', function (e) {
      var links = results.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!links.length) { return; }
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        mark();
      } else if (e.key === 'Enter' && links.length) {
        window.location.href = links[Math.max(sel, 0)].href;
      } else if (e.key === 'Escape') {
        input.value = ''; results.innerHTML = '';
      }
    });
  }
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (e.key === 'Escape') { menus.forEach(function (d) { d.removeAttribute('open'); }); }
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !input) { return; }
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) { return; }
    e.preventDefault(); input.focus();
  });

  // heading links (a.anchor): a click goes there, as any link, and also copies the heading's full address
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.anchor') : null;
    if (!a || !navigator.clipboard) { return; }
    navigator.clipboard.writeText(location.href.split('#')[0] + a.getAttribute('href')).then(function () {
      a.classList.add('copied');
      setTimeout(function () { a.classList.remove('copied'); }, 1500);
    }, function () {});
  });

  // hover cards for links to entries and lists (tips.js); only with a mouse: on touch screens a tap opens the page
  if (!window.WIKI_TIPS || !window.matchMedia || !window.matchMedia('(hover: hover)').matches) { return; }
  var tip = document.createElement('div'), timer = null, current = null;
  tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  function keyOf(a) {
    var m = /(?:^|\/)(pages\/[^\/#?]+\.html)(?:#.*)?$/.exec(a.getAttribute('href') || '');
    return m ? m[1] : null;
  }
  function show(a, key) {
    tip.innerHTML = window.WIKI_TIPS[key].replace(/src="icons\//g, 'src="' + up + 'icons/');
    tip.hidden = false;
    var r = a.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(r.left, document.documentElement.clientWidth - w - 8);
    var top = r.bottom + 6 + h > window.innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6;
    tip.style.left = (Math.max(8, left) + window.scrollX) + 'px';
    tip.style.top = (top + window.scrollY) + 'px';
  }
  function hide() { clearTimeout(timer); current = null; tip.hidden = true; }
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a === current || a.closest('#results, nav.sections')) { return; }
    var key = keyOf(a);
    if (!key || !window.WIKI_TIPS[key]) { return; }
    hide(); current = a;
    timer = setTimeout(function () { show(a, key); }, 250);
  });
  document.addEventListener('mouseout', function (e) {
    if (current && (!e.relatedTarget || !current.contains(e.relatedTarget))) { hide(); }
  });
  window.addEventListener('scroll', hide, { passive: true });
})();
