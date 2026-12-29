var define_SW_FILES_default = ["app-2AOUCMIX.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-2PTCMJER.js", "chunk-3LEOWMNM.js", "chunk-46OU33UV.js", "chunk-4KHVAN2J.js", "chunk-4R2D4AJL.js", "chunk-4WIEWVPW.js", "chunk-5HPFZE5C.js", "chunk-5IRYFVGO.js", "chunk-5JA6KNNT.js", "chunk-5NCCDJRB.js", "chunk-5OOUOT3T.js", "chunk-5XBRXDRL.js", "chunk-67JSRL7Z.js", "chunk-6AWXJOCX.js", "chunk-6JHGVMRG.js", "chunk-6OHZDPYO.js", "chunk-724QMAF3.js", "chunk-A3FN2QLW.js", "chunk-AHHQSGX7.js", "chunk-ARPFMLDZ.js", "chunk-B6KSPDQ2.js", "chunk-BXW5ZGC6.js", "chunk-C2PMXMNE.js", "chunk-C7JNVZHQ.js", "chunk-CQN2VLWD.js", "chunk-CV35CMOQ.js", "chunk-D3KZNJFG.js", "chunk-DIX2HHYD.js", "chunk-DZ4T4HHU.js", "chunk-EMIFUNLS.js", "chunk-FOC3DHL3.js", "chunk-G7HESNEA.js", "chunk-H6TNABC6.js", "chunk-HJ2B32TD.js", "chunk-IADNLYME.js", "chunk-IF4EZ45X.js", "chunk-IIUKQRYA.js", "chunk-IOAZNC3Q.js", "chunk-IW3R3WFR.js", "chunk-J3U7R4EH.js", "chunk-JOVXNANK.js", "chunk-LPLRIYKP.js", "chunk-M5QUUOBL.js", "chunk-MR32XNJH.js", "chunk-NOEIFX7G.js", "chunk-NZOEHSHZ.js", "chunk-OBN4G4YY.js", "chunk-OGK4JQUY.js", "chunk-OYGOJMLP.js", "chunk-PA4SAJ4G.js", "chunk-PBDL5VXW.js", "chunk-PHUM2XAX.js", "chunk-PT2Z7BRX.js", "chunk-QAEA2LIP.js", "chunk-QE3LKZNO.js", "chunk-QUIBDJ2I.js", "chunk-QXWGSOPS.js", "chunk-RTOFPHBP.js", "chunk-T7H64ZD3.js", "chunk-TAYUD4YJ.js", "chunk-TRDCF6WD.js", "chunk-UNEMTQSD.js", "chunk-V3VIDOM2.js", "chunk-VHM2ZGY6.js", "chunk-VZ3KUEDI.js", "chunk-WIIXSALZ.js", "chunk-YZILIPSZ.js", "chunk-Z4JAQUMH.js", "chunk-ZBGQ6PUC.js", "chunk-ZHO42S4M.js", "first-SUQ4H2W5.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-5c090dce.css", "redline-motor-PG572WWR.js", "shop-CEDEVAOX.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-2AOUCMIX.js", "chunk-G7HESNEA.js", "chunk-TRDCF6WD.js", "chunk-D3KZNJFG.js", "chunk-VHM2ZGY6.js", "chunk-6JHGVMRG.js", "chunk-PT2Z7BRX.js", "chunk-VZ3KUEDI.js", "chunk-IW3R3WFR.js", "chunk-IADNLYME.js", "chunk-B6KSPDQ2.js", "chunk-OGK4JQUY.js", "chunk-M5QUUOBL.js", "chunk-5HPFZE5C.js", "chunk-3LEOWMNM.js", "chunk-Z4JAQUMH.js", "first-SUQ4H2W5.js", "chunk-OBN4G4YY.js", "chunk-724QMAF3.js", "chunk-ZHO42S4M.js", "chunk-LPLRIYKP.js", "chunk-4R2D4AJL.js", "chunk-IOAZNC3Q.js", "chunk-J3U7R4EH.js", "chunk-QE3LKZNO.js", "chunk-ARPFMLDZ.js", "chunk-FOC3DHL3.js"];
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
