(() => {
  const EMAIL = "jackbullis@bulliscreativeco.com";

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

  // Spec-ad form: validates, then opens the visitor's email app with a filled-in message.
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

    form.addEventListener("submit", (e) => {
      e.preventDefault();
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
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.innerHTML = `Your email app should open with this filled in. If it didn't, email <a href="mailto:${EMAIL}">${EMAIL}</a>.`;
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
