(() => {
  const EMAIL = "jackbullis@bulliscreativeco.com";
  const FORM_URL = "https://bullis-spec-form.jbull46owls.workers.dev/"; // source: worker/spec-form.js

  // Nav border once the page leaves the top (no scroll listener).
  const nav = document.querySelector(".nav");
  const sentinel = document.querySelector(".nav-sentinel");
  if (nav && sentinel && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => nav.classList.toggle("is-scrolled", !e.isIntersecting))
      .observe(sentinel);
  }

  // Only one portfolio video plays at a time.
  const reelVideos = document.querySelectorAll(".reel video");
  reelVideos.forEach((v) => {
    v.addEventListener("play", () => {
      reelVideos.forEach((o) => { if (o !== v) o.pause(); });
    });
  });

  // Hero loop: pause when off screen to save battery and data.
  const hero = document.querySelector(".hero video");
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) hero.play().catch(() => {});
      else hero.pause();
    }).observe(hero);
  }
  if (hero && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    hero.removeAttribute("autoplay");
    hero.pause();
    hero.setAttribute("controls", "");
  }

  // Spec-ad form: validates, then sends the request. If sending fails, offers a filled-in email instead.
  const form = document.getElementById("spec-form");
  const status = document.getElementById("form-status");
  if (form) {
    const required = ["name", "email", "brand"];
    const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

    const check = (name) => {
      const input = form.elements[name];
      const err = document.getElementById(`${input.id}-err`);
      const val = input.value.trim();
      const ok = name === "email" ? emailOk(val) : val.length > 0;
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      if (ok) input.removeAttribute("aria-describedby");
      else input.setAttribute("aria-describedby", err.id);
      err.hidden = ok;
      return ok;
    };

    required.forEach((n) => {
      form.elements[n].addEventListener("blur", () => {
        if (form.elements[n].value) check(n);
      });
      form.elements[n].addEventListener("input", () => {
        if (form.elements[n].getAttribute("aria-invalid") === "true") check(n);
      });
    });

    const button = form.querySelector('button[type="submit"]');
    let sending = false;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sending) return;
      const bad = required.filter((n) => !check(n));
      if (bad.length) {
        form.elements[bad[0]].focus();
        status.textContent = "";
        return;
      }
      const f = Object.fromEntries(new FormData(form));
      const subject = `Free spec ad request: ${f.brand.trim()}`;
      const body = [
        `Name: ${f.name.trim()}`,
        `Email: ${f.email.trim()}`,
        `Brand website: ${f.brand.trim()}`,
        `Product to feature: ${f.product.trim() || "Your pick"}`,
      ].join("\n");
      sending = true;
      button.setAttribute("aria-disabled", "true");
      status.textContent = "Sending\u2026";
      try {
        const res = await fetch(FORM_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(f),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`form ${res.status}`);
        form.reset();
        status.textContent = "Got it. I'll reply by email.";
      } catch {
        const link = document.createElement("a");
        link.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        link.textContent = EMAIL;
        status.replaceChildren("That didn't send. Try again, or email ", link, ".");
      } finally {
        sending = false;
        button.removeAttribute("aria-disabled");
      }
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
