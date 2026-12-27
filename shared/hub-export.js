/* hub-export.js — shared by every generator page (copied in by shared/sync.js; edit here, then run it).
   - HubZip: writes ONE zip of any size. Files are stored (PNGs are already compressed) and written as they are
     made, straight to disk when the browser can (desktop Chrome / Edge save picker), otherwise collected as
     Blob parts the browser can page out. ZIP64 kicks in automatically past 4 GB or 65,535 files.
   - HubExport: the download details panel (chain, supply, 1/1s, metadata, contents, size, progress bar, ETA),
     opened when a download starts and any time the status pill is tapped.
   - hubSaveImage / downloadPNG: a single piece saves straight to Photos / Gallery on phones (share sheet → Save
     Image): a PNG, or an animated GIF when Animate is on.
   - HubSeeds: favorite seeds (star in the seed box, list behind the favorites button), the seed in the viewer, and
     the "make this batch again" lines in the README. */
(function () {
  'use strict';
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const enc = new TextEncoder();
  function dosTime(d) { return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  function w16(v, o, x) { v.setUint16(o, x, true); } function w32(v, o, x) { v.setUint32(o, x >>> 0, true); }
  function w64(v, o, x) { v.setUint32(o, x % 4294967296, true); v.setUint32(o + 4, Math.floor(x / 4294967296), true); }

  class HubZip {
    constructor() { this.prefix = ''; this.entries = []; this.parts = []; this.offset = 0; this.queue = Promise.resolve(); this.sink = null; this.when = dosTime(new Date()); this.names = new Set(); this.error = null; }
    folder(name) { const z = this, base = String(name).replace(/\/+$/, '') + '/';
      return { file: (n, d) => z.file(base + n, d), folder: (n) => z.folder(base + n) }; }
    file(name, data) {
      name = this.prefix + String(name).replace(/^\/+/, '');
      if (this.names.has(name)) return this; this.names.add(name);
      this.queue = this.queue.then(() => this._add(name, data)).catch(e => { this.error = this.error || e; });
      return this;
    }
    flushed() { return this.queue.then(() => { if (this.error) throw this.error; }); }
    get bytes() { return this.offset; }
    async _write(chunk) { // chunk: Uint8Array or Blob
      const size = chunk.size != null ? chunk.size : chunk.length;
      if (this.sink) await this.sink.write(chunk); else this.parts.push(chunk);
      this.offset += size;
    }
    async _add(name, data) {
      let bytes = null, blob = null;
      if (data == null) data = '';
      if (typeof data === 'string') bytes = enc.encode(data);
      else if (data instanceof Blob) { blob = data; bytes = new Uint8Array(await data.arrayBuffer()); }
      else bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      const crc = crc32(bytes), size = bytes.length, nm = enc.encode(name), at = this.offset;
      const h = new DataView(new ArrayBuffer(30 + nm.length));
      w32(h, 0, 0x04034b50); w16(h, 4, 20); w16(h, 6, 0x0800); w16(h, 8, 0); w16(h, 10, this.when.time); w16(h, 12, this.when.date);
      w32(h, 14, crc); w32(h, 18, size); w32(h, 22, size); w16(h, 26, nm.length); w16(h, 28, 0);
      new Uint8Array(h.buffer).set(nm, 30);
      await this._write(new Uint8Array(h.buffer));
      await this._write(blob && !this.sink ? blob : bytes); // keep the Blob (not the bytes) when collecting in memory
      this.entries.push({ nm, crc, size, at });
    }
    async _central() {
      const cdStart = this.offset; let cdSize = 0;
      for (const e of this.entries) {
        const big = e.at >= 0xFFFFFFFF, ex = big ? 12 : 0;
        const c = new DataView(new ArrayBuffer(46 + e.nm.length + ex));
        w32(c, 0, 0x02014b50); w16(c, 4, big ? 45 : 20); w16(c, 6, big ? 45 : 20); w16(c, 8, 0x0800); w16(c, 10, 0);
        w16(c, 12, this.when.time); w16(c, 14, this.when.date); w32(c, 16, e.crc); w32(c, 20, e.size); w32(c, 24, e.size);
        w16(c, 28, e.nm.length); w16(c, 30, ex); w16(c, 32, 0); w16(c, 34, 0); w16(c, 36, 0); w32(c, 38, 0); w32(c, 42, big ? 0xFFFFFFFF : e.at);
        new Uint8Array(c.buffer).set(e.nm, 46);
        if (big) { w16(c, 46 + e.nm.length, 1); w16(c, 48 + e.nm.length, 8); w64(c, 50 + e.nm.length, e.at); }
        await this._write(new Uint8Array(c.buffer)); cdSize += c.byteLength;
      }
      const n = this.entries.length, z64 = n >= 0xFFFF || cdStart >= 0xFFFFFFFF || cdSize >= 0xFFFFFFFF;
      if (z64) {
        const r = new DataView(new ArrayBuffer(56 + 20)), recAt = this.offset;
        w32(r, 0, 0x06064b50); w64(r, 4, 44); w16(r, 12, 45); w16(r, 14, 45); w32(r, 16, 0); w32(r, 20, 0);
        w64(r, 24, n); w64(r, 32, n); w64(r, 40, cdSize); w64(r, 48, cdStart);
        w32(r, 56, 0x07064b50); w32(r, 60, 0); w64(r, 64, recAt); w32(r, 72, 1);
        await this._write(new Uint8Array(r.buffer));
      }
      const e = new DataView(new ArrayBuffer(22));
      w32(e, 0, 0x06054b50); w16(e, 4, 0); w16(e, 6, 0); w16(e, 8, Math.min(n, 0xFFFF)); w16(e, 10, Math.min(n, 0xFFFF));
      w32(e, 12, Math.min(cdSize, 0xFFFFFFFF)); w32(e, 16, Math.min(cdStart, 0xFFFFFFFF)); w16(e, 20, 0);
      await this._write(new Uint8Array(e.buffer));
    }
    async finish() { await this.flushed(); await this._central(); if (this.sink) { await this.sink.close(); return null; } return new Blob(this.parts, { type: 'application/zip' }); }
    async abort() { try { await this.queue; } catch (e) {} if (this.sink) { try { await this.sink.abort(); } catch (e) {} } this.parts = []; }
  }
  window.HubZip = HubZip;

  /* ------------------------------------------------------------------ UI */
  const css = `
.toast { right:68px !important; cursor:default; }
.toast.hub-live { cursor:pointer; border-left-color:var(--acid); }
.toast .hub-mini { display:block; height:3px; margin-top:6px; background:var(--border); border-radius:2px; overflow:hidden; }
.toast .hub-mini i { display:block; height:100%; background:var(--acid); width:0; transition:width .3s; }
.hub-dl { position:fixed; inset:0; z-index:1000; display:none; align-items:center; justify-content:center; background:rgba(0,0,0,.55); padding:16px; }
.hub-dl.open { display:flex; }
.hub-dl .card { width:100%; max-width:460px; max-height:calc(100vh - 32px); overflow:auto; background:var(--panel); color:var(--white); border:1px solid var(--border); border-top:3px solid var(--acid); padding:18px; font-family:'Space Mono',monospace; font-size:12px; }
.hub-dl h3 { margin:0 0 4px; font-size:14px; letter-spacing:.04em; text-transform:uppercase; }
.hub-dl .phase { color:var(--mid); margin-bottom:12px; min-height:1.4em; }
.hub-dl .bar { height:10px; background:var(--border); border-radius:5px; overflow:hidden; }
.hub-dl .bar i { display:block; height:100%; width:0; background:var(--acid); transition:width .3s; }
.hub-dl .pct { display:flex; justify-content:space-between; margin:6px 0 14px; color:var(--mid); }
.hub-dl dl { display:grid; grid-template-columns:auto 1fr; gap:6px 14px; margin:0 0 14px; }
.hub-dl dt { color:var(--dim); text-transform:uppercase; font-size:10px; letter-spacing:.06em; padding-top:2px; }
.hub-dl dd { margin:0; word-break:break-word; }
.hub-dl ul { margin:0 0 14px; padding-left:18px; color:var(--mid); }
.hub-dl .row { display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap; }
.hub-dl button { font:inherit; padding:9px 14px; border:1px solid var(--border); background:transparent; color:var(--white); cursor:pointer; }
.hub-dl button.go { background:var(--acid); color:#000; border-color:var(--acid); }
.hub-dl .err { color:#ff5e5e; }
.hub-dl .card.done { border-top-color:#3ddc84; }
.hub-dl .card.done h3, .hub-dl .card.done .phase { color:#3ddc84; }
.hub-dl .card.done .bar i { background:#3ddc84; }`;
  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  let panel, info = null, state = null;
  function ensureUI() {
    if (panel) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    panel = el('<div class="hub-dl" role="dialog" aria-modal="true" aria-label="Download details"><div class="card">'
      + '<h3>Download details</h3><div class="phase"></div><div class="bar"><i></i></div><div class="pct"><span class="p">0%</span><span class="eta"></span></div>'
      + '<dl></dl><div class="contents"></div><div class="row"><button class="cancel">Cancel download</button><button class="go hide">Hide</button></div></div></div>');
    document.body.appendChild(panel);
    panel.addEventListener('click', e => { if (e.target === panel) hide(); });
    panel.querySelector('.go').onclick = hide;
    panel.querySelector('.cancel').onclick = () => { if (state && state.running) { state.cancelled = true; setPhase('Cancelling…'); } else hide(); };
    const toast = document.getElementById('toast');
    if (toast) toast.addEventListener('click', () => { if (state) show(); });
  }
  function show() { ensureUI(); panel.classList.add('open'); paint(); }
  function hide() { if (panel) panel.classList.remove('open'); }
  function fmtBytes(n) { if (n < 1024) return n + ' B'; const u = ['KB', 'MB', 'GB', 'TB']; let i = -1; do { n /= 1024; i++; } while (n >= 1024 && i < 3); return n.toFixed(n < 10 ? 1 : 0) + ' ' + u[i]; }
  function fmtTime(s) { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m ? m + 'm ' + (s % 60) + 's' : s + 's'; }
  const num = (n) => Number(n).toLocaleString('en-US');
  function setPhase(t, cls) { if (state) { state.phase = t; state.phaseCls = cls || ''; } paint(); }
  function paint() {
    if (!panel || !state) return;
    const pct = state.total ? Math.min(100, Math.floor(state.done / state.total * 100)) : 0;
    const shown = state.finished ? 100 : (state.running && pct === 100 ? 99 : pct);
    panel.querySelector('.bar i').style.width = shown + '%';
    panel.querySelector('.p').textContent = shown + '% · ' + num(state.done) + ' / ' + num(state.total) + ' pieces';
    const el2 = (Date.now() - state.t0) / 1000;
    panel.querySelector('.eta').textContent = state.finished ? 'took ' + fmtTime(el2) : (state.done > 0 && state.running ? 'about ' + fmtTime(el2 / state.done * (state.total - state.done)) + ' left' : '');
    const ph = panel.querySelector('.phase'); ph.textContent = state.phase || ''; ph.className = 'phase ' + (state.phaseCls || '');
    panel.querySelector('h3').textContent = state.finished ? '✓ Download complete' : 'Download details';
    panel.querySelector('.card').classList.toggle('done', !!state.finished);
    const chainLabel = { bitcoin: 'Bitcoin (Ordinals)', ethereum: 'Ethereum (EVM)', robinhood: 'Robinhood Chain (EVM)' }[info.chain] || info.chain;
    const rows = [
      ['Collection', info.name + (info.symbol ? ' (' + info.symbol + ')' : '')], ['Chain', chainLabel], ['Supply', num(info.supply) + ' pieces'],
      ['1/1s', num(info.oneOfOnes) + (info.oneOfOnes ? ' (tagged Tier: 1/1 in metadata)' : '')], ['Regular', num(info.supply - info.oneOfOnes)],
      ['Rarity', info.tier && info.tier !== 'any' && info.tier !== 'all' ? info.tier + ' tier' : 'natural mix'], ['Animated', info.animate ? 'yes' : 'no'],
      ['Seed', info.seed || '—'], ['Metadata', info.chain === 'bitcoin' ? 'Ordinals: per-piece JSON + ordinals-collection.json + inscribe-order.csv' : 'OpenSea standard: metadata/N.json (+ no-extension copies), opensea-studio-metadata.csv'],
      ['Image base URI', info.baseURI || (info.chain === 'bitcoin' ? 'not needed (inscriptions)' : 'ipfs://YOUR_IMAGES_CID/ (placeholder)')],
      ['File', info.file], ['Saved to', state.toDisk ? 'the location you picked (written as it goes)' : 'your browser\'s Downloads'], [state.finished ? 'Size' : 'Size so far', fmtBytes(state.bytes || 0)]
    ];
    panel.querySelector('dl').innerHTML = rows.map(r => '<dt>' + r[0] + '</dt><dd>' + String(r[1]).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;') + '</dd>').join('');
    panel.querySelector('.contents').innerHTML = '<ul>' + [
      'images/ — ' + num(info.supply) + ' PNGs, 1200×1200', 'vectors/ — ' + num(info.supply) + ' SVGs', info.animate ? 'animations/ — ' + num(info.supply) + ' animated HTML pages' : '',
      'metadata/ — ' + num(info.supply) + ' JSON files', 'collection.json, README.txt' + (info.chain === 'bitcoin' ? ', ordinals-collection.json, inscribe-order.csv' : ', opensea-studio-metadata.csv')
    ].filter(Boolean).map(s => '<li>' + s + '</li>').join('') + '</ul>';
    panel.querySelector('.cancel').textContent = state.running ? 'Cancel download' : 'Close';
    panel.querySelector('.go').style.display = state.running ? '' : 'none';
    const t = document.getElementById('toast');
    if (t && state.running) {
      t.classList.add('show', 'hub-live'); clearTimeout(window._tt);
      t.innerHTML = 'Downloading ' + shown + '% · ' + num(state.done) + '/' + num(state.total) + ' — tap for details<span class="hub-mini"><i style="width:' + shown + '%"></i></span>';
    }
  }
  let lastPaint = 0;
  window.HubExport = {
    // call straight from the click (before any await) so the save picker is allowed to open
    async start(i) {
      ensureUI(); info = i;
      if (state && state.running) { show(); return null; }
      const zip = new HubZip();
      // the zip opens to a single folder (inkpups-ethereum-24/images, …/metadata, …), never loose files
      zip.prefix = String(i.file || 'collection').replace(/\.zip$/i, '').replace(/[\\/:*?"<>|]+/g, '-') + '/';
      let toDisk = false;
      if (window.showSaveFilePicker && window.isSecureContext && window.top === window) {
        try {
          const h = await window.showSaveFilePicker({ suggestedName: i.file, types: [{ description: 'Zip archive', accept: { 'application/zip': ['.zip'] } }] });
          zip.sink = await h.createWritable(); toDisk = true;
        } catch (e) { if (e && e.name === 'AbortError') return null; }
      }
      state = { running: true, finished: false, cancelled: false, done: 0, total: i.supply, t0: Date.now(), bytes: 0, toDisk, zip };
      setPhase('Rendering pieces…'); show();
      return zip;
    },
    async progress(done) {
      if (!state) return;
      state.done = done; state.bytes = state.zip.bytes;
      if (state.cancelled) throw new Error('cancelled');
      if (Date.now() - lastPaint > 200 || done >= state.total) { lastPaint = Date.now(); setPhase('Rendering pieces… ' + num(done) + ' of ' + num(state.total)); }
      if (state.zip.queue) await state.zip.flushed(); // keep memory flat: never run far ahead of the writer
    },
    async finish(zip) {
      setPhase('Writing metadata and finishing the zip…');
      const blob = await zip.finish();
      state.bytes = zip.bytes;
      if (blob) { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = info.file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      state.running = false; state.finished = true; state.done = state.total;
      setPhase('Download complete — ' + info.file + ' (' + fmtBytes(zip.bytes) + ') ' + (state.toDisk ? 'is saved where you picked.' : 'is in your Downloads.') + ' Extract it to get one ' + zip.prefix.replace(/\/$/, '') + ' folder.');
      const t = document.getElementById('toast'); if (t) { t.classList.remove('hub-live'); t.textContent = 'Download complete — tap for details'; t.classList.add('show', 'hub-live'); clearTimeout(window._tt); window._tt = setTimeout(() => t.classList.remove('show', 'hub-live'), 8000); }
    },
    async fail(e, zip) {
      if (zip) await zip.abort();
      if (!state) return;
      state.running = false;
      const cancelled = e && e.message === 'cancelled';
      setPhase(cancelled ? 'Download cancelled.' : 'Download failed: ' + ((e && e.message) || e) + '. Nothing was saved — try again.', cancelled ? '' : 'err');
      const t = document.getElementById('toast'); if (t) { t.classList.remove('hub-live'); t.textContent = cancelled ? 'Download cancelled' : 'Download failed — tap for details'; t.classList.add('show'); clearTimeout(window._tt); window._tt = setTimeout(() => t.classList.remove('show'), 5000); }
    },
    show, styles: ensureUI
  };

})();
/* a PNG render can fail once under memory pressure on a long export: retry it before giving up on that piece */
if (typeof svgToPngBlob === 'function') {
  const _pngOnce = svgToPngBlob;
  window.svgToPngBlob = async function (svg, size) {
    let err;
    for (let i = 0; i < 3; i++) { try { return await _pngOnce(svg, size); } catch (e) { err = e; await new Promise(r => setTimeout(r, 200 * (i + 1))); } }
    throw err;
  };
}

/* ------------------------------------------------------------------------------------------------------------------
   Animated pieces → animated GIF, the one animated format Photos (iOS) and Gallery (Android) both keep and play.
   Each frame is baked from the live SVG: it is mounted off-screen with its clock paused, stepped with setCurrentTime,
   and every animated value (transforms, opacity, radii, positions...) is written into a still copy that is drawn to a
   canvas. Frames share one 256-colour palette (median cut over sampled frames) with light ordered dithering, so the
   colours hold steady from frame to frame. */
(function () {
  'use strict';
  const ANIM_TAGS = 'animate,animateTransform,animateMotion,set';
  function bakeFrames(svgString, size, times, onFrame) {
    return new Promise(async (resolve, reject) => {
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + size + 'px;height:' + size + 'px;overflow:hidden;pointer-events:none;';
      host.innerHTML = svgString.replace(/^<\?xml[^>]*>\s*/, '');
      document.body.appendChild(host);
      try {
        const svg = host.querySelector('svg');
        svg.setAttribute('width', size); svg.setAttribute('height', size);
        if (svg.pauseAnimations) svg.pauseAnimations();
        const all = [svg, ...svg.querySelectorAll('*')], pos = new Map(all.map((e, i) => [e, i]));
        const anims = [...svg.querySelectorAll(ANIM_TAGS)].map(a => {
          const tgt = a.targetElement || a.parentElement;
          return { tag: a.localName, attr: a.getAttribute('attributeName') || (a.localName === 'animateMotion' ? 'transform' : ''), tgt, i: pos.get(tgt) };
        }).filter(a => a.i != null);
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        for (let f = 0; f < times.length; f++) {
          if (svg.setCurrentTime) svg.setCurrentTime(times[f]);
          const clone = svg.cloneNode(true), cl = [clone, ...clone.querySelectorAll('*')];
          for (const a of anims) {
            const ce = cl[a.i], t = a.tgt;
            if (a.tag === 'animateTransform' || a.tag === 'animateMotion' || a.attr === 'transform') {
              let m = new DOMMatrix();
              const list = t.transform && t.transform.animVal;
              if (list) for (let k = 0; k < list.numberOfItems; k++) { const x = list.getItem(k).matrix; m = m.multiply(new DOMMatrix([x.a, x.b, x.c, x.d, x.e, x.f])); }
              ce.setAttribute('transform', 'matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].join(' ') + ')');
            } else if (t[a.attr] && t[a.attr].animVal != null) {
              const v = t[a.attr].animVal; ce.setAttribute(a.attr, v.value != null ? v.value : v);
            } else if (a.attr) {
              const v = getComputedStyle(t).getPropertyValue(a.attr);
              if (v) { ce.setAttribute(a.attr, v); ce.style.setProperty(a.attr, v); }
            }
          }
          clone.querySelectorAll(ANIM_TAGS).forEach(e => e.remove());
          const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('frame failed')); im.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(clone)))); });
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size); ctx.drawImage(img, 0, 0, size, size);
          await onFrame(ctx.getImageData(0, 0, size, size).data, f);
        }
        resolve();
      } catch (e) { reject(e); } finally { host.remove(); }
    });
  }
  // median-cut palette over sampled pixels
  function palette(samples) {
    let boxes = [samples];
    while (boxes.length < 256) {
      let bi = -1, best = 0, ch = 0;
      boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } const r = (hi - lo) * Math.sqrt(b.length); if (r > best) { best = r; bi = i; ch = c; } } });
      if (bi < 0) break;
      const b = boxes[bi].sort((x, y) => x[ch] - y[ch]), mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    const pal = boxes.map(b => { const s = [0, 0, 0]; for (const p of b) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map(v => Math.round(v / b.length)); });
    while (pal.length < 256) pal.push([0, 0, 0]);
    return pal;
  }
  function lzw(idx, out) {
    const minCode = 8, clear = 256, eoi = 257;
    let codeSize = 9, next = 258, dict = new Map(), cur = 0, bits = 0, block = [];
    const emit = (c) => { cur |= c << bits; bits += codeSize; while (bits >= 8) { block.push(cur & 255); cur >>>= 8; bits -= 8; if (block.length === 255) { out.push(255, ...block); block = []; } } };
    out.push(minCode); emit(clear);
    let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = prefix * 256 + k, hit = dict.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix);
      if (next < 4096) { dict.set(key, next++); if (next > (1 << codeSize) && codeSize < 12) codeSize++; }
      else { emit(clear); dict = new Map(); next = 258; codeSize = 9; }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) block.push(cur & 255);
    if (block.length) out.push(block.length, ...block);
    out.push(0);
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 10);
  window.hubAnimatedGif = async function (svgString, opts) {
    opts = opts || {};
    const size = opts.size || 540, seconds = opts.seconds || 6, delay = 7; // 7/100 s per frame ≈ 14 fps
    const frames = Math.round(seconds * 100 / delay), step = delay / 100;
    // palette from a handful of frames spread over the loop
    const samples = [], pick = [0, Math.floor(frames / 4), Math.floor(frames / 2), Math.floor(frames * 3 / 4)];
    await bakeFrames(svgString, size, pick.map(f => f * step), async (d) => {
      for (let i = 0; i < d.length; i += 4 * 7) samples.push([d[i], d[i + 1], d[i + 2]]);
    });
    const pal = palette(samples), cache = new Int16Array(32768).fill(-1);
    const nearest = (r, g, b) => { const key = (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3); let v = cache[key]; if (v >= 0) return v;
      let bd = 1e9; for (let i = 0; i < 256; i++) { const p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b, dd = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (dd < bd) { bd = dd; v = i; } } cache[key] = v; return v; };
    const out = [];
    const ascii = (s) => { for (const ch of s) out.push(ch.charCodeAt(0)); };
    const u16 = (v) => out.push(v & 255, (v >> 8) & 255);
    ascii('GIF89a'); u16(size); u16(size); out.push(0xF7, 0, 0);
    for (const p of pal) out.push(p[0], p[1], p[2]);
    out.push(0x21, 0xFF, 11); ascii('NETSCAPE2.0'); out.push(3, 1, 0, 0, 0); // loop forever
    const parts = [new Uint8Array(out)]; out.length = 0;
    await bakeFrames(svgString, size, Array.from({ length: frames }, (_, f) => f * step), async (d, f) => {
      const idx = new Uint8Array(size * size);
      for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
        const o = i * 4, t = BAYER[(y & 3) * 4 + (x & 3)];
        idx[i] = nearest(Math.max(0, Math.min(255, d[o] + t)), Math.max(0, Math.min(255, d[o + 1] + t)), Math.max(0, Math.min(255, d[o + 2] + t)));
      }
      out.push(0x21, 0xF9, 4, 0, delay & 255, delay >> 8, 0, 0);
      out.push(0x2C); u16(0); u16(0); u16(size); u16(size); out.push(0);
      lzw(idx, out);
      parts.push(new Uint8Array(out)); out.length = 0;
      if (opts.onProgress) opts.onProgress((f + 1) / frames);
      if (f % 4 === 3) await new Promise(r => setTimeout(r, 0)); // keep the page responsive
    });
    parts.push(new Uint8Array([0x3B]));
    return new Blob(parts, { type: 'image/gif' });
  };

  /* ---------------- single piece → Photos / Gallery ----------------
     Phones: the share sheet's "Save Image" puts a PNG or an animated GIF straight into Photos / Gallery. A share
     needs a fresh tap, so when the file took a while to make (the GIF), a small card offers the Save button. */
  const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function say(msg, keep) { const t = document.getElementById('toast'); if (!t) return; t.classList.remove('hub-live'); t.textContent = msg; t.classList.add('show'); clearTimeout(window._tt); if (!keep) window._tt = setTimeout(() => t.classList.remove('show'), 3500); }
  function fileSave(blob, name) { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  async function share(file) { await navigator.share({ files: [file] }); }
  function offerCard(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    const url = URL.createObjectURL(blob);
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:1001;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML = '<div style="background:var(--panel);color:var(--white);border:1px solid var(--border);border-top:3px solid var(--acid);padding:16px;max-width:360px;width:100%;font-family:\'Space Mono\',monospace;font-size:12px;text-align:center">'
      + '<div style="margin-bottom:10px;text-transform:uppercase;letter-spacing:.05em">Ready for Photos</div>'
      + '<img alt="" style="width:100%;max-width:300px;display:block;margin:0 auto 12px;border:1px solid var(--border)">'
      + '<button class="hub-save" style="font:inherit;width:100%;padding:12px;background:var(--acid);color:#000;border:0;cursor:pointer;margin-bottom:8px">Save to Photos</button>'
      + '<button class="hub-close" style="font:inherit;width:100%;padding:10px;background:transparent;color:var(--white);border:1px solid var(--border);cursor:pointer">Close</button>'
      + '<div style="margin-top:10px;color:var(--dim)">Tap Save to Photos, then choose “Save Image”.</div></div>';
    ov.querySelector('img').src = url;
    const close = () => { ov.remove(); URL.revokeObjectURL(url); };
    ov.querySelector('.hub-close').onclick = close;
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.querySelector('.hub-save').onclick = async () => {
      try { await share(file); close(); say('Saved — check Photos'); }
      catch (e) { if (e && e.name === 'AbortError') return; fileSave(blob, name); close(); say('Saved to Files (this browser has no Photos option)'); }
    };
    document.body.appendChild(ov);
  }
  // returns once the file is handed off; quick files try the share sheet right away, slow ones go via the card
  window.hubSaveImage = async function (blob, name, slow) {
    if (isPhone() && navigator.canShare) {
      const file = new File([blob], name, { type: blob.type || 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        if (slow) { offerCard(blob, name); return 'offered'; }
        try { await share(file); return 'shared'; }
        catch (e) { if (e && e.name === 'AbortError') return 'aborted'; offerCard(blob, name); return 'offered'; }
      }
    }
    fileSave(blob, name); return 'downloaded';
  };
  const animOn = () => { try { return !!currentAnimate; } catch (e) { return false; } };
  const pngName = (p) => getFileSafeName() + '-' + p.index + '-seed-' + batchSeed + '.png';
  async function pngOf(p) {
    let svg = typeof ensureSVG === 'function' ? ensureSVG(p) : null;
    if (typeof svg !== 'string') svg = p.svg;
    return svgToPngBlob(svg, 1200);
  }
  // Phones only allow the share sheet straight from a tap, with nothing slow in between. So the PNG of the piece in
  // the viewer is made as soon as it opens; the tap then hands it to the share sheet instantly (→ Save Image → Photos).
  let ready = null;
  function prepare(p) {
    if (!p || !isPhone() || !navigator.canShare || animOn()) { ready = null; return; }
    if (ready && ready.p === p) return;
    const r = { p, blob: null }; ready = r;
    pngOf(p).then(b => { r.blob = b; }).catch(() => {});
  }
  if (typeof openLightbox === 'function') {
    const _open = openLightbox;
    window.openLightbox = function (idx) { const out = _open.apply(this, arguments); HubSeeds.inViewer(currentPieces[idx]); try { prepare(currentPieces[idx]); } catch (e) {} return out; };
  }
  window.downloadPNG = async function (p) {
    if (!animOn() && ready && ready.p === p && ready.blob) {
      const file = new File([ready.blob], pngName(p), { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); say('Saved — check Photos'); return; }
        catch (e) { if (e && e.name === 'AbortError') return; offerCard(ready.blob, pngName(p)); return; }
      }
    }
    try {
      let blob, name;
      if (animOn()) {
        const svg = typeof getDisplaySVG === 'function' ? getDisplaySVG(p) : p.svg;
        say('Making animated GIF… 0%', true);
        blob = await hubAnimatedGif(svg, { onProgress: r => say('Making animated GIF… ' + Math.round(r * 100) + '%', true) });
        name = getFileSafeName() + '-' + p.index + '-seed-' + batchSeed + '.gif';
      } else {
        blob = await pngOf(p);
        name = pngName(p);
      }
      const r = await hubSaveImage(blob, name, animOn());
      if (r === 'shared') say('Saved — check Photos');
      else if (r === 'downloaded') say((animOn() ? 'GIF' : 'PNG') + ' downloaded');
      else if (r === 'offered') say('Ready — tap Save to Photos', false);
    } catch (e) { say(animOn() ? 'GIF failed — try again' : 'PNG render failed — try SVG'); }
  };
  // the button says what it will save
  function relabel() {
    const b = document.getElementById('lb-download-png'); if (!b) return;
    const t = animOn() ? (isPhone() ? 'Save GIF to Photos' : 'Download GIF') : (isPhone() ? 'Save to Photos' : 'Download PNG');
    if (b.textContent !== t) b.textContent = t;
    // on phones the SVG button only ever makes a file (Photos can't hold SVGs): say so
    const v = document.getElementById('lb-download');
    if (v && isPhone() && v.textContent !== 'SVG file (Files app)') v.textContent = 'SVG file (Files app)';
  }
  document.addEventListener('click', () => setTimeout(relabel, 0), true);
  document.addEventListener('keydown', () => setTimeout(relabel, 0), true);
  if (document.readyState !== 'loading') relabel(); else document.addEventListener('DOMContentLoaded', relabel);
})();

/* ------------------------------------------------------------------------------------------------------------------
   Favorite seeds. A seed only brings a batch back with the same supply, 1/1 count, tier and locked traits, so a
   favorite keeps all of them. Saved in this browser, one list per generator; "Save list" / "Load list" move it to
   another device or keep it safe. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const gen = (/generator-(\d+)/.exec(location.pathname) || [])[1] || 'x', KEY = 'artgen-fav-seeds-' + gen;
  const comma = (n) => Number(n).toLocaleString('en-US');
  const label = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()); // headShape -> Head Shape
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // only well-formed entries: the list can come from a file
  function clean(list) {
    const seen = new Set(), out = [];
    for (const f of Array.isArray(list) ? list : []) {
      if (!f || !Number.isSafeInteger(f.seed) || f.seed < 0 || seen.has(f.seed)) continue;
      seen.add(f.seed);
      const picks = {};
      for (const k of Object.keys(f.locks || {})) if (Array.isArray(f.locks[k]) && f.locks[k].length) picks[k] = f.locks[k].map(String);
      out.push({ seed: f.seed, supply: Math.max(1, Math.floor(+f.supply) || 24), ones: Math.max(0, Math.floor(+f.ones) || 0), tier: String(f.tier || 'any'), locks: picks, mind: f.mind === true, memory: f.mind === true ? HubMind.cleanMemory(f.memory) : null, pack: f.pack === 2 ? 2 : 1 });
    }
    return out;
  }
  let favs = [];
  const load = () => { try { favs = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) {} };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(favs)); return true; } catch (e) { return false; } };
  const typed = (id) => parseFormattedInt($(id).value) || 0;
  // the batch on screen, or what is set in the boxes when a new seed was typed but not generated yet
  function current() {
    const seed = typed('seed-input');
    const now = seed === batchSeed
      ? { seed, supply: currentPieces.length, ones: currentPieces.filter(p => p && p.isOneOfOne).length, tier: batchPicks.tier, locks: batchPicks.locks, mind: HubMind.batchOn(), memory: HubMind.batchMemory(), pack: HubMind.pack() }
      : { seed, supply: typed('count-input'), ones: typed('oneofone-input'), tier: currentTier, locks, mind: HubMind.isOn(), memory: HubMind.nextMemory(seed), pack: HubMind.nextPack(seed) };
    return clean([now])[0];
  }
  const picksText = (f) => Object.keys(f.locks).filter(k => f.locks[k].length).map(k => label(k) + ': ' + f.locks[k].join(' / ').replace(/_/g, ' '));

  const st = document.createElement('style');
  st.textContent = `
.run-row .field:has(#seed-input) { position:relative; }
.run-row #seed-input { padding-right:26px !important; }
@media (hover:hover), (pointer:fine) { .run-row #seed-input { width:calc(8ch + 34px) !important; } }
.fav-star { position:absolute; right:1px; bottom:1px; width:26px; height:calc(100% - 2px); padding:0; border:0; background:transparent; color:var(--mid); font-size:15px; line-height:1; cursor:pointer; }
.fav-star:hover, .fav-star.on { color:var(--acid); }
.fav-list { list-style:none; margin:0 0 14px !important; padding:0 !important; }
.fav-list li { display:flex; align-items:center; gap:8px; padding:9px 0; border-bottom:1px solid var(--border); }
.fav-list .what { flex:1; min-width:0; }
.fav-list .what b { display:block; color:var(--white); font-size:14px; }
.fav-list .what span { color:var(--mid); font-size:11px; word-break:break-word; }
@media (hover:none) and (pointer:coarse) { .run-row #seed-input { padding:0 28px !important; } .fav-star { width:44px; font-size:18px; } }`;
  document.head.appendChild(st);

  const star = document.createElement('button');
  star.type = 'button'; star.className = 'fav-star'; star.id = 'fav-star';
  $('seed-input').after(star);
  const open = document.createElement('button');
  open.type = 'button'; open.className = 'chip'; open.id = 'fav-open';
  $('status-label').after(open);
  let box = null;

  let last = '';
  function mark() {
    const on = favs.some(f => f.seed === typed('seed-input')), sig = on + '|' + favs.length;
    if (sig === last) return; last = sig;
    star.textContent = on ? '\u2605' : '\u2606'; star.classList.toggle('on', on);
    star.title = on ? 'Remove this seed from favorites' : 'Add this seed to favorites';
    star.setAttribute('aria-label', star.title); star.setAttribute('aria-pressed', on);
    open.textContent = '\u2605 favorite seeds (' + favs.length + ')';
  }
  function draw() {
    mark(); if (!box) return;
    box.querySelector('.fav-list').innerHTML = favs.map(f => '<li><div class="what"><b>' + comma(f.seed) + '</b><span>'
      + esc([comma(f.supply) + ' pieces', f.ones + ' 1/1' + (f.ones === 1 ? '' : 's')].concat(f.tier !== 'any' ? [f.tier + ' tier'] : [], f.mind ? ['mind on'].concat(f.memory && f.memory.b ? ['"' + f.memory.b + '"'] : []) : [], picksText(f)).join(' \u00b7 '))
      + '</span></div><button class="go" data-open="' + f.seed + '">Open</button><button data-del="' + f.seed + '" aria-label="Remove seed ' + f.seed + '">Remove</button></li>').join('')
      || '<li><div class="what"><span>No favorites yet. Tap the star in the seed box to keep a seed.</span></div></li>';
  }
  function use(f) {
    // through the page's own buttons, so the chips, the folded headings and the picks all stay in step
    HubMind.set(f.mind, f); // favorites kept before the mind existed open with it off, exactly as they were
    $('reset-btn').click();
    const press = (sel, test) => { const c = [...document.querySelectorAll(sel)].find(test); if (c && !c.classList.contains('active')) c.click(); return !!c; };
    let missing = !press('#tier-controls .chip', c => c.dataset.tier === f.tier);
    for (const k of Object.keys(f.locks)) for (const id of f.locks[k]) if (!press('#controls .chip', c => c.dataset.key === k && c.dataset.id === id)) missing = true;
    $('seed-input').value = formatWithCommas(f.seed); $('count-input').value = formatWithCommas(f.supply); $('oneofone-input').value = formatWithCommas(f.ones);
    $('generate-btn').click(); draw();
    showToast(missing ? 'Seed ' + comma(f.seed) + ' opened, but a trait it used no longer exists' : 'Seed ' + comma(f.seed) + ' opened');
  }
  function show() {
    if (!box) {
      box = document.createElement('div'); box.className = 'hub-dl'; box.id = 'fav-panel';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Favorite seeds');
      box.innerHTML = '<div class="card"><h3>Favorite seeds</h3><div class="phase">Saved in this browser. Save the list to keep a copy or move it to another device.</div><ul class="fav-list"></ul>'
        + '<div class="row"><button class="save">Save list</button><button class="load">Load list</button><button class="close">Close</button></div><input type="file" accept=".json,application/json" hidden></div>';
      document.body.appendChild(box);
      HubExport.styles();
      const file = box.querySelector('input');
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (e.target === box || (b && b.classList.contains('close'))) return hide();
        if (!b) return;
        if (b.dataset.open) { const f = favs.find(x => x.seed === +b.dataset.open); hide(); if (f) use(f); }
        else if (b.dataset.del) { load(); favs = favs.filter(x => x.seed !== +b.dataset.del); store(); draw(); }
        else if (b.classList.contains('load')) file.click();
        else if (b.classList.contains('save')) {
          if (!favs.length) return showToast('No favorites to save yet');
          const u = URL.createObjectURL(new Blob([JSON.stringify({ generator: gen, favorites: favs }, null, 2)], { type: 'application/json' }));
          const a = document.createElement('a'); a.href = u; a.download = 'favorite-seeds-gen-' + gen + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        }
      });
      file.addEventListener('change', async () => {
        const f = file.files[0]; file.value = ''; if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (String(d.generator) !== gen) return showToast('That list belongs to another generator');
          load(); const n = favs.length; favs = clean(favs.concat(d.favorites)); store(); draw();
          showToast(favs.length - n + ' favorite' + (favs.length - n === 1 ? '' : 's') + ' added');
        } catch (e) { showToast('That file is not a favorites list'); }
      });
    }
    load(); draw(); box.classList.add('open'); box.querySelector('.close').focus();
  }
  function hide() { box.classList.remove('open'); open.focus(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box && box.classList.contains('open')) hide(); });
  open.addEventListener('click', show);
  star.addEventListener('click', () => {
    load(); // another tab may have changed the list
    const c = current(); if (!c) return;
    const had = favs.some(f => f.seed === c.seed);
    favs = had ? favs.filter(f => f.seed !== c.seed) : [c].concat(favs);
    const ok = store(); draw();
    showToast(!ok ? 'This browser would not save the favorite' : had ? 'Seed ' + comma(c.seed) + ' removed from favorites' : 'Seed ' + comma(c.seed) + ' added to favorites');
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) { load(); draw(); } });
  // the page writes the seed box from code too (reroll), which fires no event
  $('seed-input').addEventListener('input', mark);
  document.addEventListener('click', () => setTimeout(mark, 0));

  window.HubSeeds = {
    recipe() {
      const p = Object.keys(batchPicks.locks).length ? picksText(batchPicks) : [];
      return ['SEED: ' + batchSeed, 'To make this same batch again, set these in the generator and press Generate:',
        '  Seed ' + batchSeed + ', Supply ' + currentPieces.length + ', 1/1 ' + currentPieces.filter(x => x.isOneOfOne).length + ', Tier ' + batchPicks.tier + ', Mind ' + (HubMind.batchOn() ? 'on' : 'off'),
        '  Locked traits: ' + (p.length ? p.join('; ') : 'none (all random)')]
        .concat(HubMind.batchOn() ? ['  Mind code (paste it into the box under the controls first, it holds the brief and what the mind had learned):', '  ' + HubMind.code()] : []);
    },
    has: (seed) => favs.some(f => f.seed === seed),
    open(f) { const c = clean([f])[0]; if (c) use(c); },
    toggle(f) { load(); const c = clean([f])[0]; if (!c) return; favs = favs.some(x => x.seed === c.seed) ? favs.filter(x => x.seed !== c.seed) : [c].concat(favs); if (!store()) showToast('This browser would not save the favorite'); draw(); },
    inViewer(p) {
      HubMind.inViewer(p);
      const t = $('lb-traits'); if (!t || t.querySelector('.fav-seed')) return;
      const d = document.createElement('div'); d.className = 'lb-trait fav-seed';
      d.innerHTML = '<div class="lb-trait-k">seed</div><div class="lb-trait-v">' + comma(batchSeed) + '</div>';
      t.appendChild(d);
      if (!p || !p.mindIdea) return;
      const m = d.cloneNode(true); m.className = 'lb-trait mind-idea';
      m.firstChild.textContent = 'the idea'; m.lastChild.textContent = p.mindIdea; t.appendChild(m);
    }
  };
  load(); draw();
})();
