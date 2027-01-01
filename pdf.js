/* Tiny PDF maker: each page is a JPEG drawn on a canvas, so Chinese text
   works with the phone's own fonts and no library is needed. */
(function () {
  var W = 1240, H = 1754;            // A4 at 150 dpi
  var M = 90;                        // page margin
  var FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';
  var INK = '#000000', GREY = '#555555', RULE = '#BBBBBB';

  function isCJK(ch) { return /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch); }
  function tokens(text) {
    var out = [], re = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]|\s+|[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]+/g, m;
    while ((m = re.exec(text))) out.push(m[0]);
    return out;
  }
  function wrap(ctx, text, maxW) {
    var lines = [];
    String(text || '').split('\n').forEach(function (para) {
      var line = '';
      tokens(para).forEach(function (t) {
        var test = line + t;
        if (ctx.measureText(test).width > maxW && line.trim() !== '') {
          lines.push(line.replace(/\s+$/, ''));
          line = /^\s+$/.test(t) ? '' : t;
          // very long word: cut it
          while (ctx.measureText(line).width > maxW && line.length > 1) {
            var cut = line.length - 1;
            while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxW) cut--;
            lines.push(line.slice(0, cut)); line = line.slice(cut);
          }
        } else line = test;
      });
      lines.push(line.replace(/\s+$/, ''));
    });
    return lines;
  }

  function Doc(opts) {
    this.o = opts; this.pages = []; this.newPage();
  }
  Doc.prototype.newPage = function () {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.textBaseline = 'top';
    this.c = c; this.x = x; this.pages.push(c);
    // header
    var o = this.o, top = 60;
    if (o.logoL) { var lh = 64, lw = lh * o.logoL.width / o.logoL.height; x.drawImage(o.logoL, M, top, lw, lh); }
    if (o.logoR) { var rh = 78, rw = rh * o.logoR.width / o.logoR.height; x.drawImage(o.logoR, W - M - rw, top - 7, rw, rh); }
    x.fillStyle = GREY; x.font = '400 20px ' + FONT; x.textAlign = 'center';
    x.fillText(o.headerText || '', W / 2, top + 24); x.textAlign = 'left';
    x.fillStyle = INK; x.fillRect(M, top + 92, W - 2 * M, 2);
    this.y = top + 120;
  };
  Doc.prototype.room = function (h) { if (this.y + h > H - 110) { this.newPage(); return true; } return false; };
  Doc.prototype.text = function (str, size, weight, color, maxW, lh, xOff) {
    this.x.font = (weight || 400) + ' ' + size + 'px ' + FONT;
    var lines = wrap(this.x, str, maxW || (W - 2 * M)); lh = lh || Math.round(size * 1.45);
    var self = this;
    lines.forEach(function (ln) { self.room(lh); var x = self.x; x.fillStyle = color || INK; x.font = (weight || 400) + ' ' + size + 'px ' + FONT; x.fillText(ln, M + (xOff || 0), self.y); self.y += lh; });
  };
  Doc.prototype.measure = function (str, size, weight, maxW) {
    this.x.font = (weight || 400) + ' ' + size + 'px ' + FONT;
    return wrap(this.x, str, maxW).length * Math.round(size * 1.45);
  };
  Doc.prototype.heading = function (num, title) {
    this.room(260); this.y += 18;
    var x = this.x; x.fillStyle = INK; x.font = '600 34px ' + FONT;
    x.fillText(num + '   ' + title, M, this.y); this.y += 52;
    x.fillStyle = RULE; x.fillRect(M, this.y, W - 2 * M, 2); this.y += 20;
  };
  Doc.prototype.photo = function (img, px, py, pw, ph) {
    var x = this.x;
    if (!img) {
      x.strokeStyle = RULE; x.lineWidth = 2; x.setLineDash([10, 8]); x.strokeRect(px + 1, py + 1, pw - 2, ph - 2); x.setLineDash([]);
      x.fillStyle = GREY; x.font = '400 20px ' + FONT; x.textAlign = 'center';
      x.fillText('No photo 无照片', px + pw / 2, py + ph / 2 - 10); x.textAlign = 'left'; return;
    }
    var s = Math.max(pw / img.width, ph / img.height), sw = pw / s, sh = ph / s;
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, px, py, pw, ph);
  };
  // items: [{img, title, lines:[{t, size, weight, color}]}]
  Doc.prototype.grid = function (items, cols, ratio) {
    var gap = 30, cw = (W - 2 * M - gap * (cols - 1)) / cols, ph = cw * ratio, self = this;
    for (var i = 0; i < items.length; i += cols) {
      var row = items.slice(i, i + cols), hs = row.map(function (it) {
        var h = ph + 14;
        it.lines.forEach(function (l) { h += self.measure(l.t, l.size, l.weight, cw) + 4; });
        return h;
      });
      var rh = Math.max.apply(null, hs); this.room(rh + 20);
      row.forEach(function (it, j) {
        var px = M + j * (cw + gap), py = self.y;
        self.photo(it.img, px, py, cw, ph);
        var yy = py + ph + 14, x = self.x;
        it.lines.forEach(function (l) {
          x.font = (l.weight || 400) + ' ' + l.size + 'px ' + FONT; x.fillStyle = l.color || INK;
          wrap(x, l.t, cw).forEach(function (ln) { x.fillText(ln, px, yy); yy += Math.round(l.size * 1.45); });
          yy += 4;
        });
      });
      this.y += rh + 24;
    }
  };
  Doc.prototype.pair = function (label, value, empty) {
    var lw = 330, vw = W - 2 * M - lw - 20;
    var h = Math.max(this.measure(label, 24, 400, lw), this.measure(value, 24, 400, vw));
    this.room(h + 18); var x = this.x;
    x.font = '400 24px ' + FONT; x.fillStyle = GREY;
    var y0 = this.y;
    wrap(x, label, lw).forEach(function (ln, i) { x.fillText(ln, M, y0 + i * 35); });
    x.fillStyle = empty ? GREY : INK;
    wrap(x, value, vw).forEach(function (ln, i) { x.fillText(ln, M + lw + 20, y0 + i * 35); });
    this.y += h + 8; x.fillStyle = '#E2E2E2'; x.fillRect(M, this.y, W - 2 * M, 1); this.y += 10;
  };
  Doc.prototype.finish = function (footerText) {
    var n = this.pages.length;
    this.pages.forEach(function (c, i) {
      var x = c.getContext('2d');
      x.fillStyle = RULE; x.fillRect(M, H - 80, W - 2 * M, 1);
      x.fillStyle = GREY; x.font = '400 18px ' + FONT; x.textBaseline = 'top';
      x.fillText(footerText, M, H - 66);
      x.textAlign = 'right'; x.fillText('Page ' + (i + 1) + ' / ' + n, W - M, H - 66); x.textAlign = 'left';
    });
  };

  function toJpeg(canvas, q) {
    return new Promise(function (res) {
      canvas.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, 'image/jpeg', q);
    });
  }
  function enc(s) { return new TextEncoder().encode(s); }

  Doc.prototype.toBlob = function (quality) {
    var pages = this.pages;
    return Promise.all(pages.map(function (c) { return toJpeg(c, quality || 0.8); })).then(function (jpgs) {
      var parts = [], offsets = [], pos = 0;
      function add(u8) { parts.push(u8); pos += u8.length; }
      function obj(n, body) { offsets[n] = pos; add(enc(n + ' 0 obj\n')); body(); add(enc('\nendobj\n')); }
      add(enc('%PDF-1.4\n')); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
      var np = jpgs.length, kids = [];
      for (var i = 0; i < np; i++) kids.push((3 + i * 3) + ' 0 R');
      obj(1, function () { add(enc('<< /Type /Catalog /Pages 2 0 R >>')); });
      obj(2, function () { add(enc('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + np + ' >>')); });
      jpgs.forEach(function (jpg, i) {
        var p = 3 + i * 3, cs = p + 1, im = p + 2;
        var content = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
        obj(p, function () { add(enc('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + cs + ' 0 R >>')); });
        obj(cs, function () { add(enc('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream')); });
        obj(im, function () {
          add(enc('<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n'));
          add(jpg); add(enc('\nendstream'));
        });
      });
      var total = 3 + np * 3, xref = pos, s = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
      for (var k = 1; k < total; k++) s += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
      s += 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
      add(enc(s));
      return new Blob(parts, { type: 'application/pdf' });
    });
  };

  window.PdfDoc = Doc;
  window.PdfDoc.W = W; window.PdfDoc.M = M;
})();
