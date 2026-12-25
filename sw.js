var define_SW_FILES_default = ["app-EDHDXLXP.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-2NJ4YUD6.js", "chunk-2TTSWNSC.js", "chunk-3E7PFPWV.js", "chunk-3TB6DLQ2.js", "chunk-42VTB7YS.js", "chunk-4IUC3NXT.js", "chunk-4KHGSAQ3.js", "chunk-5OV4VM6V.js", "chunk-6ADU422J.js", "chunk-6U6CIUS2.js", "chunk-7D56QR76.js", "chunk-7FJTJ427.js", "chunk-7ILKZYGN.js", "chunk-7VEDHCS2.js", "chunk-A4ILDG4L.js", "chunk-ARMWOUH5.js", "chunk-B7EOSXGS.js", "chunk-BFS2FP24.js", "chunk-CNEZFYLX.js", "chunk-D3P6ZLR5.js", "chunk-DO2U5BXK.js", "chunk-EBZO4LWZ.js", "chunk-EKZTNRY3.js", "chunk-FQKSRU4A.js", "chunk-H2EGMHPT.js", "chunk-HIFCGEGW.js", "chunk-HVKQQNYB.js", "chunk-J4GS5VMX.js", "chunk-KG2QBEAL.js", "chunk-MHV67T22.js", "chunk-MUWI2UXR.js", "chunk-NTJY53JB.js", "chunk-NYWVXIYT.js", "chunk-OPH7A4HS.js", "chunk-PQ5ICPC4.js", "chunk-QMWTPXI7.js", "chunk-QV6GURCQ.js", "chunk-S4ZCOIXP.js", "chunk-SMJGP6C7.js", "chunk-SWKT25OF.js", "chunk-SXRYX7D4.js", "chunk-U4MHW2VY.js", "chunk-UDPMA6PI.js", "chunk-UNLOOVAD.js", "chunk-UTKOWFI6.js", "chunk-UYSUXQ7J.js", "chunk-UZTLCIEI.js", "chunk-V52TQ7R4.js", "chunk-VA5WD7RG.js", "chunk-VPYYWHU7.js", "chunk-VRDSVYXV.js", "chunk-WFF2Y4CL.js", "chunk-XQLSYUKX.js", "chunk-Y4D5DYLG.js", "chunk-YN4GULMM.js", "chunk-YVDQOSPK.js", "chunk-Z2SHEEVN.js", "chunk-ZA3SFTSZ.js", "chunk-ZCVJ6DMP.js", "chunk-ZYRGQRKH.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-7bd8e298.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-07b94758.css", "shop-PKDEYEFU.js"];
var define_SW_FIRST_default = ["app-EDHDXLXP.js", "chunk-UTKOWFI6.js", "chunk-ZA3SFTSZ.js", "chunk-U4MHW2VY.js", "chunk-KG2QBEAL.js", "chunk-NYWVXIYT.js", "chunk-7FJTJ427.js", "chunk-NTJY53JB.js", "chunk-ZCVJ6DMP.js", "chunk-6U6CIUS2.js", "chunk-QV6GURCQ.js", "chunk-4IUC3NXT.js", "chunk-Y4D5DYLG.js", "chunk-3TB6DLQ2.js", "chunk-SWKT25OF.js", "chunk-WFF2Y4CL.js", "chunk-6ADU422J.js", "chunk-QMWTPXI7.js", "chunk-PQ5ICPC4.js", "chunk-UNLOOVAD.js", "chunk-VA5WD7RG.js", "chunk-EBZO4LWZ.js", "chunk-7VEDHCS2.js", "chunk-XQLSYUKX.js", "chunk-D3P6ZLR5.js"];
const OFF = !1, FILES = new Set(define_SW_FILES_default), FIRST = define_SW_FIRST_default, CODE = "home-code-1", PICS = "home-pics-41c889c2", OURS = /^home-(code|pics)-/, HOME = new URL("./", self.location.href), DAY = 864e5, PATIENCE = 2500, ROOM = 5e7, PIECE = 3e6, AGE = 30, KEEP_OLD = 7;
function kindOf(url) {
  if (url.origin !== HOME.origin || !url.pathname.startsWith(HOME.pathname)) return "";
  const at = url.pathname.slice(HOME.pathname.length);
  return at === "" || at === "index.html" ? "page" : /^assets\/[\w-]+-[\w]{8}\.(js|css)$/.test(at) || /^media\/type\/[\w-]+-[0-9a-f]{8}\.woff2$/.test(at) ? url.search ? "" : "code" : /^(media|cases|photos)\/.+\.(webp|avif|jpe?g|png|gif|svg|json|bin)$/i.test(at) ? /^\?(v=)?\d+$/.test(url.search) ? "fixed" : url.search || /\.(json|bin)$/.test(at) ? "" : "pics" : "";
}
const good = (r) => r && r.status === 200 && r.type === "basic", old = (r) => Date.now() - (Date.parse(r.headers.get("date")) || 0), find = (name, url) => caches.open(name).then((c) => c.match(url, { ignoreVary: !0 })).catch(() => {
});
async function put(name, url, r) {
  if (!(+r.headers.get("content-length") > PIECE))
    try {
      await (await caches.open(name)).put(url, r), name === PICS && tidySoon();
    } catch {
      await caches.delete(PICS).catch(() => {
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
