/* hub-export.js — shared by every generator page (copied in by shared/sync.js; edit here, then run it).
   - HubZip: writes ONE zip of any size. Files are stored (PNGs are already compressed) and written as they are
     made, straight to disk when the browser can (desktop Chrome / Edge save picker), otherwise collected as
     Blob parts the browser can page out. ZIP64 kicks in automatically past 4 GB or 65,535 files.
   - HubExport: the download details panel (chain, supply, 1/1s, metadata, contents, size, progress bar, ETA),
     opened when a download starts and any time the status pill is tapped.
   - hubSaveImage: on phones a single PNG goes through the share sheet so "Save Image" puts it in Photos. */
(function () {
  'use strict';
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const enc = new TextEncoder();
  function dosTime(d) { return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  function w16(v, o, x) { v.setUint16(o, x, true); } function w32(v, o, x) { v.setUint32(o, x >>> 0, true); }
  function w64(v, o, x) { v.setUint32(o, x % 4294967296, true); v.setUint32(o + 4, Math.floor(x / 4294967296), true); }

  class HubZip {
    constructor() { this.entries = []; this.parts = []; this.offset = 0; this.queue = Promise.resolve(); this.sink = null; this.when = dosTime(new Date()); this.names = new Set(); this.error = null; }
    folder(name) { const z = this, base = String(name).replace(/\/+$/, '') + '/';
      return { file: (n, d) => z.file(base + n, d), folder: (n) => z.folder(base + n) }; }
    file(name, data) {
      name = String(name).replace(/^\/+/, '');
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
.hub-dl .err { color:#ff5e5e; }`;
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
    const chainLabel = { bitcoin: 'Bitcoin (Ordinals)', ethereum: 'Ethereum (EVM)', robinhood: 'Robinhood Chain (EVM)' }[info.chain] || info.chain;
    const rows = [
      ['Collection', info.name + (info.symbol ? ' (' + info.symbol + ')' : '')], ['Chain', chainLabel], ['Supply', num(info.supply) + ' pieces'],
      ['1/1s', num(info.oneOfOnes) + (info.oneOfOnes ? ' (tagged Tier: 1/1 in metadata)' : '')], ['Regular', num(info.supply - info.oneOfOnes)],
      ['Rarity', info.tier && info.tier !== 'any' && info.tier !== 'all' ? info.tier + ' tier' : 'natural mix'], ['Animated', info.animate ? 'yes' : 'no'],
      ['Seed', info.seed || '—'], ['Metadata', info.chain === 'bitcoin' ? 'Ordinals: per-piece JSON + ordinals-collection.json + inscribe-order.csv' : 'OpenSea standard: metadata/N.json (+ no-extension copies), opensea-studio-metadata.csv'],
      ['Image base URI', info.baseURI || (info.chain === 'bitcoin' ? 'not needed (inscriptions)' : 'ipfs://YOUR_IMAGES_CID/ (placeholder)')],
      ['File', info.file], ['Saved to', state.toDisk ? 'the location you picked (written as it goes)' : 'your browser\'s Downloads'], ['Size so far', fmtBytes(state.bytes || 0)]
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
      setPhase('Done — ' + info.file + ' (' + fmtBytes(zip.bytes) + ') ' + (state.toDisk ? 'saved.' : 'is in your Downloads.'));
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
    show
  };

  /* single image save: phones get the share sheet (Save Image → Photos / Gallery); desktops a normal download */
  window.hubSaveImage = async function (blob, name) {
    const touch = (navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (touch && navigator.canShare) {
      try { const f = new File([blob], name, { type: blob.type || 'image/png' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return 'shared'; } }
      catch (e) { if (e && e.name === 'AbortError') return 'aborted'; }
    }
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    return 'downloaded';
  };
})();
/* single-piece PNG: same art as before, saved through hubSaveImage so phones can put it in Photos */
window.downloadPNG = async function (p) {
  try {
    let s = typeof ensureSVG === 'function' ? ensureSVG(p) : null;
    if (typeof s !== 'string') s = p.svg;
    const b = await svgToPngBlob(s, 1200);
    const r = await hubSaveImage(b, getFileSafeName() + '-' + p.index + '.png');
    if (r === 'shared') showToast('Saved via share sheet — pick "Save Image" for Photos');
    else if (r === 'downloaded') showToast('PNG downloaded');
  } catch (e) { showToast('PNG render failed — try SVG'); }
};
/* a PNG render can fail once under memory pressure on a long export: retry it before giving up on that piece */
if (typeof svgToPngBlob === 'function') {
  const _pngOnce = svgToPngBlob;
  window.svgToPngBlob = async function (svg, size) {
    let err;
    for (let i = 0; i < 3; i++) { try { return await _pngOnce(svg, size); } catch (e) { err = e; await new Promise(r => setTimeout(r, 200 * (i + 1))); } }
    throw err;
  };
}
