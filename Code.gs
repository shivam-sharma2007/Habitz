const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const day = back => Utilities.formatDate(new Date(Date.now() - back * 864e5), "Asia/Kolkata", "yyyy-MM-dd");
function tab(name, head) {
  const s = SpreadsheetApp.getActive();
  let t = s.getSheetByName(name);
  if (!t) { t = s.insertSheet(name); t.appendRow(head); t.setFrozenRows(1); }
  return t;
}
const users = () => tab("users", ["name", "pin", "public", "state", "push", "message", "week", "month", "year", "last seen"]);
const rows = () => users().getDataRange().getValues().slice(1);
const hash = t => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t));
const board = () => rows().reduce((o, r) => (o[r[0]] = JSON.parse(r[2]), o), {});

/* Run setup() once from the editor. It creates the tabs, keys and the 5 minute timer. */
function setup() {
  users();
  const t = tab("notifications", ["time (24h)", "who", "title", "message", "on"]);
  if (t.getLastRow() < 2) {
    const P = [
      ["08:00", "missed1", "Your streak can still be saved", ["Yesterday slipped. Open Habitz and fill it in.", "One missed day is just a pause. Resume today.", "A streak freeze is waiting if you need it.", "Start small. Tick one habit now."]],
      ["08:00", "missed3", "We saved your spot", ["A tracker works best on the hard weeks. Come back for one habit.", "No guilt. Just tick one thing today.", "Small habits, followed daily, change a year."]],
      ["21:30", "done", "Well done today", ["You showed up. That is how it is built.", "Another day in the bag. Sleep well.", "Your future self says thanks."]],
      ["21:30", "pending", "Before you sleep", ["A few habits are still open today.", "Two minutes now keeps the chain alive.", "Close the day strong."]],
      ["23:00", "nothing", "Your streak ends at midnight", ["Tick one habit to keep it.", "One tap saves your streak."]]];
    P.forEach(p => p[3].forEach(m => t.appendRow(["'" + p[0], p[1], p[2], m, "yes"])));
  }
  const pr = PropertiesService.getScriptProperties();
  if (!pr.getProperty("d")) pr.setProperty("d", hex(rnd()));
  ScriptApp.getProjectTriggers().forEach(x => ScriptApp.deleteTrigger(x));
  ScriptApp.newTrigger("notify").timeBased().everyMinutes(5).create();
}

/* Web push signing (P-256) */
const B = x => BigInt(x), P = B("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
  N = B("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
  G = [B("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"), B("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5")];
const mod = (a, m) => ((a % m) + m) % m;
function inv(a, m) { let x = B(0), u = B(1), b = m; a = mod(a, m); while (a) { const q = b / a; [b, a] = [a, b - q * a]; [x, u] = [u, x - q * u]; } return mod(x, m); }
function add(p, q) {
  if (!p) return q; if (!q) return p;
  if (p[0] === q[0] && p[1] !== q[1]) return null;
  const l = p[0] === q[0] ? mod((B(3) * p[0] * p[0] - B(3)) * inv(B(2) * p[1], P), P) : mod((q[1] - p[1]) * inv(q[0] - p[0], P), P);
  const x = mod(l * l - p[0] - q[0], P);
  return [x, mod(l * (p[0] - x) - p[1], P)];
}
function mul(k, p) { let r = null; while (k) { if (k & B(1)) r = add(r, p); p = add(p, p); k >>= B(1); } return r; }
const hex = n => n.toString(16).padStart(64, "0");
const bytes = n => hex(n).match(/../g).map(h => parseInt(h, 16));
const num = a => B("0x" + a.map(b => (b & 255).toString(16).padStart(2, "0")).join(""));
const b64 = a => Utilities.base64EncodeWebSafe(a.map(b => (b > 127 ? b - 256 : b))).replace(/=+$/, "");
const sha = t => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t);
const rnd = () => mod(num(sha(Utilities.getUuid() + Utilities.getUuid())), N - B(1)) + B(1);
function secret() {
  const pr = PropertiesService.getScriptProperties();
  if (!pr.getProperty("d")) pr.setProperty("d", hex(rnd()));
  return B("0x" + pr.getProperty("d"));
}
function push(endpoint, token, key) {
  return UrlFetchApp.fetch(endpoint, { method: "post", muteHttpExceptions: true, headers: { Authorization: "vapid t=" + token + ", k=" + key, TTL: "43200", Urgency: "high" } }).getResponseCode();
}
function publicKey() { const q = mul(secret(), G); return b64([4].concat(bytes(q[0]), bytes(q[1]))); }
function jwt(aud) {
  const enc = o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, "");
  const data = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud: aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: "mailto:habitz@example.com" });
  const d = secret(), k = rnd(), r = mod(mul(k, G)[0], N), s = mod(inv(k, N) * (num(sha(data)) + r * d), N);
  return data + "." + b64(bytes(r).concat(bytes(s)));
}

/* Sends every notification that became due since the last run */
function notify() {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const pr = PropertiesService.getScriptProperties();
    const hm = Utilities.formatDate(new Date(), "Asia/Kolkata", "HH:mm"), today = day(0);
    let last = pr.getProperty("last") || "";
    last = last.slice(0, 10) === today ? last.slice(11) : "00:00";
    pr.setProperty("last", today + " " + hm);
    const due = v => {
      const m = String(v).match(/(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap]m)?/i);
      if (!m) return false;
      const h = m[3] ? (+m[1] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0) : +m[1];
      const t = String(h).padStart(2, "0") + ":" + m[2];
      return t > last && t <= hm;
    };
    const list = tab("notifications", []).getDataRange().getDisplayValues().slice(1).filter(n => n[4].toLowerCase() === "yes" && due(n[0]));
    const key = publicKey(), tokens = {};
    rows().forEach((r, i) => {
      if (!r[4]) return;
      const s = JSON.parse(r[3] || "{}"), done = d => Object.keys((s.D || {})[d] || {}).filter(h => h !== "ai" && s.D[d][h]).length;
      const is = { all: true, done: done(today) >= 5, pending: done(today) > 0 && done(today) < 5, nothing: done(today) === 0 && done(day(1)) > 0, missed1: done(day(1)) === 0 && done(day(2)) + done(day(3)) > 0, missed3: !done(today) && !done(day(1)) && !done(day(2)) && !done(day(3)) };
      if (done(today) === 0) is.pending = !is.missed3;
      let pick = list.filter(n => is[n[1].toLowerCase()]);
      (s.custom || []).concat(Object.keys(s.h || {}).map(id => Object.assign({ id: id }, s.h[id]))).forEach(h => {
        const ticked = d => ((s.D || {})[d] || {})[h.id] || ((s.C || {})[d] || {})[h.id];
        if (h.rem && due(h.rem) && !ticked(today) && (h.mode !== "miss" || !ticked(day(1)))) pick = [["", "all", h.label, "Time for your habit.", "yes"]].concat(pick);
      });
      if (!pick.length) return;
      const own = pick.filter(n => n[1].toLowerCase() === "all"), n = own.length ? own[0] : pick[Math.floor(Math.random() * pick.length)];
      users().getRange(i + 2, 6).setValue(JSON.stringify({ title: n[2], body: n[3] }));
      const aud = r[4].match(/^https:\/\/[^\/]+/)[0];
      tokens[aud] = tokens[aud] || jwt(aud);
      const code = push(r[4], tokens[aud], key);
      console.log(r[0] + " " + code);
      if (code === 404 || code === 410) users().getRange(i + 2, 5).setValue("");
    });
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  try { return get(e.parameter); } catch (x) { return out({ error: "Script error: " + x.message }); }
}
function get(q) {
  if (q.v) return out({ v: 5 });
  if (q.t) return out({ today: day(0) });
  if (q.k) return out({ key: publicKey() });
  if (q.msg) { const r = rows().find(x => x[4] === q.msg); return out(r && r[5] ? JSON.parse(r[5]) : {}); }
  return out(board());
}
function score(s) {
  const year = day(0).slice(0, 4), month = day(0).slice(5, 7), week = d => Math.ceil(d / 7);
  const thisWeek = week(+day(0).slice(8)), t = { w: 0, m: 0, y: 0 };
  const put = (k, p) => { t.y += p; if (k.slice(5, 7) === month) { t.m += p; if (week(+k.slice(8)) === thisWeek) t.w += p; } };
  let run = 0, best = 0;
  for (let d = new Date(year + "-01-01T00:00:00Z"); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const k = d.toISOString().slice(0, 10);
    if (k > day(0)) break;
    const c = Object.keys(s.D[k] || {}).filter(h => h !== "ai" && s.D[k][h] === true).length;
    if (!c) { if (k !== day(0) && !s.frozen[k]) run = 0; continue; }
    run++; best = Math.max(best, run);
    put(k, Math.min(12, c + (c === 8 ? 2 : 0) + (run >= 7 ? 2 : run >= 3 ? 1 : 0)));
  }
  Object.keys(s.claims).filter(k => k.slice(0, 4) === year).forEach(k => put(k, s.claims[k]));
  [[3, 5], [7, 10], [30, 40], [100, 100]].forEach(m => { if (best >= m[0]) t.y += m[1]; });
  return { w: { [month + "-" + thisWeek]: t.w }, m: { [month]: t.m }, y: { [year]: t.y } };
}
// Only today and yesterday can change. Older days stay as the server already has them.
function merge(old, sent) {
  const s = Object.assign({}, sent, { D: old.D || {}, claims: old.claims || {}, frozen: old.frozen || {} });
  [day(0), day(1)].forEach(k => { if (sent.D && sent.D[k]) s.D[k] = sent.D[k]; });
  if (sent.claims && sent.claims[day(0)] && !s.claims[day(0)]) {
    let n = 1;
    while (s.claims[day(n)]) n++;
    s.claims[day(0)] = n % 7 === 0 ? 5 : 1;
  }
  Object.keys(sent.frozen || {}).filter(k => k < day(0) && k >= day(4)).forEach(k => s.frozen[k] = 1);
  s.spent = Math.max(Number(old.spent) || 0, Number(sent.spent) || 0);
  return s;
}
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents), name = String(b.name || "").trim();
    if (!/^[A-Za-z0-9 _-]{2,20}$/.test(name) || !/^\d{6}$/.test(b.pass)) return out({ error: "Use a simple nickname and a 6-digit PIN" });
    const all = rows(), i = all.findIndex(r => String(r[0]).toLowerCase() === name.toLowerCase());
    const pin = hash(name.toLowerCase() + b.pass);
    if (i >= 0 && all[i][1] !== pin) return out({ error: "Wrong PIN, or that nickname is taken" });
    if (b.load) return out(i < 0 ? { error: "No account found" } : { state: JSON.parse(all[i][3]) });
    if (b.sub) {
      if (i < 0) return out({ error: "Save your account first" });
      if (!/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com|web\.push\.apple\.com)\//.test(b.sub)) return out({ error: "Unknown push service" });
      users().getRange(i + 2, 5, 1, 2).setValues([[b.sub, JSON.stringify({ title: "Reminders are on", body: "Habitz will keep you on track." })]]);
      SpreadsheetApp.flush();
      try { if (!ScriptApp.getProjectTriggers().length) ScriptApp.newTrigger("notify").timeBased().everyMinutes(5).create(); } catch (x) {}
      return out({ code: push(b.sub, jwt(b.sub.match(/^https:\/\/[^\/]+/)[0]), publicKey()) });
    }
    const me = i < 0 ? { pf: { a: 3, bio: "", ref: "", img: -1 } } : JSON.parse(all[i][2]);
    const old = i < 0 ? {} : JSON.parse(all[i][3]);
    const state = merge(old, b.state || old);
    const p = b.profile || me.pf;
    const ref = me.pf.ref || (all.some(r => r[0] === p.ref) && p.ref !== name ? p.ref : "");
    me.pf = { a: Number(p.a) || 0, bio: String(p.bio || "").slice(0, 60), ref: ref, img: p.img >= 0 && p.img < 10 ? Math.floor(p.img) : -1 };
    Object.assign(me, score(state));
    const first = o => Object.values(o)[0];
    users().getRange(i < 0 ? all.length + 2 : i + 2, 1, 1, 10).setValues([[i < 0 ? name : all[i][0], pin, JSON.stringify(me), JSON.stringify(state),
      i < 0 ? "" : all[i][4] || "", i < 0 ? "" : all[i][5] || "", first(me.w), first(me.m), first(me.y), new Date()]]);
    return out(board());
  } catch (x) { return out({ error: "Script error: " + x.message }); }
  finally { lock.releaseLock(); }
}
