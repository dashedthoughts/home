// node film-gpu.cjs <build> <out dir> <mood> <shape> [stills "0,300,.."]: one whole film on the card. master = near lossless h264, h264 = the small final one, pics/ = small pictures for the reel, poster.png
const { serve, open } = require('./lib.cjs'), fs = require('fs'), path = require('path');
const [, , root, out, mood, shape, stills] = process.argv, N = +(process.env.N || 1620), name = `${shape}-${mood}`, D = path.join(out, name);
const [W, H] = shape === 'tall' ? [1680, 1200] : [2560, 1440], [w, h] = shape === 'tall' ? [1260, 900] : [1920, 1080], [rw, rh] = shape === 'tall' ? [616, 440] : [712, 400];
fs.mkdirSync(D + '/pics', { recursive: true });
// ---- a small mp4 writer: one video line, sixty pictures a second, the index in front
const u32 = (...a) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4)); return b; }, u16 = (...a) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeUInt16BE(v, i * 2)); return b; };
const box = (t, ...p) => { const b = Buffer.concat(p); return Buffer.concat([u32(b.length + 8), Buffer.from(t, 'latin1'), b]); }, full = (t, v, f, ...p) => box(t, u32((v << 24) | f), ...p);
function mp4(file, chunks, desc, W, H) {
  const n = chunks.length, ts = 15360, d = 256, dur = n * d, mat = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), size = chunks.reduce((a, c) => a + c.data.length, 0);
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  const moov = (off) => { const e = box('avc1', Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(W, H), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 0xffff), box('avcC', desc), box('colr', Buffer.from('nclx'), u16(1, 1, 1), Buffer.from([0])));
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), e), full('stts', 0, 0, u32(1, n, d)), full('stss', 0, 0, u32(chunks.filter((c) => c.key).length, ...chunks.map((c, i) => (c.key ? i + 1 : 0)).filter(Boolean))), full('stsc', 0, 0, u32(1, 1, n, 1)), full('stsz', 0, 0, u32(0, n, ...chunks.map((c) => c.data.length))), full('stco', 0, 0, u32(1, off)));
    const minf = box('minf', full('vmhd', 0, 1, Buffer.alloc(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, u32(0, 0, ts, dur), u16(0x55c4, 0)), full('hdlr', 0, 0, u32(0), Buffer.from('vide'), Buffer.alloc(12), Buffer.from('VideoHandler\0')), minf);
    return box('moov', full('mvhd', 0, 0, u32(0, 0, ts, dur, 0x10000, 0x1000000, 0, 0), mat, Buffer.alloc(24), u32(2)), box('trak', full('tkhd', 0, 3, u32(0, 0, 1, 0, dur, 0, 0, 0, 0), mat, u32(W * 65536, H * 65536)), mdia)); };
  const m = moov(ftyp.length + moov(0).length + 8); fs.writeFileSync(file, Buffer.concat([ftyp, m, u32(size + 8), Buffer.from('mdat'), ...chunks.map((c) => c.data)]));
}
(async () => { const s = await serve(root), { b, p } = await open('nvidia', { headless: true, args: ['--use-angle=d3d11'], size: { width: W, height: H } });
  try {
    p.on('pageerror', (e) => console.log('PAGE', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('LOG', m.text().slice(0, 400)); });
    const got = { master: { c: [] }, small: { c: [] } };
    await p.route('**/put/*', async (r) => { const u = new URL(r.request().url()), f = path.basename(u.pathname), d = r.request().postDataBuffer() || Buffer.alloc(0);
      if (f === 'chunks') { const k = got[u.searchParams.get('k')]; let o = 0; while (o < d.length) { const len = d.readUInt32LE(o), key = d[o + 4] === 1; k.c.push({ key, data: d.subarray(o + 5, o + 5 + len) }); o += 5 + len; } } else if (f === 'desc') got[u.searchParams.get('k')].desc ??= d; else fs.writeFileSync(path.join(D, f.startsWith('r') ? 'pics/' + f : f), d);
      await r.fulfill({ status: 200, body: '' }); });
    await p.goto(`${s.url}index.html?mood=${mood}&shape=${shape}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
    console.log(name, await p.evaluate(() => { const c = document.getElementById('c'), g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); return `${c.width}x${c.height} ${g.getParameter(e.UNMASKED_RENDERER_WEBGL).slice(0, 60)}`; }));
    if (stills) { for (const i of stills.split(',')) await p.evaluate(async (i) => { film.go(+i); const f = await new Promise((ok) => document.getElementById('c').toBlob(ok, 'image/png')); await fetch(`/put/s${i}.png`, { method: 'POST', body: f }); }, i); return; }
    const t0 = Date.now(), info = await p.evaluate(async ({ N, W, H, w, h, rw, rh }) => {
      const c = document.getElementById('c'), queue = { master: [], small: [] }, bad = [], put = (u, b) => fetch('/put/' + u, { method: 'POST', body: b });
      const make = (k, cfg) => { const e = new VideoEncoder({ error: (x) => bad.push(k + ' ' + x.message), output: (ch, meta) => { if (meta?.decoderConfig?.description) put('desc?k=' + k, new Uint8Array(meta.decoderConfig.description).slice()); const a = new Uint8Array(5 + ch.byteLength); new DataView(a.buffer).setUint32(0, ch.byteLength, true); a[4] = ch.type === 'key' ? 1 : 0; ch.copyTo(a.subarray(5)); queue[k].push(a); } }); e.configure({ framerate: 60, latencyMode: 'quality', hardwareAcceleration: 'prefer-hardware', avc: { format: 'avc' }, ...cfg }); return e; };
      const master = make('master', { codec: 'avc1.640034', width: W, height: H, bitrateMode: 'quantizer' }), small = make('small', { codec: 'avc1.64002A', width: w, height: h, bitrateMode: 'variable', bitrate: w > 1500 ? 6.2e6 : 4.6e6 });
      const sc = new OffscreenCanvas(w, h), sx = sc.getContext('2d', { alpha: false }), rc = new OffscreenCanvas(rw, rh), rx = rc.getContext('2d', { alpha: false }); sx.imageSmoothingQuality = rx.imageSmoothingQuality = 'high';
      const flush = async (k) => { const q = queue[k].splice(0); if (q.length) await put('chunks?k=' + k, new Blob(q)); };
      for (let i = 0; i < N; i++) { film.go(i); const o = { timestamp: Math.round(i * 1e6 / 60), duration: 16667 }, full = await createImageBitmap(c);
        const a = new VideoFrame(full, { ...o, alpha: 'discard' }); master.encode(a, { keyFrame: i % 60 === 0, avc: { quantizer: 13 } }); a.close(); sx.drawImage(full, 0, 0, w, h); const b = new VideoFrame(sc, { ...o, alpha: 'discard' }); small.encode(b, { keyFrame: i % 120 === 0 }); b.close();
        if (i % 4 === 0) { rx.drawImage(sc, 0, 0, rw, rh); await put(`r${String(i).padStart(5, '0')}.jpg`, await rc.convertToBlob({ type: 'image/jpeg', quality: 0.98 })); }
        if (i === 0) await put('poster.png', await new Promise((ok) => c.toBlob(ok, 'image/png'))); full.close();
        while (master.encodeQueueSize > 4 || small.encodeQueueSize > 4) await new Promise((ok) => setTimeout(ok, 2)); if (i % 60 === 59) { await flush('master'); await flush('small'); } if (bad.length) return bad.join('; '); }
      await master.flush(); await small.flush(); await flush('master'); await flush('small'); return bad.join('; ') || 'no errors'; }, { N, W, H, w, h, rw, rh });
    mp4(path.join(D, 'master.mp4'), got.master.c, got.master.desc, W, H); mp4(path.join(D, name + '.h264.mp4'), got.small.c, got.small.desc, w, h);
    console.log(name, info, got.master.c.length, got.small.c.length, 'pictures in', ((Date.now() - t0) / 1000).toFixed(0), 's, master MB', (fs.statSync(D + '/master.mp4').size / 1e6).toFixed(0), 'small MB', (fs.statSync(`${D}/${name}.h264.mp4`).size / 1e6).toFixed(1));
  } finally { await b.close(); s.close(); } })().catch((e) => { console.log('FAILED', e.message.slice(0, 900)); process.exit(1); });
