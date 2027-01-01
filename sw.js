var define_SW_FILES_default = ["app-7666AUDI.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-233GOPSU.js", "chunk-27O6HFNA.js", "chunk-2KOQX3Z3.js", "chunk-2QCLNAHR.js", "chunk-3EVEVPHG.js", "chunk-3HKPI3TM.js", "chunk-3KIEOYOJ.js", "chunk-3ZVRVO3D.js", "chunk-4U7JP2FS.js", "chunk-5AVBWBMI.js", "chunk-6AIRTI7F.js", "chunk-6BCAG65Z.js", "chunk-6LY7FZFI.js", "chunk-6MFPE4BQ.js", "chunk-6ZJCDQGB.js", "chunk-73SP5G3N.js", "chunk-A65GWVBW.js", "chunk-A666LAOE.js", "chunk-ANIY6XRT.js", "chunk-BFEXJBYA.js", "chunk-BX6L4SR3.js", "chunk-CPQ7JLTJ.js", "chunk-DUXJTG43.js", "chunk-E4L6PFSF.js", "chunk-EMBTRA5V.js", "chunk-FCVUPWKE.js", "chunk-FK5C35DH.js", "chunk-FPJNIYW7.js", "chunk-G7FICUA5.js", "chunk-G7U5HTXO.js", "chunk-GAWPNX7A.js", "chunk-HAA4U67E.js", "chunk-HCO3LT7F.js", "chunk-I3YJYAQM.js", "chunk-IBLVOJQA.js", "chunk-IHFM6D45.js", "chunk-IQAPUXJD.js", "chunk-JFYN232P.js", "chunk-JTPE24HO.js", "chunk-K723JQYT.js", "chunk-KD7CPFHB.js", "chunk-KMHEPOMK.js", "chunk-KVRTQRN3.js", "chunk-LCOSUFUB.js", "chunk-LGYYTIF2.js", "chunk-MEHOQFEH.js", "chunk-MVUBUYBS.js", "chunk-N5ZOOAAB.js", "chunk-NPXNZF73.js", "chunk-O5LBPOTG.js", "chunk-O5YUK2U5.js", "chunk-OCVKXJOL.js", "chunk-OEXVPPQ2.js", "chunk-OJ5TWF2F.js", "chunk-OLUN5IZA.js", "chunk-OWFPMMLR.js", "chunk-PNMZQL4U.js", "chunk-PNYYDVN2.js", "chunk-PRAHHQXL.js", "chunk-QC2ARY6U.js", "chunk-R3N43H3Y.js", "chunk-RXHK6NSH.js", "chunk-S52RPJGA.js", "chunk-SLFNQXAM.js", "chunk-SLOMZ3XM.js", "chunk-T4VEVBBW.js", "chunk-U3ZZUWV6.js", "chunk-UJIIRUNR.js", "chunk-UV6LV7HP.js", "chunk-V2V75YA7.js", "chunk-VBXXWX3J.js", "chunk-VCNJPLZO.js", "chunk-VIPKYMPC.js", "chunk-VQ5XG3KQ.js", "chunk-VZEC3CRO.js", "chunk-W2NS5WWW.js", "chunk-W3G7B7JU.js", "chunk-W5WAJWS5.js", "chunk-WPKQGD62.js", "chunk-WYU7BTNL.js", "chunk-X7V7U2EU.js", "chunk-XCKBLXVC.js", "chunk-XIH7IDGT.js", "chunk-YGEP2KLY.js", "chunk-YK5XL46P.js", "chunk-YTLOZIKB.js", "first-LF2X4COH.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-3b5d3f1e.css", "redline-motor-46L5OHT7.js", "shop-3SOJYLJK.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-7666AUDI.js", "chunk-PNMZQL4U.js", "chunk-OWFPMMLR.js", "chunk-A666LAOE.js", "chunk-HCO3LT7F.js", "chunk-E4L6PFSF.js", "chunk-RXHK6NSH.js", "chunk-VZEC3CRO.js", "chunk-HAA4U67E.js", "chunk-WYU7BTNL.js", "chunk-FPJNIYW7.js", "chunk-MEHOQFEH.js", "chunk-YGEP2KLY.js", "chunk-GAWPNX7A.js", "chunk-OCVKXJOL.js", "chunk-2QCLNAHR.js", "chunk-G7FICUA5.js", "chunk-VBXXWX3J.js", "first-LF2X4COH.js", "chunk-3KIEOYOJ.js", "chunk-UV6LV7HP.js", "chunk-BX6L4SR3.js", "chunk-3ZVRVO3D.js", "chunk-T4VEVBBW.js", "chunk-I3YJYAQM.js", "chunk-MVUBUYBS.js", "chunk-6MFPE4BQ.js", "chunk-VQ5XG3KQ.js", "chunk-DUXJTG43.js"];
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
