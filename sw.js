var define_SW_FILES_default = ["app-ROP3KOJY.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-222PSQN3.js", "chunk-2LFXJYD3.js", "chunk-3ER7FNES.js", "chunk-3TEEJC74.js", "chunk-4GTCMSCJ.js", "chunk-534SURP5.js", "chunk-53TX5KUD.js", "chunk-55UTMX5J.js", "chunk-5ER2AHYH.js", "chunk-5VEYHJHT.js", "chunk-5YFA7XFP.js", "chunk-64Z43X24.js", "chunk-6S5K7MYW.js", "chunk-7R2O6WMN.js", "chunk-A5AEAEJK.js", "chunk-AL2O43P7.js", "chunk-ATWRMV7B.js", "chunk-BNJ44FMT.js", "chunk-C3MVJORI.js", "chunk-CUL7GDAL.js", "chunk-D3OG5Q3G.js", "chunk-D6FOLCIO.js", "chunk-DM36UAAL.js", "chunk-E6EP72KP.js", "chunk-EQ3JAEFZ.js", "chunk-F5FWMZUA.js", "chunk-FAFVVXYB.js", "chunk-FXXEBXY6.js", "chunk-GCDWE7H3.js", "chunk-GSJHEE6R.js", "chunk-HXMYOUS5.js", "chunk-I3KHKZJL.js", "chunk-IBDDEXIP.js", "chunk-IWEMIJKI.js", "chunk-JEB4U424.js", "chunk-JHL53F3C.js", "chunk-KC5QHQ2U.js", "chunk-KJVM6QSU.js", "chunk-KLDA7SLJ.js", "chunk-KO3QQRA5.js", "chunk-M5FPBPOJ.js", "chunk-MMUA4VJA.js", "chunk-N5YJMRKL.js", "chunk-NBMGJ6L5.js", "chunk-NDLOLZEP.js", "chunk-O64FRLZQ.js", "chunk-OIHDD433.js", "chunk-P4DYNSQG.js", "chunk-QEVSIHC6.js", "chunk-QJ74SEWF.js", "chunk-QNM5KLMO.js", "chunk-SHIWVOAU.js", "chunk-SLROFPLX.js", "chunk-T35VW6JF.js", "chunk-TBHKCF2U.js", "chunk-TIYJ6JVP.js", "chunk-TORSWI2V.js", "chunk-TOZU7YNX.js", "chunk-TSSEKLVY.js", "chunk-U4GS2F2L.js", "chunk-ULSLAVEN.js", "chunk-UOZUEEFO.js", "chunk-UUOLAODW.js", "chunk-VL24G577.js", "chunk-VLYVTFK5.js", "chunk-WURXDWHQ.js", "chunk-WYK4WHLV.js", "chunk-XC5VBIVD.js", "chunk-XMTRJNXA.js", "chunk-XPGEZYMX.js", "chunk-XRIGDPWW.js", "chunk-XTXXCUHN.js", "chunk-Z3IA7AFC.js", "chunk-ZL3XCQPU.js", "chunk-ZUDCET5V.js", "first-PQXLEX4L.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-7d06876d.css", "redline-motor-R4LQ3PAO.js", "shop-DSEE2Q2Z.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-ROP3KOJY.js", "chunk-XC5VBIVD.js", "chunk-5ER2AHYH.js", "chunk-EQ3JAEFZ.js", "chunk-QNM5KLMO.js", "chunk-C3MVJORI.js", "chunk-KLDA7SLJ.js", "chunk-IWEMIJKI.js", "chunk-FXXEBXY6.js", "chunk-7R2O6WMN.js", "chunk-SHIWVOAU.js", "chunk-P4DYNSQG.js", "chunk-WYK4WHLV.js", "chunk-QJ74SEWF.js", "chunk-HXMYOUS5.js", "chunk-ULSLAVEN.js", "first-PQXLEX4L.js", "chunk-T35VW6JF.js", "chunk-5VEYHJHT.js", "chunk-U4GS2F2L.js", "chunk-KO3QQRA5.js", "chunk-55UTMX5J.js", "chunk-XPGEZYMX.js", "chunk-TBHKCF2U.js", "chunk-XRIGDPWW.js", "chunk-VLYVTFK5.js", "chunk-UOZUEEFO.js"];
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
