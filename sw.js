var define_SW_FILES_default = ["app-M7UH5CDV.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-2OCDEQY6.js", "chunk-2XVTQZZV.js", "chunk-2ZJJYWO7.js", "chunk-36T7GR7P.js", "chunk-3I5PNGGV.js", "chunk-3OJCG5M5.js", "chunk-3PX5SFXS.js", "chunk-4ANJMNK5.js", "chunk-4JIEVMVT.js", "chunk-4JYSI2XA.js", "chunk-4OEVA73J.js", "chunk-54P5I5RE.js", "chunk-5Q37TAZQ.js", "chunk-5XS6VAPZ.js", "chunk-62O7ZY5F.js", "chunk-6FJE5IHJ.js", "chunk-7AX3SAK7.js", "chunk-7KMCGH5O.js", "chunk-7PTSTGU2.js", "chunk-7PUQXA7X.js", "chunk-AFHOPXGI.js", "chunk-ALGUDJZV.js", "chunk-B2XWGA27.js", "chunk-BXC5DN6S.js", "chunk-CYXBANVI.js", "chunk-DEGNYXZM.js", "chunk-DJWSMWOO.js", "chunk-DMYZHNRE.js", "chunk-DTBM6SAV.js", "chunk-E3C5D6VB.js", "chunk-EPESEHYP.js", "chunk-EUXYNMSD.js", "chunk-F7ORTMVK.js", "chunk-FBGGQNYI.js", "chunk-FJL2ZHYA.js", "chunk-FKI2ABE5.js", "chunk-FOAYETDE.js", "chunk-GAHTUYNN.js", "chunk-GVRXPSN6.js", "chunk-H6THD2IA.js", "chunk-HCCP5F7Y.js", "chunk-JTTDAZF7.js", "chunk-JYTRKTXL.js", "chunk-KC2BODD7.js", "chunk-KXWQEXSO.js", "chunk-LEUJUDNP.js", "chunk-LGL7DCL4.js", "chunk-LMWCSE3M.js", "chunk-M4VHJS3D.js", "chunk-MA36LVHD.js", "chunk-MJKHIUQP.js", "chunk-N2VRPPYQ.js", "chunk-N43UOZBB.js", "chunk-NSXAP4PV.js", "chunk-PSOKGEKI.js", "chunk-Q4CTONXE.js", "chunk-QF3BOEH5.js", "chunk-QRPCRJBQ.js", "chunk-RRYRZJJT.js", "chunk-RTNGWIAT.js", "chunk-SENYA6QG.js", "chunk-SHHPZLPP.js", "chunk-T22T7OQR.js", "chunk-T34XPWNI.js", "chunk-TBOBAI43.js", "chunk-USANYU2I.js", "chunk-USXVZTR4.js", "chunk-UZOQWPO3.js", "chunk-VOCHKHT5.js", "chunk-VQ4LVGAH.js", "chunk-WE672RI4.js", "chunk-WK463JU7.js", "chunk-WTM6YK47.js", "chunk-WV6472XK.js", "chunk-X2TFSUI6.js", "chunk-X7PBE75F.js", "chunk-XF3VTXRX.js", "chunk-XRCCQCXY.js", "chunk-Y66LGBW7.js", "chunk-YAC32IAI.js", "chunk-YIEVTR4F.js", "chunk-ZG56VBU7.js", "chunk-ZNYM2FXU.js", "chunk-ZS5P3ZUK.js", "chunk-ZSOPIY5S.js", "first-NKOTGIWD.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-ac51c609.css", "redline-motor-46L5OHT7.js", "shop-JFMHLBKI.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-M7UH5CDV.js", "chunk-7PUQXA7X.js", "chunk-62O7ZY5F.js", "chunk-5Q37TAZQ.js", "chunk-WE672RI4.js", "chunk-ZSOPIY5S.js", "chunk-B2XWGA27.js", "chunk-QF3BOEH5.js", "chunk-4OEVA73J.js", "chunk-WV6472XK.js", "chunk-T34XPWNI.js", "chunk-7PTSTGU2.js", "chunk-X2TFSUI6.js", "chunk-VQ4LVGAH.js", "chunk-SHHPZLPP.js", "chunk-ALGUDJZV.js", "chunk-E3C5D6VB.js", "chunk-4JIEVMVT.js", "first-NKOTGIWD.js", "chunk-DJWSMWOO.js", "chunk-EUXYNMSD.js", "chunk-4ANJMNK5.js", "chunk-USXVZTR4.js", "chunk-FKI2ABE5.js", "chunk-MA36LVHD.js", "chunk-F7ORTMVK.js", "chunk-YAC32IAI.js", "chunk-7AX3SAK7.js", "chunk-Y66LGBW7.js"];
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
