var define_SW_FILES_default = ["app-PT75KEUB.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-276TWSN7.js", "chunk-2BDLXH24.js", "chunk-34VIXDYA.js", "chunk-3IV3PLYO.js", "chunk-4I3QCMVD.js", "chunk-5NEBCFHR.js", "chunk-5XJ7XR5P.js", "chunk-632NTTHH.js", "chunk-64P4ZESN.js", "chunk-6QJ5PD6C.js", "chunk-7NXM7NZP.js", "chunk-7VEH4RAB.js", "chunk-ADLU2KZ7.js", "chunk-B6FOET6X.js", "chunk-B6YGZ2GH.js", "chunk-BAOH5CJF.js", "chunk-BT52PBRQ.js", "chunk-CJ4OBORN.js", "chunk-CJFTBQ4S.js", "chunk-CONQTYVG.js", "chunk-D3KMR4R5.js", "chunk-D3QMOOB5.js", "chunk-DELX5MLC.js", "chunk-GAK5673S.js", "chunk-GOTWHHGH.js", "chunk-GP4TB4BN.js", "chunk-HJDQ5WDQ.js", "chunk-HKELHFIE.js", "chunk-HZXJVWSU.js", "chunk-IDB7QBTO.js", "chunk-IDUOA3YU.js", "chunk-IU3WXXKQ.js", "chunk-J2ZTYWZS.js", "chunk-J325FANB.js", "chunk-J4DEA6SA.js", "chunk-J6R4TQOW.js", "chunk-JTYUNZKA.js", "chunk-KMXG5EH5.js", "chunk-KO3RR6KW.js", "chunk-L5VZBIX4.js", "chunk-LVPA7K6H.js", "chunk-MACE3AAS.js", "chunk-MZOOCVDB.js", "chunk-NT6LG5AT.js", "chunk-O6ZXHHB6.js", "chunk-ODOIW4ZL.js", "chunk-OHIYHRJB.js", "chunk-OMXLS3IV.js", "chunk-OREDQTPH.js", "chunk-P4JM5HGP.js", "chunk-PMFFJNNV.js", "chunk-PSYQSNZR.js", "chunk-PTRV6V6R.js", "chunk-QPKG7HL3.js", "chunk-QPLXZOEA.js", "chunk-QUIOXBPF.js", "chunk-RU7IQ2NN.js", "chunk-SEU35XZF.js", "chunk-SR4XZERS.js", "chunk-SYDTHX2S.js", "chunk-T6XRM46E.js", "chunk-TJAKA3YM.js", "chunk-U6D3VXAT.js", "chunk-UD6RIES5.js", "chunk-X7PAXXXW.js", "chunk-XFUCHTYS.js", "chunk-XGVYARLX.js", "chunk-XNZQDWQX.js", "chunk-YHYDUDDN.js", "chunk-YO2KFQDR.js", "chunk-ZOAYQXSR.js", "chunk-ZVR45KGE.js", "first-YZT5SQPG.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-c516e6bf.css", "redline-motor-R4LQ3PAO.js", "shop-R3PDADJA.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-PT75KEUB.js", "chunk-JTYUNZKA.js", "chunk-3IV3PLYO.js", "chunk-6QJ5PD6C.js", "chunk-D3KMR4R5.js", "chunk-MZOOCVDB.js", "chunk-ZVR45KGE.js", "chunk-IU3WXXKQ.js", "chunk-XNZQDWQX.js", "chunk-XGVYARLX.js", "chunk-B6YGZ2GH.js", "chunk-U6D3VXAT.js", "chunk-XFUCHTYS.js", "chunk-IDB7QBTO.js", "chunk-O6ZXHHB6.js", "chunk-BT52PBRQ.js", "first-YZT5SQPG.js", "chunk-64P4ZESN.js", "chunk-IDUOA3YU.js", "chunk-ODOIW4ZL.js", "chunk-YHYDUDDN.js", "chunk-ZOAYQXSR.js", "chunk-4I3QCMVD.js", "chunk-SEU35XZF.js", "chunk-QPKG7HL3.js", "chunk-PMFFJNNV.js", "chunk-7VEH4RAB.js"];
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
