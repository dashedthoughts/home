var define_SW_FILES_default = ["app-GOMZRXQT.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-33F3Y464.js", "chunk-3BSFPY6T.js", "chunk-3P4ZG6BZ.js", "chunk-4AIMMUD6.js", "chunk-4RYT6S2Y.js", "chunk-4XP4LNSV.js", "chunk-5ERRXFQ6.js", "chunk-5K5QJS5V.js", "chunk-5VQOF3GZ.js", "chunk-65JPKRP3.js", "chunk-6NUTP5EP.js", "chunk-745OYYUC.js", "chunk-75GQCX35.js", "chunk-7DIR74S7.js", "chunk-7TAGJWFI.js", "chunk-A2ZVCMEO.js", "chunk-A3UE5E56.js", "chunk-ADKJEC7P.js", "chunk-ANMO56VG.js", "chunk-B5MIPLNJ.js", "chunk-BT2GBEFE.js", "chunk-DDKVLVNJ.js", "chunk-EFI7I7RT.js", "chunk-EQU7MKN5.js", "chunk-EQWO7LHA.js", "chunk-FL3IR6FW.js", "chunk-G4HHBXT3.js", "chunk-G5CQP2BU.js", "chunk-GQ67GSU2.js", "chunk-H2F6KA3S.js", "chunk-HMYKTEPR.js", "chunk-HWY2JHQA.js", "chunk-HY4K3M2S.js", "chunk-ICGNWC3Y.js", "chunk-IPQGOKQH.js", "chunk-IX2KPRIG.js", "chunk-JPZ5E2MP.js", "chunk-JTR337RV.js", "chunk-KG27ZPSB.js", "chunk-KMNR5BDZ.js", "chunk-KNDY4GDY.js", "chunk-L7HSLVVV.js", "chunk-LBE7SIYW.js", "chunk-MLNX67AI.js", "chunk-MMFJ3SBX.js", "chunk-N7RH45PS.js", "chunk-O7DVIX7F.js", "chunk-OOOP2GC7.js", "chunk-OPUQCM65.js", "chunk-OUUIODBP.js", "chunk-PAMLC2SL.js", "chunk-PKO6DZCJ.js", "chunk-PKWKIDQF.js", "chunk-Q7D2GWO5.js", "chunk-QCF4FCK7.js", "chunk-QKEXR57G.js", "chunk-RJESJW2B.js", "chunk-RWU6U2CE.js", "chunk-TNYBI2T3.js", "chunk-TRDYR5TP.js", "chunk-UB3FQR6M.js", "chunk-UFMMZK7I.js", "chunk-WE7XOHTN.js", "chunk-WHUHA7NB.js", "chunk-WYEWERY2.js", "chunk-X3BWEFUI.js", "chunk-X5SHHS64.js", "chunk-XIX2DZOT.js", "chunk-Y6DPAE3Z.js", "chunk-YFZXPIKS.js", "chunk-YQF6HMSM.js", "chunk-Z7OA7WEU.js", "chunk-ZBDAL3TX.js", "chunk-ZC3VA2CU.js", "chunk-ZCRUEMPA.js", "chunk-ZGA2TFE7.js", "first-A62SDRL3.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-4fc9d36b.css", "redline-motor-FY77RSTW.js", "shop-LWPSHPUH.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-GOMZRXQT.js", "chunk-X5SHHS64.js", "chunk-FL3IR6FW.js", "chunk-YFZXPIKS.js", "chunk-TNYBI2T3.js", "chunk-6NUTP5EP.js", "chunk-TRDYR5TP.js", "chunk-ZCRUEMPA.js", "chunk-A2ZVCMEO.js", "chunk-4AIMMUD6.js", "chunk-PKWKIDQF.js", "chunk-A3UE5E56.js", "chunk-B5MIPLNJ.js", "chunk-75GQCX35.js", "chunk-UB3FQR6M.js", "chunk-XIX2DZOT.js", "first-A62SDRL3.js", "chunk-WHUHA7NB.js", "chunk-JPZ5E2MP.js", "chunk-HWY2JHQA.js", "chunk-GQ67GSU2.js", "chunk-5ERRXFQ6.js", "chunk-EFI7I7RT.js", "chunk-OOOP2GC7.js", "chunk-5VQOF3GZ.js", "chunk-RJESJW2B.js", "chunk-ICGNWC3Y.js"];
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
