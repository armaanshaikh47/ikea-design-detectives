(function () {
  'use strict';
  var KEY = 'ikea-journal-v1';
  var app = document.getElementById('app');

  var M1 = [
    { id: 'line', en: 'Line', cn: '线条', starter: 'The lines are … (straight / curved), so …', starterCn: '线条是……（直线／曲线），所以……' },
    { id: 'form', en: 'Form', cn: '形态', starter: 'The form is … (round / square / organic), so …', starterCn: '形态是……（圆形／方形／有机），所以……' },
    { id: 'colour', en: 'Colour', cn: '色彩', starter: 'The colour is … , so it …', starterCn: '颜色是……，所以……' },
    { id: 'texture', en: 'Texture', cn: '质感', starter: 'The texture is … (smooth / rough / soft), so …', starterCn: '质感是……（光滑／粗糙／柔软），所以……' },
    { id: 'proportion', en: 'Proportion', cn: '比例', starter: 'The parts are … (tall / wide / balanced), so …', starterCn: '各部分……（高／宽／平衡），所以……' },
    { id: 'pattern', en: 'Pattern', cn: '图案', starter: 'The pattern is … (repeated / regular), so …', starterCn: '图案是……（重复／规则），所以……' }
  ];
  var ACCESS = [
    { id: 'a', en: 'Aesthetics', cn: '外观', q: 'How does it look?', qcn: '它看起来怎么样？' },
    { id: 'c', en: 'Cost', cn: '成本', q: 'What is the price? Is it good value?', qcn: '价格是多少？值不值？' },
    { id: 'cu', en: 'Customer', cn: '用户', q: 'Who is it for?', qcn: '它是给谁用的？' },
    { id: 'e', en: 'Environment', cn: '环境', q: 'Is it good for the environment?', qcn: '它环保吗？' },
    { id: 's', en: 'Safety', cn: '安全', q: 'Is it safe to use?', qcn: '使用安全吗？' },
    { id: 'sz', en: 'Size', cn: '尺寸', q: 'How big is it? Does it fit people?', qcn: '它有多大？适合人使用吗？' },
    { id: 'f', en: 'Function', cn: '功能', q: 'What does it do? Does it work well?', qcn: '它有什么功能？好用吗？' },
    { id: 'm', en: 'Materials', cn: '材料', q: 'What is it made from?', qcn: '它是用什么做的？' }
  ];
  var PARTS = ['Cam lock 偏心锁', 'Dowel 木销', 'Screw 螺丝', 'Hinge 铰链', 'Bracket 支架', 'Flat-pack panel 板材', 'Drawer runner 抽屉滑轨', 'Shelf pin 层板托'];

  // ---------- storage ----------
  var S = load();
  function blank() { return { name: '', cls: '', partner: '', m1: {}, m2: {}, m3: [{}, {}, {}, {}], m4: {} }; }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.m1) { d.m3 = d.m3 || [{}, {}, {}, {}]; return d; } } catch (e) {}
    return blank();
  }
  var saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Could not save. 无法保存。'); } }, 250); }
  function setPath(path, val) {
    var ks = path.split('.'), o = S;
    for (var i = 0; i < ks.length - 1; i++) { var k = ks[i]; if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; }
    o[ks[ks.length - 1]] = val; save();
  }
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, S) || ''; }

  var dbp = new Promise(function (res, rej) {
    var r = indexedDB.open('ikea-journal', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('photos'); };
    r.onsuccess = function () { res(r.result); };
    r.onerror = function () { rej(r.error); };
  });
  function idb(mode, fn) { return dbp.then(function (db) { return new Promise(function (res, rej) { var t = db.transaction('photos', mode), st = t.objectStore('photos'), q = fn(st); t.oncomplete = function () { res(q && q.result); }; t.onerror = function () { rej(t.error); }; }); }); }
  var photoKeys = {}; var urls = {};
  function refreshKeys() { return idb('readonly', function (st) { return st.getAllKeys(); }).then(function (ks) { photoKeys = {}; (ks || []).forEach(function (k) { photoKeys[k] = true; }); }); }
  function getPhoto(k) { return idb('readonly', function (st) { return st.get(k); }); }
  function putPhoto(k, blob) { return idb('readwrite', function (st) { return st.put(blob, k); }).then(function () { photoKeys[k] = true; if (urls[k]) URL.revokeObjectURL(urls[k]); urls[k] = URL.createObjectURL(blob); }); }
  function delPhoto(k) { return idb('readwrite', function (st) { return st.delete(k); }).then(function () { delete photoKeys[k]; if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; } }); }

  function loadImg(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; }); }
  function compress(file) {
    var u = URL.createObjectURL(file);
    return loadImg(u).then(function (img) {
      var max = 1400, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.82); });
    });
  }

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function has(v) { return String(v || '').trim() !== ''; }
  function m1Done(e) { return photoKeys['m1-' + e.id] && has(get('m1.' + e.id + '.text')); }
  function counts() {
    var c1 = M1.filter(m1Done).length;
    var m2f = ['product', 'part', 'productMm', 'body', 'bodyMm', 'comment'], c2 = m2f.filter(function (f) { return has(get('m2.' + f)); }).length;
    var c3 = [0, 1, 2, 3].filter(function (i) { return photoKeys['m3-' + i] && has(get('m3.' + i + '.en')); }).length;
    var c4 = ACCESS.filter(function (a) { return has(get('m4.' + a.id)); }).length + (has(get('m4.product')) ? 1 : 0) + (has(get('m4.change')) ? 1 : 0);
    return { m1: [c1, 6], m2: [c2, 6], m3: [c3, 4], m4: [c4, 10] };
  }
  var I = {
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    cam: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="4"/></svg>'
  };
  function bar(where) {
    if (!where) return '<header class="bar"><img class="school" src="assets/wascz-logo.png" alt="Wycombe Abbey School Changzhou"><img class="edt" src="assets/edt-logo.png" alt="EDT faculty"></header>';
    return '<header class="bar"><a class="back" href="#home" aria-label="Back to missions 返回">' + I.back + '</a><div class="where">' + where + '</div><img class="edt" src="assets/edt-logo.png" alt="EDT faculty"></header>';
  }
  function title(en, cn, instrEn, instrCn) {
    return '<div class="rule"></div><h1 style="margin-top:12px">' + en + '</h1><div class="cn-title">' + cn + '</div>' +
      (instrEn ? '<p class="instr">' + instrEn + '<span class="cn">' + instrCn + '</span></p>' : '');
  }
  function field(label, path, opts) {
    opts = opts || {};
    var v = esc(get(path)), ph = esc(opts.ph || '');
    var input = opts.area ? '<textarea data-path="' + path + '" placeholder="' + ph + '">' + v + '</textarea>'
      : '<input type="' + (opts.num ? 'text' : 'text') + '"' + (opts.num ? ' inputmode="numeric"' : '') + (opts.list ? ' list="' + opts.list + '"' : '') + ' data-path="' + path + '" value="' + v + '" placeholder="' + ph + '" autocomplete="off">';
    return '<label class="f">' + label + input + '</label>';
  }
  function photo(key, label) {
    var inner;
    if (photoKeys[key]) {
      inner = '<img data-photo-img="' + key + '" alt="' + esc(label) + '">' +
        '<div class="tools"><button type="button" class="btn ghost sm" data-pick="' + key + '">Change photo 换照片</button><button type="button" class="btn ghost sm" data-del="' + key + '">Remove 删除</button></div>';
    } else {
      inner = '<button type="button" class="pick" data-pick="' + key + '">' + I.cam + 'Take or choose a photo<span class="muted small">拍照或从相册选择</span></button>';
    }
    return '<div class="photo">' + inner + '</div>';
  }
  function progress(n, total) { var s = ''; for (var i = 0; i < total; i++) s += '<span class="' + (i < n ? 'on' : '') + '"></span>'; return '<div class="progress" aria-label="' + n + ' of ' + total + ' done">' + s + '</div>'; }
  function next(href, en, cn) { return '<div class="foot"><a class="btn" href="' + href + '">' + en + ' · ' + cn + '</a></div>'; }

  // ---------- views ----------
  var views = {};
  views.home = function () {
    var c = counts();
    function row(href, n, en, cn, cnt) {
      var done = cnt[0] >= cnt[1], st = done ? 'Done 完成' : (cnt[0] ? cnt[0] + ' / ' + cnt[1] : 'To do 未开始');
      return '<a class="mission" href="' + href + '"><span class="n">' + n + '</span><span class="t"><b>' + en + '</b><span>' + cn + '</span></span><span class="s' + (done ? ' done' : '') + '">' + st + '</span></a>';
    }
    return bar() + '<div class="wrap">' +
      '<div class="rule"></div><div class="eyebrow">GCSE Design and Technology · IKEA trip</div>' +
      '<h1>Design detectives</h1><div class="cn-title">宜家设计侦探</div>' +
      '<p class="instr">Work with your partner. Complete the four missions at IKEA, then export one PDF and hand it in on Teams.<span class="cn">和搭档一起完成四个宜家任务，然后导出一个 PDF，在 Teams 上提交。</span></p>' +
      field('Your name 你的名字', 'name', { ph: 'e.g. Lucy 王同学' }) +
      '<div class="grid2">' + field('Class 班级', 'cls', { ph: '10DT' }) + field('Partner 搭档', 'partner', { ph: 'Name 名字' }) + '</div>' +
      '<div class="sec">Your 4 missions · 四个任务</div>' +
      row('#m1', '01', 'Photo hunt', '拍照寻宝', c.m1) + row('#m2', '02', 'Measure and fit', '测量与尺寸', c.m2) +
      row('#m3', '03', 'How it\'s made', '它是怎么做的', c.m3) + row('#m4', '04', '30-second review', '30 秒产品评价', c.m4) +
      '<div class="note"><b>Photo rules</b> Photograph products only. No faces of shoppers or staff. Do not post photos online.<span class="cn"><b>拍照规则</b> 只拍产品。不要拍顾客或员工的脸。不要把照片发到网上。</span></div>' +
      '<div class="note">Your work saves only on this phone. Nothing is uploaded. Use the same phone and browser each time.<span class="cn">作业只保存在这部手机上，不会上传。请每次使用同一部手机和同一个浏览器。</span></div>' +
      '</div><div class="foot"><a class="btn" href="#export">Export PDF · 导出 PDF</a>' +
      '<button type="button" class="linkbtn" data-clear>Clear all my work 清除我的全部作业</button></div>';
  };
  views.m1 = function () {
    var done = M1.filter(m1Done).length;
    return bar('Mission 1 of 4 · 任务 1/4') + '<div class="wrap">' +
      title('Photo hunt', '拍照寻宝', 'Find one product for each design element. Take a photo, write the product name and one sentence.', '每个设计要素找一件产品。拍一张照片，写下产品名称和一句话。') +
      progress(done, 6) +
      M1.map(function (e) {
        var ok = m1Done(e);
        return '<section class="card' + (ok ? ' done' : '') + '"><h2>' + e.en + ' ' + e.cn + (ok ? '<small>Done 完成</small>' : '') + '</h2>' +
          photo('m1-' + e.id, e.en) +
          field('Product name 产品名称', 'm1.' + e.id + '.product', { ph: 'e.g. POÄNG chair' }) +
          '<div class="hint">Sentence starter 句子开头: ' + e.starter + '<br>' + e.starterCn + '</div>' +
          field('Your sentence 你的句子', 'm1.' + e.id + '.text', { area: true, ph: 'Write one sentence 写一句话' }) + '</section>';
      }).join('') + '</div>' + next('#m2', 'Next mission', '下一个任务');
  };
  views.m2 = function () {
    return bar('Mission 2 of 4 · 任务 2/4') + '<div class="wrap">' +
      title('Measure and fit', '测量与尺寸', 'Measure one product with your phone\'s measure app and a tape measure. Then measure the same part of your body and compare.', '用手机测量应用和卷尺测量一件产品。再测量你身体的相应部位，进行比较。') +
      '<section class="card">' + photo('m2', 'Product measured') +
      field('Product name 产品名称', 'm2.product', { ph: 'e.g. POÄNG chair' }) +
      field('What did you measure? 你测量了什么？', 'm2.part', { ph: 'e.g. seat height 座椅高度' }) +
      field('Product measurement (mm) 产品尺寸（毫米）', 'm2.productMm', { num: true, ph: '420' }) +
      field('Which part of your body? 身体哪个部位？', 'm2.body', { ph: 'e.g. knee height 膝盖高度' }) +
      field('Your body measurement (mm) 你的尺寸（毫米）', 'm2.bodyMm', { num: true, ph: '460' }) +
      '<div class="hint">Sentence starter 句子开头: The product is … mm higher / lower than my … , so …<br>产品比我的……高／低……毫米，所以……</div>' +
      field('Your comment 你的评价', 'm2.comment', { area: true }) + '</section>' +
      '<div class="note">Check the app with the tape measure. Write both numbers in millimetres.<span class="cn">用卷尺检查手机测量结果。两个数字都用毫米填写。</span></div>' +
      '</div>' + next('#m3', 'Next mission', '下一个任务');
  };
  views.m3 = function () {
    var done = [0, 1, 2, 3].filter(function (i) { return photoKeys['m3-' + i] && has(get('m3.' + i + '.en')); }).length;
    return bar('Mission 3 of 4 · 任务 3/4') + '<div class="wrap">' +
      title('How it\'s made', '它是怎么做的', 'Photograph 4 joints, fittings or flat-pack parts. Label each one in English and Chinese and say what it does.', '拍 4 张连接件、五金件或板式家具零件的照片。用英文和中文标注，并说明它的作用。') +
      progress(done, 4) +
      '<datalist id="parts">' + PARTS.map(function (p) { return '<option value="' + esc(p.replace(/\s*[\u4e00-\u9fff]+$/, '')) + '">'; }).join('') + '</datalist>' +
      [0, 1, 2, 3].map(function (i) {
        return '<section class="card"><h2>Part ' + (i + 1) + ' 零件 ' + (i + 1) + '</h2>' + photo('m3-' + i, 'Part ' + (i + 1)) +
          '<div class="grid2">' + field('Label (English) 英文标注', 'm3.' + i + '.en', { list: 'parts', ph: 'Cam lock' }) + field('Label (Chinese) 中文标注', 'm3.' + i + '.cn', { ph: '偏心锁' }) + '</div>' +
          field('What does it do? 它有什么作用？', 'm3.' + i + '.note', { area: true, ph: 'It joins … to … 它把……和……连接起来' }) + '</section>';
      }).join('') +
      '<div class="hint" style="margin-top:14px">Ideas 提示: ' + PARTS.join(' · ') + '</div></div>' + next('#m4', 'Next mission', '下一个任务');
  };
  views.m4 = function () {
    return bar('Mission 4 of 4 · 任务 4/4') + '<div class="wrap">' +
      title('30-second review', '30 秒产品评价', 'Choose the product you want to redesign. Answer each question in a few words.', '选择你想重新设计的产品。每个问题用几个词回答。') +
      '<section class="card">' + photo('m4', 'Product to redesign') + field('Product name 产品名称', 'm4.product', { ph: 'e.g. LACK side table' }) + '</section>' +
      '<section class="card"><h2>ACCESS FM</h2>' + ACCESS.map(function (a) { return field('<b>' + a.en + ' ' + a.cn + '</b> ' + a.q + ' ' + a.qcn, 'm4.' + a.id); }).join('') + '</section>' +
      '<section class="card">' + field('<b>One thing I would change</b> 我想改进的一点', 'm4.change', { area: true, ph: 'I would change … because … 我会改……因为……' }) + '</section>' +
      '<div class="note">Also record your 30-second voice or video review in the Teams channel.<span class="cn">也请在 Teams 频道录制 30 秒语音或视频评价。</span></div>' +
      '</div>' + next('#export', 'Finish and export', '完成并导出');
  };
  views.export = function () {
    var c = counts();
    function r(en, cn, cnt) { var ok = cnt[0] >= cnt[1]; return '<div class="row"><span>' + en + ' ' + cn + '</span><span class="' + (ok ? 'ok' : 'muted') + '">' + (ok ? 'Done 完成' : cnt[0] + ' / ' + cnt[1]) + '</span></div>'; }
    var share = !!(navigator.canShare && navigator.share && window.File && window.matchMedia && matchMedia('(pointer: coarse)').matches);
    return bar('Finish · 完成') + '<div class="wrap">' + title('Export your journal', '导出你的设计日志') +
      '<div class="sec">Check 检查</div>' +
      r('Photo hunt', '拍照寻宝', c.m1) + r('Measure and fit', '测量与尺寸', c.m2) + r('How it\'s made', '它是怎么做的', c.m3) + r('30-second review', '30 秒评价', c.m4) +
      '<div class="sec">How to hand it in 如何提交</div><ol class="steps">' +
      '<li><span class="k">1</span><span>Tap <b>Export PDF</b>. Save the PDF to your phone (Files or Downloads).<span class="cn">点击“导出 PDF”，把文件保存到手机（文件或下载）。</span></span></li>' +
      '<li><span class="k">2</span><span>Open <b>Teams</b> and find the <b>IKEA trip</b> assignment.<span class="cn">打开 Teams，找到“宜家之旅”作业。</span></span></li>' +
      '<li><span class="k">3</span><span>Tap <b>Attach</b>, choose the PDF, then tap <b>Hand in</b>.<span class="cn">点击“附加”，选择 PDF，然后点击“提交”。</span></span></li></ol>' +
      (share ? '<div class="note">On a phone you can also tap <b>Share the PDF</b> and choose Teams, if Teams is on your phone.<span class="cn">在手机上也可以点击“分享 PDF”并选择 Teams（需已安装 Teams）。</span></div>' : '') +
      '</div><div class="foot"><p class="msg" id="msg" role="status"></p>' +
      '<button type="button" class="btn" data-export>Export PDF · 导出 PDF</button>' +
      (share ? '<button type="button" class="btn ghost" data-share hidden>Share the PDF · 分享 PDF</button>' : '') +
      '<a class="btn ghost" href="#home">Back to missions · 返回任务</a></div>';
  };

  // ---------- render ----------
  function render() {
    var v = (location.hash || '#home').slice(1); if (!views[v]) v = 'home';
    var y = render.last === v ? window.scrollY : 0;
    app.innerHTML = views[v](); render.last = v;
    window.scrollTo(0, y);
    Array.prototype.forEach.call(app.querySelectorAll('[data-photo-img]'), function (img) {
      var k = img.getAttribute('data-photo-img');
      if (urls[k]) img.src = urls[k];
      else getPhoto(k).then(function (b) { if (b) { urls[k] = URL.createObjectURL(b); img.src = urls[k]; } });
    });
  }

  var picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*'; picker.className = 'vh'; picker.setAttribute('aria-hidden', 'true'); picker.tabIndex = -1;
  document.body.appendChild(picker); var pickKey = null;
  picker.addEventListener('change', function () {
    var f = picker.files && picker.files[0]; if (!f || !pickKey) return;
    var k = pickKey; picker.value = '';
    compress(f).then(function (b) { return putPhoto(k, b); }).then(render).catch(function () { alert('That photo could not be used. Try another. 这张照片无法使用，请换一张。'); });
  });

  app.addEventListener('input', function (e) { var p = e.target.getAttribute && e.target.getAttribute('data-path'); if (p) setPath(p, e.target.value); });
  app.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-pick')) { pickKey = t.getAttribute('data-pick'); picker.click(); }
    else if (t.hasAttribute('data-del')) { if (confirm('Remove this photo? 删除这张照片？')) delPhoto(t.getAttribute('data-del')).then(render); }
    else if (t.hasAttribute('data-clear')) {
      if (confirm('Delete all your answers and photos on this phone? This cannot be undone.\n删除这部手机上的全部答案和照片？删除后无法恢复。')) {
        S = blank(); localStorage.removeItem(KEY);
        idb('readwrite', function (st) { return st.clear(); }).then(function () { photoKeys = {}; Object.keys(urls).forEach(function (k) { URL.revokeObjectURL(urls[k]); }); urls = {}; render(); });
      }
    }
    else if (t.hasAttribute('data-export')) doExport(t);
    else if (t.hasAttribute('data-share')) doShare();
  });
  window.addEventListener('hashchange', render);

  // ---------- PDF ----------
  var lastFile = null;
  function fileName() { var n = (S.name || 'pupil').replace(/[\\/:*?"<>|\s]+/g, '-'); var c = (S.cls || '').replace(/[\\/:*?"<>|\s]+/g, '-'); return 'IKEA-journal-' + n + (c ? '-' + c : '') + '.pdf'; }
  function msg(t, err) { var m = document.getElementById('msg'); if (m) { m.textContent = t; m.className = 'msg' + (err ? ' err' : ''); } }
  function img(k) { return photoKeys[k] ? getPhoto(k).then(function (b) { if (!b) return null; var u = URL.createObjectURL(b); return loadImg(u).then(function (i) { return i; }); }).catch(function () { return null; }) : Promise.resolve(null); }
  function val(v) { return has(v) ? String(v).trim() : '—'; }

  function buildPdf() {
    var keys = ['m2', 'm4'].concat(M1.map(function (e) { return 'm1-' + e.id; }), [0, 1, 2, 3].map(function (i) { return 'm3-' + i; }));
    return Promise.all([loadImg('assets/wascz-logo.png'), loadImg('assets/edt-logo.png')].concat(keys.map(img))).then(function (r) {
      var P = {}; keys.forEach(function (k, i) { P[k] = r[i + 2]; });
      var d = new window.PdfDoc({ logoL: r[0], logoR: r[1], headerText: 'GCSE D&T · IKEA DESIGN JOURNAL · 宜家设计日志' });
      var today = new Date(); var ds = today.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][today.getMonth()] + ' ' + today.getFullYear();
      d.text('Design detectives 宜家设计侦探', 46, 300);
      d.y += 6;
      d.text('Name 姓名: ' + val(S.name) + '    Class 班级: ' + val(S.cls) + '    Partner 搭档: ' + val(S.partner), 24, 400);
      d.text('Exported 导出日期: ' + ds, 20, 400, '#555555');
      d.heading('01', 'Photo hunt 拍照寻宝');
      d.grid(M1.map(function (e) {
        var p = get('m1.' + e.id + '.product');
        return { img: P['m1-' + e.id], lines: [{ t: e.en + ' ' + e.cn + (has(p) ? ' · ' + p : ''), size: 22, weight: 600 }, { t: val(get('m1.' + e.id + '.text')), size: 21, color: has(get('m1.' + e.id + '.text')) ? '#000' : '#555' }] };
      }), 3, 0.75);
      d.heading('02', 'Measure and fit 测量与尺寸');
      if (P.m2) { d.room(300); d.photo(P.m2, window.PdfDoc.M, d.y, 360, 270); d.y += 290; }
      d.pair('Product 产品', val(S.m2.product), !has(S.m2.product));
      d.pair('Measured 测量部位', val(S.m2.part), !has(S.m2.part));
      d.pair('Product size 产品尺寸', has(S.m2.productMm) ? S.m2.productMm + ' mm' : '—', !has(S.m2.productMm));
      d.pair('Body part 身体部位', val(S.m2.body), !has(S.m2.body));
      d.pair('My size 我的尺寸', has(S.m2.bodyMm) ? S.m2.bodyMm + ' mm' : '—', !has(S.m2.bodyMm));
      d.pair('Comment 评价', val(S.m2.comment), !has(S.m2.comment));
      d.heading('03', 'How it\'s made 它是怎么做的');
      d.grid([0, 1, 2, 3].map(function (i) {
        var m = S.m3[i] || {};
        return { img: P['m3-' + i], lines: [{ t: (has(m.en) || has(m.cn)) ? ((m.en || '') + ' ' + (m.cn || '')).trim() : 'Part ' + (i + 1) + ' 零件 ' + (i + 1), size: 22, weight: 600 }, { t: val(m.note), size: 21, color: has(m.note) ? '#000' : '#555' }] };
      }), 4, 1);
      d.heading('04', '30-second review 30 秒产品评价');
      if (P.m4) { d.room(300); d.photo(P.m4, window.PdfDoc.M, d.y, 360, 270); d.y += 290; }
      d.pair('Product 产品', val(S.m4.product), !has(S.m4.product));
      ACCESS.forEach(function (a) { d.pair(a.en + ' ' + a.cn, val(S.m4[a.id]), !has(S.m4[a.id])); });
      d.pair('One change 改进一点', val(S.m4.change), !has(S.m4.change));
      d.finish('Wycombe Abbey School Changzhou · EDT · ' + val(S.name) + (has(S.cls) ? ' · ' + S.cls : ''));
      return d.toBlob(0.8);
    });
  }
  function doExport(btn) {
    if (!has(S.name)) { msg('Please type your name on the first page. 请先在首页填写你的名字。', true); return; }
    btn.disabled = true; msg('Making your PDF… 正在生成 PDF……');
    buildPdf().then(function (blob) {
      lastFile = new File([blob], fileName(), { type: 'application/pdf' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName();
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
      msg('PDF ready (' + (blob.size / 1048576).toFixed(1) + ' MB). Check your Downloads or Files. PDF 已生成，请查看“下载”或“文件”。');
      var s = app.querySelector('[data-share]'); if (s && navigator.canShare && navigator.canShare({ files: [lastFile] })) s.hidden = false;
    }).catch(function (e) { console.error(e); msg('Sorry, the PDF could not be made. Try again. 抱歉，无法生成 PDF，请再试一次。', true); })
      .then(function () { btn.disabled = false; });
  }
  function doShare() {
    var help = ' Open Teams and attach the PDF from Downloads or Files instead. 请打开 Teams，从“下载”或“文件”中附加 PDF。';
    if (!lastFile) { msg('Tap Export PDF first. 请先点击“导出 PDF”。', true); return; }
    if (!(navigator.canShare && navigator.canShare({ files: [lastFile] }))) { msg('Sharing does not work on this phone.' + help, true); return; }
    navigator.share({ files: [lastFile] }).then(function () {
      msg('Shared. Check it arrived in Teams. 已分享，请在 Teams 中确认。');
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;
      msg('Sharing did not work.' + help, true);
    });
  }

  window.__journal = { buildPdf: buildPdf, state: function () { return S; } };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  refreshKeys().catch(function () {}).then(render);
})();
