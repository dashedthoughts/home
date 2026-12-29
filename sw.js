var define_SW_FILES_default = ["app-6OEQ3DM7.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-2RCWOXFO.js", "chunk-2YBMXZHQ.js", "chunk-4MPI6A7S.js", "chunk-6BLTRSG3.js", "chunk-6BV4IPMG.js", "chunk-6FKRIM26.js", "chunk-6RMLHEAR.js", "chunk-75RZWWTK.js", "chunk-7ZJN2DPJ.js", "chunk-A22LEUCG.js", "chunk-ARI3GFMN.js", "chunk-B2T7TYR7.js", "chunk-BL6KQLXL.js", "chunk-BRKTF4BR.js", "chunk-CH5IB4GU.js", "chunk-CVV522QB.js", "chunk-DFGPLPW5.js", "chunk-DUAMC4RT.js", "chunk-ECJZBCS2.js", "chunk-EHTICYIF.js", "chunk-EMFH43SR.js", "chunk-FFSGJO4Q.js", "chunk-GZZRBU6S.js", "chunk-HHX66L6C.js", "chunk-HOEXKGVU.js", "chunk-HTFAVFY2.js", "chunk-HUULZBQJ.js", "chunk-HYVCE6O7.js", "chunk-I4FP4ZHH.js", "chunk-I5KT5UAF.js", "chunk-IRIHC3CB.js", "chunk-J4WYTW7F.js", "chunk-JI73OZ2R.js", "chunk-JNHEAVZW.js", "chunk-K4OB2JPO.js", "chunk-KMBB3QOX.js", "chunk-KQVYKUFJ.js", "chunk-KS4OBZTB.js", "chunk-MGLEXQNV.js", "chunk-MIJCIFKI.js", "chunk-MV3YKQXG.js", "chunk-NIH4765A.js", "chunk-NM33M3G6.js", "chunk-NUEQ6JGK.js", "chunk-O5VREWMN.js", "chunk-ODSKAEVL.js", "chunk-OMZLBD4T.js", "chunk-PHINITAD.js", "chunk-PNFQNMKP.js", "chunk-SIDJ6RUE.js", "chunk-TKSVLYKM.js", "chunk-U6D2XCUK.js", "chunk-U74VUGC5.js", "chunk-UPU2T3IU.js", "chunk-UZ4D5K5Y.js", "chunk-UZB6M4RT.js", "chunk-VEJHKLMX.js", "chunk-VHM7AY7A.js", "chunk-W5FU7VCP.js", "chunk-W7VYJAMI.js", "chunk-WJV2L26G.js", "chunk-WKBF7HR3.js", "chunk-WXF33IAX.js", "chunk-XXM23RMI.js", "chunk-YCDIRUK3.js", "chunk-YCIVYFXU.js", "chunk-YPOZ5MS3.js", "chunk-YS3VFYXV.js", "chunk-ZELKQIMT.js", "chunk-ZXVSOZ5A.js", "first-IDWX3UOI.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-3d49667f.css", "redline-motor-F4IOWP4S.js", "shop-Q4M7O4FG.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-6OEQ3DM7.js", "chunk-HOEXKGVU.js", "chunk-PNFQNMKP.js", "chunk-FFSGJO4Q.js", "chunk-I5KT5UAF.js", "chunk-YCDIRUK3.js", "chunk-CVV522QB.js", "chunk-EMFH43SR.js", "chunk-NM33M3G6.js", "chunk-WXF33IAX.js", "chunk-IRIHC3CB.js", "chunk-6BLTRSG3.js", "chunk-U6D2XCUK.js", "chunk-ZELKQIMT.js", "chunk-KS4OBZTB.js", "chunk-TKSVLYKM.js", "first-IDWX3UOI.js", "chunk-HTFAVFY2.js", "chunk-WKBF7HR3.js", "chunk-NIH4765A.js", "chunk-YPOZ5MS3.js", "chunk-XXM23RMI.js", "chunk-W7VYJAMI.js", "chunk-MIJCIFKI.js", "chunk-W5FU7VCP.js", "chunk-75RZWWTK.js", "chunk-SIDJ6RUE.js"];
const OFF = !1, FILES = new Set(define_SW_FILES_default), FIRST = define_SW_FIRST_default, CODE = "home-code-1", PICS = "home-pics-2284002b", OURS = /^home-(code|pics)-/, HOME = new URL("./", self.location.href), DAY = 864e5, PATIENCE = 2500, ROOM = 5e7, PIECE = 3e6, AGE = 30, KEEP_OLD = 7;
function kindOf(url) {
  if (url.origin !== HOME.origin || !url.pathname.startsWith(HOME.pathname)) return "";
  const at = url.pathname.slice(HOME.pathname.length);
  return at === "" || at === "index.html" ? "page" : /^assets\/[\w-]+-[\w]{8}\.(js|css)$/.test(at) || /^media\/type\/[\w-]+-[0-9a-f]{8}\.woff2$/.test(at) ? url.search ? "" : "code" : /^(media|cases|photos)\/.+\.(webp|avif|jpe?g|png|gif|svg|json|bin|fig|pic)$/i.test(at) ? /^\?(v=)?[\da-f]+$/.test(url.search) ? "fixed" : url.search || /\.(json|bin|fig|pic)$/.test(at) ? "" : "pics" : "";
}
const good = (r) => r && r.status === 200 && r.type === "basic", old = (r) => Date.now() - (Date.parse(r.headers.get("date")) || 0), find = (name, url) => caches.open(name).then((c) => c.match(url, { ignoreVary: !0 })).catch(() => {
});
async function put(name, url, r) {
  if (!(+r.headers.get("content-length") > PIECE))
    try {
      await (await caches.open(name)).put(url, r), name === PICS && tidySoon();
    } catch (e) {
      e?.name === "QuotaExceededError" && await caches.delete(PICS).catch(() => {
      });
    }
}
let tidying = null;
const tidySoon = () => tidying || (tidying = new Promise((r) => {
  setTimeout(r, 4e3);
}).then(tidy).catch(() => {
}).then(() => {
  tidying = null;
}));
async function tidy() {
  const c = await caches.open(PICS);
  let sum = 0;
  for (const q of (await c.keys()).reverse()) {
    const r = await c.match(q, { ignoreVary: !0 });
    r && (sum += +r.headers.get("content-length") || 1e5, (sum > ROOM || old(r) > AGE * DAY) && await c.delete(q));
  }
}
const oldPics = async () => (await caches.keys()).filter((n) => n.startsWith("home-pics-") && n !== PICS);
async function tidyCode() {
  for (const n of [...(await caches.keys()).filter((n2) => /^home-code-/.test(n2) && n2 !== CODE), ...(await oldPics()).slice(0, -1)]) await caches.delete(n);
  const c = await caches.open(CODE);
  for (const q of await c.keys()) {
    const at = q.url.split("/assets/")[1];
    if (at && !FILES.has(at)) {
      const r = await c.match(q, { ignoreVary: !0 });
      r && old(r) > KEEP_OLD * DAY && await c.delete(q);
    }
  }
}
function needs(html) {
  const l = [...html.matchAll(/\.\/assets\/((?:app|chunk)-\w+\.js)/g)].map((m) => m[1]);
  try {
    l.push(...JSON.parse(/,R=(\{.*?\}),m=/.exec(html)[1])[""]);
  } catch {
  }
  return [...new Set(l)].map((f) => new URL(`./assets/${f}`, HOME).href);
}
async function lastPage() {
  const r = await find(CODE, HOME.href);
  if (!r) return null;
  const l = needs(await r.clone().text());
  return l.length && (await Promise.all(l.map((f) => find(CODE, f)))).every(Boolean) ? r : null;
}
async function keepPage(r) {
  const text = await r.clone().text();
  return needs(text).length && await put(CODE, HOME.href, r), text;
}
let doubt = !1;
const inTime = (p) => Promise.race([p, new Promise((ok) => {
  setTimeout(ok, PATIENCE, null);
})]);
async function page(e) {
  const asked = fetch(HOME.href, { cache: "no-cache" }), kept = find(CODE, HOME.href), last = lastPage().catch(() => null), line = asked.then(async (r2) => {
    if (!good(r2)) throw new Error(r2.status);
    const k = await kept;
    return k && k.headers.get("etag") !== r2.headers.get("etag") && (doubt = !0), r2;
  });
  let shown = null;
  e.waitUntil(line.then(async (r2) => {
    const is = await keepPage(r2.clone());
    if (shown !== null && shown !== is) for (const c of await self.clients.matchAll({ type: "window" })) c.postMessage("newer");
  }).catch(() => {
  }));
  const r = await inTime(line).catch(() => null);
  if (r) return r;
  const was = await last;
  return was ? (shown = "", was.clone().text().then((t) => {
    shown = t;
  }), was) : asked;
}
async function fixed(e, name) {
  const url = e.request.url;
  let r = await find(name, url);
  if (r) return r;
  if (name === PICS) {
    for (const o of await oldPics()) if (r = await find(o, url))
      return e.waitUntil(put(PICS, url, r.clone())), r;
  }
  const n = await fetch(e.request);
  return good(n) && e.waitUntil(put(name, url, n.clone())), n;
}
const looked = /* @__PURE__ */ new Set(), ask = (url, priority) => fetch(url, { cache: "no-cache", priority });
async function picture(e) {
  const url = e.request.url, r = await find(PICS, url);
  if (r && !doubt)
    return old(r) > 6e5 && !looked.has(url) && (looked.add(url), e.waitUntil(ask(url, "low").then((n2) => {
      if (n2.status === 404) return caches.open(PICS).then((c) => c.delete(url));
      const tag = n2.headers.get("etag");
      return good(n2) && (!tag || tag !== r.headers.get("etag")) ? put(PICS, url, n2) : void 0;
    }).catch(() => {
    }))), r;
  let was = r;
  for (const o of was ? [] : await oldPics()) was = await find(o, url) || was;
  if (!was) {
    const n2 = await fetch(e.request);
    return good(n2) && e.waitUntil(put(PICS, url, n2.clone())), n2;
  }
  const n = await inTime(ask(url, "high")).catch(() => null);
  return !n || n.status >= 500 ? was : (good(n) && e.waitUntil(put(PICS, url, n.clone())), n);
}
async function adopt(list) {
  for (const u of list.slice(0, 150)) {
    const url = new URL(u, HOME), k = kindOf(url);
    if (!k || k === "page") continue;
    const name = k === "code" ? CODE : PICS;
    if (!await find(name, url.href))
      try {
        const r = await fetch(url.href, { cache: "force-cache", priority: "low" });
        good(r) && await put(name, url.href, r);
      } catch {
      }
  }
}
self.addEventListener("install", (e) => {
  self.skipWaiting(), e.waitUntil(adopt(FIRST.map((f) => `./assets/${f}`)));
}), self.addEventListener("activate", (e) => e.waitUntil(tidyCode().catch(() => {
}).then(() => self.clients.claim()))), self.addEventListener("message", (e) => {
  Array.isArray(e.data?.had) && e.waitUntil(adopt(e.data.had).then(async () => {
    if (!await find(CODE, HOME.href)) {
      const r = await fetch(HOME.href, { cache: "no-cache" });
      good(r) && await keepPage(r);
    }
  }).catch(() => {
  }));
}), self.addEventListener("fetch", (e) => {
  const q = e.request;
  if (q.method !== "GET" || q.headers.has("range") || /^(audio|video|track)$/.test(q.destination)) return;
  const k = kindOf(new URL(q.url));
  if (k) {
    if (k === "page") {
      q.mode === "navigate" && e.respondWith(page(e));
      return;
    }
    /^(no-cache|no-store|reload)$/.test(q.cache) || e.respondWith(k === "code" ? fixed(e, CODE) : k === "fixed" ? fixed(e, PICS) : picture(e));
  }
});
