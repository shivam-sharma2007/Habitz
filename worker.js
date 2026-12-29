/* SETUP (one time)
1. GitHub: make a repo, add index.html, turn on Settings > Pages.
2. In that repo create a branch named "data".
3. GitHub > Developer settings > Fine-grained token: only this repo, Contents = Read and write.
4. Cloudflare > Workers > create a Worker, paste this file, deploy.
5. Worker > Settings > Variables and secrets, add:
   REPO      yourusername/yourrepo
   GH_TOKEN  the token (as a Secret)
   USERS     {"tharun":"pick-a-code","friend":"another-code"}   (as a Secret)
6. Put the Worker URL in  const API=""  in index.html and upload it again.
*/
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": "*" };
    const reply = (body, status = 200) => Response.json(body, { status, headers: cors });
    const url = `https://api.github.com/repos/${env.REPO}/contents/scores.json`;
    const headers = { Authorization: `Bearer ${env.GH_TOKEN}`, "User-Agent": "arena" };
    const load = async () => {
      const r = await fetch(url + "?ref=data", { headers, cache: "no-store" });
      if (r.status === 404) return { data: {} };
      if (!r.ok) throw Error("GitHub read failed " + r.status);
      const f = await r.json();
      return { data: JSON.parse(atob(f.content.replace(/\n/g, ""))), sha: f.sha };
    };
    try {
      if (req.method === "GET") return reply((await load()).data);
      if (req.method !== "POST") return reply({ error: "Not allowed" }, 405);
      const b = JSON.parse(await req.text());
      const users = JSON.parse(env.USERS);
      if (!Object.hasOwn(users, b.name) || users[b.name] !== b.pass)
        return reply({ error: "Wrong nickname or passcode" }, 401);
      const formats = { w: /^(0[1-9]|1[0-2])-[1-5]$/, m: /^(0[1-9]|1[0-2])$/, y: /^2027$/ };
      for (const p in formats) {
        const [id, v] = b[p] || [];
        if (!formats[p].test(id) || !Number.isInteger(v) || v < 0 || v > 5000)
          return reply({ error: "Invalid score" }, 400);
      }
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data, sha } = await load();
        const me = (data[b.name] ||= { w: {}, m: {}, y: {} });
        for (const p in formats) me[p][b[p][0]] = b[p][1];
        const r = await fetch(url, {
          method: "PUT",
          headers,
          body: JSON.stringify({ message: "score: " + b.name, branch: "data", sha, content: btoa(JSON.stringify(data)) }),
        });
        if (r.ok) return reply(data);
        if (r.status !== 409) throw Error("GitHub write failed " + r.status);
      }
      return reply({ error: "Busy, try again" }, 409);
    } catch (e) {
      return reply({ error: e.message }, 500);
    }
  },
};
