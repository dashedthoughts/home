var define_SW_FILES_default = ["app-3OW4DBU3.js", "chhat-still-DHK6IRK2.js", "chill-36037ebb.css", "chunk-224FBD2O.js", "chunk-2HCZIE4N.js", "chunk-2ST2I4ZW.js", "chunk-4AO4Z5Q7.js", "chunk-4OLJG73C.js", "chunk-4QUZ5AV5.js", "chunk-6636U3XG.js", "chunk-7D2OGRFK.js", "chunk-7D6VY4I5.js", "chunk-A53R63YC.js", "chunk-ACGO4N6P.js", "chunk-AMSXSKCT.js", "chunk-AQ2NLXIK.js", "chunk-AXZFUZLW.js", "chunk-BIE6PHC2.js", "chunk-BOYIXCK2.js", "chunk-BQI3XXMJ.js", "chunk-BS4PQIAQ.js", "chunk-CMYPL4R2.js", "chunk-CVY2HMI6.js", "chunk-DKJVKIYG.js", "chunk-EGL2EYXX.js", "chunk-EWAXXOVX.js", "chunk-FPWPM2CX.js", "chunk-FVD5NUDG.js", "chunk-FZMVY6CM.js", "chunk-GE4RIGML.js", "chunk-GJBMYNTR.js", "chunk-GUEIFD45.js", "chunk-GVCYZU32.js", "chunk-HJKQPZJK.js", "chunk-HRNM5HSW.js", "chunk-IQIJCKQY.js", "chunk-JCBY6ODF.js", "chunk-JHYTO6KM.js", "chunk-JKKAPQE4.js", "chunk-JUHIT5G5.js", "chunk-KCGX44WP.js", "chunk-KMFGQEGU.js", "chunk-KNZRJPO3.js", "chunk-LB52WVLX.js", "chunk-LE4R5XY2.js", "chunk-LNU7SKLE.js", "chunk-M5GUMB6P.js", "chunk-MV5FODZF.js", "chunk-MYKPCNGB.js", "chunk-N4XVJ7BL.js", "chunk-N5KOUSX3.js", "chunk-N66H34VD.js", "chunk-NMRGCG7G.js", "chunk-O2DF7SP4.js", "chunk-O6YXCMEI.js", "chunk-OD3ISRYJ.js", "chunk-OHIJ4W35.js", "chunk-PAJZI5LR.js", "chunk-PT3NFXFL.js", "chunk-QLELA3ZF.js", "chunk-QU27AYNY.js", "chunk-QUKTE5MX.js", "chunk-RJHFZNYI.js", "chunk-RRY25FN6.js", "chunk-S2AX7HOW.js", "chunk-SC34BBKY.js", "chunk-SNYWIE75.js", "chunk-SSTFJ6SI.js", "chunk-SZJ64PRG.js", "chunk-U3ZVZFAV.js", "chunk-U4ELVH26.js", "chunk-UJUNHJG6.js", "chunk-UNGKONVD.js", "chunk-UOKVNMXI.js", "chunk-V74ST7JR.js", "chunk-VRNQG3UM.js", "chunk-VWRNU3BX.js", "chunk-W7BBTDKL.js", "chunk-WASZDKXW.js", "chunk-X3J4ZQA7.js", "chunk-XAWHC3DT.js", "chunk-XSU5KAGR.js", "chunk-YCXVO3YA.js", "chunk-YXURYIOC.js", "chunk-ZCE52PJ5.js", "chunk-ZF5NNDWO.js", "chunk-ZWXEYLJN.js", "first-6H6LENZC.js", "ito-cdbf4175.css", "kaze-c95dd706.css", "kaze-mix-FBAX5FZC.js", "kumite-b89d11fb.css", "machi-b46bf87b.css", "photo-d63d54aa.css", "play-b05ddfed.css", "redline-motor-Z3TD26OU.js", "shop-R6LAIYFO.js", "speed-af0d11f4.css"];
var define_SW_FIRST_default = ["app-3OW4DBU3.js", "chunk-N5KOUSX3.js", "chunk-LE4R5XY2.js", "chunk-FZMVY6CM.js", "chunk-BOYIXCK2.js", "chunk-ZCE52PJ5.js", "chunk-JCBY6ODF.js", "chunk-W7BBTDKL.js", "chunk-GJBMYNTR.js", "chunk-ZWXEYLJN.js", "chunk-ZF5NNDWO.js", "chunk-7D2OGRFK.js", "chunk-AMSXSKCT.js", "chunk-HRNM5HSW.js", "chunk-QLELA3ZF.js", "chunk-KMFGQEGU.js", "chunk-OD3ISRYJ.js", "chunk-AQ2NLXIK.js", "first-6H6LENZC.js", "chunk-BQI3XXMJ.js", "chunk-SSTFJ6SI.js", "chunk-QUKTE5MX.js", "chunk-YXURYIOC.js", "chunk-S2AX7HOW.js", "chunk-6636U3XG.js", "chunk-A53R63YC.js", "chunk-LNU7SKLE.js", "chunk-VRNQG3UM.js", "chunk-EWAXXOVX.js"];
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
