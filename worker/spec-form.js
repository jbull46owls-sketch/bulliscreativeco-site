// Cloudflare Worker "bullis-spec-form": receives the "Get a free spec ad" form
// and emails it to Jack. Deployed separately from the GitHub Pages site, so
// editing this file does not change the live Worker until it is redeployed.
//
// Bindings (set on the Worker, not in this public repo):
//   EMAIL    send_email, limited to Jack's verified address
//   MAIL_TO  that address
//   LIMITER  ratelimit, 5 requests per minute per IP

const ORIGINS = ["https://bulliscreativeco.com", "https://www.bulliscreativeco.com"];
const FROM = { email: "form@bulliscreativeco.com", name: "Bullis Creative website" };
const LIMITS = { name: 100, email: 200, brand: 200, product: 300 };

const oneLine = (v, max) =>
  (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim().slice(0, max);

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!ORIGINS.includes(origin)) return new Response("Forbidden", { status: 403 });

    const cors = { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    const reply = (status, body) => Response.json(body, { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }
    if (request.method !== "POST") return reply(405, { ok: false, error: "method" });

    const { success } = await env.LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
    if (!success) return reply(429, { ok: false, error: "rate" });

    let data;
    try {
      const text = await request.text();
      if (text.length > 5000) return reply(413, { ok: false, error: "size" });
      data = JSON.parse(text);
    } catch {
      return reply(400, { ok: false, error: "json" });
    }
    if (!data || typeof data !== "object") return reply(400, { ok: false, error: "json" });

    // Hidden field that people never see. Bots fill it in; pretend it worked.
    if (data.hp_check) return reply(200, { ok: true });

    const f = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, oneLine(data[k], max)]));
    if (!f.name || !f.brand || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(f.email)) {
      return reply(400, { ok: false, error: "fields" });
    }

    try {
      await env.EMAIL.send({
        from: FROM,
        to: env.MAIL_TO,
        replyTo: f.email,
        subject: `Free spec ad request: ${f.brand}`,
        text: [
          `Name: ${f.name}`,
          `Email: ${f.email}`,
          `Brand website: ${f.brand}`,
          `Product to feature: ${f.product || "Your pick"}`,
          "",
          "Sent from the form on bulliscreativeco.com. Reply to this email to answer them.",
        ].join("\n"),
      });
    } catch (err) {
      console.error("send failed", err?.code, err?.message);
      return reply(502, { ok: false, error: "send" });
    }
    return reply(200, { ok: true });
  },
};
