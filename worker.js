/* Cloudflare Worker. Variables: REPO (user/repo), GH_TOKEN (secret), USERS (secret, {"name":"passcode"}).
   The repo needs a branch called "data". Data is kept in scores.json and profiles.json. */
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": "*" };
    const reply = (body, status = 200) => Response.json(body, { status, headers: cors });
    const headers = { Authorization: `Bearer ${env.GH_TOKEN}`, "User-Agent": "habitz" };
    const url = (file) => `https://api.github.com/repos/${env.REPO}/contents/${file}`;
    const enc = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))));
    const dec = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), (c) => c.charCodeAt(0))));
    const load = async (file) => {
      const r = await fetch(url(file) + "?ref=data", { headers, cache: "no-store" });
      if (r.status === 404) return { data: {} };
      if (!r.ok) throw Error("GitHub read failed " + r.status);
      const f = await r.json();
      return { data: dec(f.content), sha: f.sha };
    };
    const update = async (file, change) => {
      for (let i = 0; i < 3; i++) {
        const { data, sha } = await load(file);
        change(data);
        const r = await fetch(url(file), { method: "PUT", headers, body: JSON.stringify({ message: "update " + file, branch: "data", sha, content: enc(data) }) });
        if (r.ok) return;
        if (r.status !== 409) throw Error("GitHub write failed " + r.status);
      }
      throw Error("Busy, try again");
    };
    const all = async () => {
      const [s, p] = await Promise.all([load("scores.json"), load("profiles.json")]);
      const out = s.data;
      for (const name in p.data) (out[name] ||= {}).pf = p.data[name];
      return out;
    };
    try {
      if (req.method === "GET") return reply(await all());
      if (req.method !== "POST") return reply({ error: "Not allowed" }, 405);
      const b = JSON.parse(await req.text());
      const users = JSON.parse(env.USERS);
      if (!Object.hasOwn(users, b.name) || users[b.name] !== b.pass) return reply({ error: "Wrong nickname or passcode" }, 401);
      if (b.profile) {
        const { a, bio, ref } = b.profile;
        await update("profiles.json", (d) => {
          const old = d[b.name];
          const invited = !old && ref !== b.name && Object.hasOwn(users, ref) ? ref : "";
          d[b.name] = { a: [0, 1, 2, 3, 4].includes(a) ? a : 3, bio: String(bio || "").slice(0, 60), ref: old ? old.ref : invited };
        });
      } else {
        const formats = { w: /^(0[1-9]|1[0-2])-[1-5]$/, m: /^(0[1-9]|1[0-2])$/, y: /^20\d\d$/ };
        for (const p in formats) {
          const [id, v] = b[p] || [];
          if (!formats[p].test(id) || !Number.isInteger(v) || v < 0 || v > 5000) return reply({ error: "Invalid score" }, 400);
        }
        await update("scores.json", (d) => {
          const me = (d[b.name] ||= { w: {}, m: {}, y: {} });
          for (const p in formats) me[p][b[p][0]] = b[p][1];
        });
      }
      return reply(await all());
    } catch (e) {
      return reply({ error: e.message }, 500);
    }
  },
};
