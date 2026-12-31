var define_SW_FILES_default = ["app-4DNV22MV.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-236GAR7W.js", "chunk-2C5HQGQT.js", "chunk-2LFG4JCC.js", "chunk-2R7IM3SU.js", "chunk-2VWJLCDP.js", "chunk-3HUGHC5L.js", "chunk-3ORUVAY3.js", "chunk-3VXB6Q6Y.js", "chunk-43EBIMAX.js", "chunk-4KIFN7JH.js", "chunk-4V4U7KNO.js", "chunk-5OA43I6E.js", "chunk-76IWQFB4.js", "chunk-A5CPNOS2.js", "chunk-ADEWBSOA.js", "chunk-AF5PHKOU.js", "chunk-B5TX75QX.js", "chunk-BDPMK7MB.js", "chunk-BXCZ7PE2.js", "chunk-CIMW63OD.js", "chunk-COUFSKHZ.js", "chunk-D23QACOA.js", "chunk-DDOKNZWV.js", "chunk-DNVC527F.js", "chunk-EBBGYVJ4.js", "chunk-EFBOO7I4.js", "chunk-ENQQRET6.js", "chunk-EWDVD62P.js", "chunk-EYQ3ECFR.js", "chunk-FALTGGJZ.js", "chunk-FLWAT6PV.js", "chunk-H3IBY76G.js", "chunk-HNP7WC6C.js", "chunk-HPOUXOXV.js", "chunk-HQ4T5TJI.js", "chunk-HQNDXGG6.js", "chunk-HUAVO3DL.js", "chunk-I7XWJ4KE.js", "chunk-JHJUAO2P.js", "chunk-JTNSS4BB.js", "chunk-KJOLTH2I.js", "chunk-LXR4FBDN.js", "chunk-NAQEEGDX.js", "chunk-OD7655A3.js", "chunk-OF7UA5NW.js", "chunk-ORQYICPV.js", "chunk-P6TP2HV5.js", "chunk-PD3JBV5H.js", "chunk-PQK3QIZ3.js", "chunk-PTRMMWZI.js", "chunk-PWOGPTAH.js", "chunk-Q5MKA3MY.js", "chunk-RDKW2VGE.js", "chunk-RGIZTFYS.js", "chunk-S4VD7RUH.js", "chunk-SOGPZO5C.js", "chunk-STHE4UN7.js", "chunk-T2AB5ZRZ.js", "chunk-TB7SRWKU.js", "chunk-TH4473H5.js", "chunk-TKKX6VYP.js", "chunk-TM53NZLQ.js", "chunk-TVJUKLDQ.js", "chunk-U4YZXK44.js", "chunk-UUADSZPO.js", "chunk-UWW4MDDU.js", "chunk-VNIDMMDB.js", "chunk-VYIYTAN5.js", "chunk-W2K7ZA43.js", "chunk-WQD6CHGH.js", "chunk-WYNBRAWM.js", "chunk-XZXPI4IU.js", "chunk-YIAWIPNW.js", "chunk-YSJ6N7YG.js", "chunk-YVM7QYR5.js", "chunk-ZMM4W7I3.js", "first-5OI32IXJ.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-07fc7452.css", "redline-motor-R4LQ3PAO.js", "shop-ABXMQSKE.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-4DNV22MV.js", "chunk-OD7655A3.js", "chunk-HUAVO3DL.js", "chunk-3HUGHC5L.js", "chunk-BDPMK7MB.js", "chunk-SOGPZO5C.js", "chunk-KJOLTH2I.js", "chunk-HPOUXOXV.js", "chunk-4V4U7KNO.js", "chunk-4KIFN7JH.js", "chunk-EBBGYVJ4.js", "chunk-B5TX75QX.js", "chunk-TB7SRWKU.js", "chunk-A5CPNOS2.js", "chunk-PQK3QIZ3.js", "chunk-I7XWJ4KE.js", "first-5OI32IXJ.js", "chunk-2R7IM3SU.js", "chunk-DDOKNZWV.js", "chunk-EYQ3ECFR.js", "chunk-S4VD7RUH.js", "chunk-VYIYTAN5.js", "chunk-76IWQFB4.js", "chunk-TH4473H5.js", "chunk-YIAWIPNW.js", "chunk-43EBIMAX.js", "chunk-EWDVD62P.js"];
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
