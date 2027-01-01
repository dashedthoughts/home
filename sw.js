var define_SW_FILES_default = ["app-TNEVME4K.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-25Y3Z7AG.js", "chunk-264SCAAT.js", "chunk-3444YXSF.js", "chunk-34WFY2UH.js", "chunk-3AQMNR7X.js", "chunk-4CGQI76T.js", "chunk-4PB54HMD.js", "chunk-4PBCKKNY.js", "chunk-535C2UTV.js", "chunk-57IY5W6P.js", "chunk-5GMLVL3R.js", "chunk-752IXCGM.js", "chunk-75TYVJFC.js", "chunk-7IL7G4MK.js", "chunk-7TUZ62AK.js", "chunk-7YTLD4Y3.js", "chunk-AAYJIEOZ.js", "chunk-BBR2HETS.js", "chunk-BCYL7RIT.js", "chunk-BDIOMAK3.js", "chunk-BISSVPJE.js", "chunk-C3LKFKF6.js", "chunk-CQ7SUQIN.js", "chunk-D6A5UHSZ.js", "chunk-DWNI326N.js", "chunk-E2SKJSOD.js", "chunk-F4FE3NLR.js", "chunk-FQJMAYST.js", "chunk-FZ4JLUGM.js", "chunk-GGLRFAMW.js", "chunk-GNN46IVW.js", "chunk-GSOXVWT4.js", "chunk-GUEGAOEH.js", "chunk-GUSYRR2D.js", "chunk-HFCHS6WT.js", "chunk-I4CVAFLS.js", "chunk-ICIJ467V.js", "chunk-IKVM3HAS.js", "chunk-IX7PDLW5.js", "chunk-JDKNVC4E.js", "chunk-JHG53DIQ.js", "chunk-JRU3IGYQ.js", "chunk-K6HUZPV5.js", "chunk-KEOKDR5Q.js", "chunk-KJG7Q5IT.js", "chunk-KKFGX5CA.js", "chunk-KOSUYBUT.js", "chunk-KSGAGWWX.js", "chunk-L4HNPSTQ.js", "chunk-LAH7U6IG.js", "chunk-LAOC7I2G.js", "chunk-LML2BFMN.js", "chunk-LMQWZW65.js", "chunk-LNURIQXR.js", "chunk-LOLNTTFJ.js", "chunk-N2CE72SW.js", "chunk-NRUQ5ARV.js", "chunk-OKOODWEU.js", "chunk-P2GLYQLF.js", "chunk-P7WGKGIA.js", "chunk-PHKMQNOD.js", "chunk-PMIILORK.js", "chunk-PNONMHQN.js", "chunk-PZ2Z3O53.js", "chunk-RBCQKJCN.js", "chunk-RN6FOKUP.js", "chunk-RV3JOCUR.js", "chunk-RZ2BWJJN.js", "chunk-SCJLZKBA.js", "chunk-SMP4DMNW.js", "chunk-T2GM6C3T.js", "chunk-TKCEORZA.js", "chunk-TSOCDRYY.js", "chunk-U2GJDNYI.js", "chunk-VOOV2RJR.js", "chunk-VT4KLAZF.js", "chunk-VVXJQCRN.js", "chunk-VWKRHOJ5.js", "chunk-WAFF6UUB.js", "chunk-XK26E3ZH.js", "chunk-YLGTXMHA.js", "chunk-Z2AL7QGC.js", "chunk-Z4AL3D62.js", "chunk-ZRWHQL4S.js", "first-M4VEK5V4.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-c74c3420.css", "redline-motor-Z3TD26OU.js", "shop-KS4RVFYE.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-TNEVME4K.js", "chunk-HFCHS6WT.js", "chunk-57IY5W6P.js", "chunk-SMP4DMNW.js", "chunk-P7WGKGIA.js", "chunk-BCYL7RIT.js", "chunk-GUSYRR2D.js", "chunk-7YTLD4Y3.js", "chunk-3444YXSF.js", "chunk-RN6FOKUP.js", "chunk-E2SKJSOD.js", "chunk-BBR2HETS.js", "chunk-VVXJQCRN.js", "chunk-KSGAGWWX.js", "chunk-LML2BFMN.js", "chunk-Z4AL3D62.js", "chunk-K6HUZPV5.js", "chunk-4PB54HMD.js", "first-M4VEK5V4.js", "chunk-TKCEORZA.js", "chunk-75TYVJFC.js", "chunk-F4FE3NLR.js", "chunk-P2GLYQLF.js", "chunk-WAFF6UUB.js", "chunk-SCJLZKBA.js", "chunk-TSOCDRYY.js", "chunk-535C2UTV.js", "chunk-KJG7Q5IT.js", "chunk-AAYJIEOZ.js"];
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
