/* =========================================================
   Tanmay Pawar — portfolio interactions
   GSAP + ScrollTrigger + Lenis, plus a hand-written WebGL shader.
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const hasGSAP = typeof gsap !== "undefined";
  const lerp = (a, b, n) => a + (b - a) * n;

  $("#year").textContent = new Date().getFullYear();

  /* ---------- split text into chars / words ---------- */
  const splitChars = el => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach(ch => {
      const s = document.createElement("span");
      s.className = "char";
      s.textContent = ch === " " ? " " : ch;
      el.appendChild(s);
    });
  };
  $$(".fit").forEach(splitChars);

  const splitWords = el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  };
  splitWords($("#manifesto"));

  /* ---------- fit giant type to the viewport ---------- */
  const fit = () => {
    const name = $(".hero-name"), hero = $(".hero");
    const t1 = $(".row-1 .fit"), t2 = $(".row-2 .fit");
    t1.style.fontSize = "100px";
    const w = t1.getBoundingClientRect().width;
    let size = (100 * name.clientWidth) / w;
    const avail = hero.clientHeight - $(".hero-meta").offsetHeight - $(".hero-foot").offsetHeight - 200;
    if (innerWidth > 900) size = Math.min(size, avail / 1.62);
    t1.style.fontSize = size + "px";
    t2.style.fontSize = "100px";
    const side = innerWidth > 900 ? $(".hero-side").getBoundingClientRect().width + innerWidth * 0.03 : 0;
    const size2 = (100 * (name.clientWidth - side)) / t2.getBoundingClientRect().width;
    t2.style.fontSize = Math.min(size, size2) * 0.995 + "px";

    const c = $("#contactBig .fit"), cw = $("#contactBig").clientWidth;
    c.style.fontSize = "100px";
    c.style.fontSize = (100 * cw) / c.getBoundingClientRect().width * 0.995 + "px";
  };
  fit();
  document.fonts && document.fonts.ready.then(fit);
  addEventListener("resize", fit);

  /* ---------- clocks (Boston) ---------- */
  const tick = () => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(now);
    const g = k => +parts.find(p => p.type === k).value;
    const h = g("hour") % 24, m = g("minute"), s = g("second");
    const pad = n => String(n).padStart(2, "0");
    $("#clock").textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
    $("#clockBig").textContent = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(now);
    $("#hh").style.transform = `rotate(${(h % 12) * 30 + m * 0.5}deg)`;
    $("#hm").style.transform = `rotate(${m * 6 + s * 0.1}deg)`;
    $("#hs").style.transform = `rotate(${s * 6}deg)`;
  };
  tick(); setInterval(tick, 1000);

  /* ---------- typed roles ---------- */
  const roles = ["AI agents", "simulation tooling", "LLM pipelines", "data platforms", "dev tools", "things that ship"];
  const typedEl = $("#typed");
  if (!reduced) {
    let r = 0, i = roles[0].length, del = true;
    const step = () => {
      typedEl.textContent = roles[r].slice(0, i);
      if (del) { i--; if (i < 0) { del = false; r = (r + 1) % roles.length; i = 0; } }
      else { i++; if (i > roles[r].length) { del = true; i = roles[r].length; return setTimeout(step, 1900); } }
      setTimeout(step, del ? 38 : 75);
    };
    setTimeout(step, 4200);
  }

  /* =========================================================
     WebGL background — domain-warped fbm in the brand palette,
     reacting to the cursor and fading as you scroll.
     ========================================================= */
  const glState = { mx: innerWidth / 2, my: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, scroll: 0 };
  (() => {
    const canvas = $("#gl");
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) { canvas.style.background = "radial-gradient(ellipse at 30% 20%, #10213a, #07090e 60%)"; return; }
    const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
    const fs = `
      precision highp float;
      uniform vec2 r; uniform float t; uniform vec2 m; uniform float s;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0., a = .5; mat2 R = mat2(.8,.6,-.6,.8);
        for (int i = 0; i < 4; i++){ v += a * noise(p); p = R * p * 2.02; a *= .5; } return v; }
      void main(){
        vec2 uv = gl_FragCoord.xy / r;
        vec2 p = (gl_FragCoord.xy - .5 * r) / r.y;
        vec2 mm = (m - .5 * r) / r.y;
        float T = t * .045;
        float md = length(p - mm);
        vec2 q = vec2(fbm(p * 1.5 + T), fbm(p * 1.5 - T + 5.2));
        vec2 w = vec2(fbm(p * 1.3 + 2. * q + vec2(1.7, 9.2) + T), fbm(p * 1.3 + 2. * q + vec2(8.3, 2.8) - T));
        w += .35 * exp(-md * 2.5) * normalize(p - mm + 1e-4) * .3;
        float f = fbm(p * 1.1 + 2.6 * w);
        vec3 blue = vec3(.24, .50, .98), teal = vec3(.10, .78, .70), purple = vec3(.55, .42, .98), amber = vec3(.98, .70, .15);
        vec3 col = mix(blue, teal, smoothstep(.25, .85, q.x));
        col = mix(col, purple, smoothstep(.35, .95, w.y + s * .35));
        col = mix(col, amber, smoothstep(.78, 1.05, f) * .35);
        float glow = pow(f, 3.2) * 1.6;
        col *= glow;
        col += teal * .16 * exp(-md * 3.2);
        float vig = smoothstep(1.25, .15, length((uv - .5) * vec2(1.25, 1.6)));
        col *= vig * (.62 - .32 * s);
        col += vec3(.027, .035, .055);
        gl_FragColor = vec4(col, 1.);
      }`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.background = "#07090e"; return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = { r: gl.getUniformLocation(prog, "r"), t: gl.getUniformLocation(prog, "t"), m: gl.getUniformLocation(prog, "m"), s: gl.getUniformLocation(prog, "s") };
    let scale = 0.5;
    const size = () => {
      scale = innerWidth > 1600 ? 0.28 : 0.34;
      canvas.width = Math.floor(innerWidth * scale);
      canvas.height = Math.floor(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    size(); addEventListener("resize", size);
    const t0 = performance.now();
    let running = true;
    document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) requestAnimationFrame(frame); });
    let odd = false;
    function frame(now) {
      if (!running) return;
      odd = !odd;
      if (odd) { requestAnimationFrame(frame); return; }  // 30fps is plenty for a slow-moving field
      glState.mx = lerp(glState.mx, glState.tx, 0.05);
      glState.my = lerp(glState.my, glState.ty, 0.05);
      gl.uniform2f(U.r, canvas.width, canvas.height);
      gl.uniform1f(U.t, reduced ? 10 : (now - t0) / 1000);
      gl.uniform2f(U.m, glState.mx * scale, (innerHeight - glState.my) * scale);
      gl.uniform1f(U.s, glState.scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
  addEventListener("pointermove", e => { glState.tx = e.clientX; glState.ty = e.clientY; }, { passive: true });

  /* =========================================================
     Without GSAP (blocked / offline): show everything, stop here.
     ========================================================= */
  if (!hasGSAP) {
    $("#loader").remove();
    document.body.classList.remove("is-loading");
    $$(".manifesto-text .w").forEach(w => (w.style.opacity = 1));
    $$(".count").forEach(c => (c.textContent = (+c.dataset.to).toLocaleString()));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced && typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1.05, smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = target => {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    lenis ? lenis.scrollTo(el, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }) : el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    e.preventDefault();
    closeMenu();
    scrollTo(id);
  }));

  /* =========================================================
     Preloader → hero intro
     ========================================================= */
  const heroChars = $$(".hero-name .char");
  gsap.set(heroChars, { yPercent: 110 });
  gsap.set([".hero-meta", ".hero-foot", ".hero-side", ".hud"], { autoAlpha: 0 });

  const intro = () => {
    document.body.classList.remove("is-loading");
    lenis && lenis.start();
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.to(heroChars, { yPercent: 0, duration: 1.4, stagger: 0.045, clearProps: "transform" }, 0)
      .to([".hero-meta", ".hud"], { autoAlpha: 1, duration: 1 }, 0.4)
      .fromTo(".hero-side", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.7)
      .fromTo(".hero-foot", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 0.8);
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  };

  const loader = $("#loader");
  if (reduced || sessionStorage.getItem("tp-seen")) {
    loader.remove();
    intro();
  } else {
    sessionStorage.setItem("tp-seen", "1");
    const num = $("#loaderNum"), bar = $("#loaderBar"), counter = { v: 0 };
    const lt = gsap.timeline();
    lt.to(".loader-line > span", { yPercent: -105, duration: 1, stagger: 0.12, ease: "expo.out" }, 0.1)
      .to(counter, {
        v: 100, duration: 1.9, ease: "power2.inOut",
        onUpdate: () => { num.textContent = String(Math.round(counter.v)).padStart(3, "0"); bar.style.width = counter.v + "%"; }
      }, 0)
      .to(".loader-line > span", { yPercent: -210, duration: 0.7, stagger: 0.06, ease: "expo.in" }, 2.0)
      .to(loader, { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, 2.25)
      .add(intro, 2.75)
      .add(() => loader.remove());
  }

  /* ---------- hero parallax on scroll ---------- */
  gsap.to(".row-1", { xPercent: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".row-2 .fit", { xPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-name", { yPercent: 30, autoAlpha: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- page progress → rail + shader ---------- */
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: self => { $("#rail").style.height = self.progress * 100 + "%"; glState.scroll = self.progress; }
  });

  /* ---------- HUD section label (pin-aware) ---------- */
  const secs = $$("[data-section]");
  let lastSec = -1, secTops = [];
  const measureSecs = () => {
    secTops = secs.map(s => {
      const box = s.parentElement.classList.contains("pin-spacer") ? s.parentElement : s;
      return box.getBoundingClientRect().top + scrollY;
    });
  };
  const updateSec = () => {
    const y = scrollY + innerHeight * 0.5;
    let idx = 0;
    for (let i = 0; i < secTops.length; i++) if (secTops[i] <= y) idx = i;
    if (idx !== lastSec) {
      lastSec = idx;
      $("#secName").textContent = secs[idx].dataset.section;
      $("#secNum").textContent = String(idx + 1).padStart(2, "0");
    }
  };
  ScrollTrigger.addEventListener("refresh", () => { measureSecs(); updateSec(); });
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: updateSec });

  /* ---------- manifesto words light up on scroll ---------- */
  gsap.to(".manifesto-text .w", {
    opacity: 1, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: ".manifesto-text", start: "top 80%", end: "bottom 45%", scrub: 0.6 }
  });

  /* ---------- generic reveals ---------- */
  const REV = ".label, .proj-head .giant, .case-title, .tile, .stack-grid > div, .contact-copy, .email-btn, .manifesto-foot";
  gsap.set(REV, { autoAlpha: 0, y: 50 });
  gsap.set(".proj", { autoAlpha: 0, yPercent: 40 });
  ScrollTrigger.batch(".label, .proj-head .giant, .case-title, .tile, .stack-grid > div, .contact-copy, .email-btn, .manifesto-foot", {
    start: "top 88%", once: true,
    onEnter: els => gsap.to(els, { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.08, ease: "expo.out", overwrite: true })
  });
  ScrollTrigger.batch(".proj", {
    start: "top 92%", once: true,
    onEnter: els => gsap.to(els, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.08, ease: "expo.out" })
  });
  gsap.fromTo("#contactBig .char", { yPercent: 100 }, {
    yPercent: 0, stagger: 0.04, duration: 1.2, ease: "expo.out", clearProps: "transform",
    scrollTrigger: { trigger: "#contactBig", start: "top 85%" }
  });

  /* ---------- bento: counters, bars, spotlight ---------- */
  ScrollTrigger.create({
    trigger: ".bento", start: "top 75%", once: true,
    onEnter: () => {
      $(".bento").classList.add("in-view");
      $$(".bento .count").forEach(el => {
        const o = { v: 0 }, to = +el.dataset.to;
        gsap.to(o, { v: to, duration: 2.2, ease: "expo.out", onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString()) });
      });
    }
  });
  $$(".tile").forEach(t => t.addEventListener("pointermove", e => {
    const b = t.getBoundingClientRect();
    t.style.setProperty("--mx", e.clientX - b.left + "px");
    t.style.setProperty("--my", e.clientY - b.top + "px");
  }));

  /* =========================================================
     Responsive scroll scenes
     ========================================================= */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", () => {
    /* --- horizontal experience --- */
    const track = $("#htrack"), section = $("#experience");
    const dist = () => track.scrollWidth - innerWidth;
    const h = gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: section, pin: true, scrub: 1, start: "top top", end: () => "+=" + dist(),
        invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1,
        onUpdate: self => ($("#hprog").style.width = self.progress * 100 + "%")
      }
    });
    $$(".job").forEach(job => {
      gsap.to(job, { "--p": 1, ease: "none", scrollTrigger: { containerAnimation: h, trigger: job, start: "left 75%", end: "right 75%", scrub: true } });
      gsap.fromTo(job.querySelector(".job-bg"), { xPercent: 25 }, { xPercent: -15, ease: "none", scrollTrigger: { containerAnimation: h, trigger: job, start: "left right", end: "right left", scrub: true } });
      gsap.from(job.querySelectorAll(".job-co, .job-role, li, .job-kpis div"), {
        y: 40, autoAlpha: 0, stagger: 0.05, duration: 1, ease: "expo.out",
        scrollTrigger: { containerAnimation: h, trigger: job, start: "left 70%" }
      });
    });

    /* --- sticky case study --- */
    $$(".step").forEach(step => ScrollTrigger.create({
      trigger: step, start: "top 55%", end: "bottom 55%",
      onToggle: self => self.isActive && setScene(+step.dataset.step)
    }));
  });

  mm.add("(max-width: 900px)", () => {
    $$(".step").forEach(s => s.classList.add("active"));
  });

  /* ---------- case-study scenes ---------- */
  const scenes = $$(".scene"), dots = $$("#stageDots i"), steps = $$(".step");
  const titles = ["fusion · design workspace", "drop test · design palette", "agent · mcp session", "design view · safety factor", "jenkins · solvers/upstream", "architecture · end to end"];
  let current = -1;
  const setScene = n => {
    if (n === current) return;
    current = n;
    scenes.forEach(s => s.classList.toggle("active", +s.dataset.scene === n));
    dots.forEach((d, i) => d.classList.toggle("on", i === n));
    steps.forEach(s => s.classList.toggle("active", +s.dataset.step === n));
    $("#stageTitle").textContent = titles[n];
    if (n === 2) playChat();
    if (n === 4) playCI();
  };
  setScene(0);

  let chatTimers = [];
  const playChat = () => {
    chatTimers.forEach(clearTimeout); chatTimers = [];
    const msgs = $$("#chat .msg");
    msgs.forEach(m => m.classList.remove("show"));
    msgs.forEach((m, i) => chatTimers.push(setTimeout(() => m.classList.add("show"), 200 + i * 800)));
  };
  let ciTimer;
  const ciLines = [
    '<span class="m">$</span> git push origin upstream',
    '<span class="hl">▸ jenkins</span> pipeline triggered',
    '  [windows]  build solvers ........ <span class="ok">ok</span>',
    '  [linux]    build solvers ........ <span class="ok">ok</span>',
    '<span class="y">▸ regression</span> tier=full · ~1,000 real cases',
    '  harvested from Fusion + Inventor runs',
    '  [windows]  ████████████████ <span class="ok">pass</span>',
    '  [linux]    ████████████████ <span class="ok">pass</span>',
    '<span class="ok">✔ build gated · merge allowed</span>',
    '<span class="m">  tip: opt down to tier=smoke for a quick run</span>'
  ];
  const playCI = () => {
    clearInterval(ciTimer);
    const log = $("#ciLog"); log.innerHTML = ""; let i = 0;
    ciTimer = setInterval(() => { log.innerHTML += ciLines[i++] + "\n"; if (i >= ciLines.length) clearInterval(ciTimer); }, 300);
  };

  // palette demo
  const hRange = $("#hRange"), hOut = $("#hOut");
  hRange.addEventListener("input", () => (hOut.textContent = (+hRange.value).toFixed(1) + " m"));
  $$(".seg button").forEach(b => b.addEventListener("click", () => $$(".seg button").forEach(x => x.classList.toggle("on", x === b))));
  let solving = false;
  $("#solveBtn").addEventListener("click", () => {
    if (solving) return; solving = true;
    const fill = $("#solveFill"), msg = $("#solveMsg"), stages = ["meshing…", "applying drop conditions…", "solving (explicit)…", "computing safety factor…"];
    const o = { k: 0 };
    gsap.to(o, {
      k: 100, duration: 2.2, ease: "power1.inOut",
      onUpdate: () => { fill.style.width = o.k + "%"; msg.textContent = stages[Math.min(3, (o.k / 25) | 0)]; },
      onComplete: () => {
        solving = false;
        const sf = Math.max(0.4, 2.2 - hRange.value * 0.9).toFixed(2);
        msg.innerHTML = `done ✓ min safety factor <b style="color:${sf < 1 ? "var(--red)" : "var(--green)"}">${sf}</b> → results in Design`;
      }
    });
  });

  /* ---------- marquees with scroll velocity ---------- */
  const marquees = $$(".marquee").map(m => {
    const track = m.querySelector(".mq-track");
    track.innerHTML = track.innerHTML.repeat(4);
    const dir = +m.dataset.dir;
    const tw = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 40, ease: "none", repeat: -1 });
    return tw;
  });
  let mqTarget = 1, mqSpeed = 1, mqDir = 1, mqActive = false;
  ScrollTrigger.create({
    trigger: ".stack", start: "top bottom", end: "bottom top",
    onToggle: self => (mqActive = self.isActive),
    onUpdate: self => { mqTarget = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 6); mqDir = self.direction || 1; }
  });
  marquees.forEach(t => t.pause());
  gsap.ticker.add(() => {
    if (!mqActive) return;
    mqSpeed = lerp(mqSpeed, mqTarget, 0.12);
    mqTarget = lerp(mqTarget, 1, 0.05);
    marquees.forEach(t => { t.paused() && t.play(); t.timeScale(mqSpeed * mqDir); });
  });
  gsap.to(".stack .marquee:nth-child(1)", { x: "-6vw", ease: "none", scrollTrigger: { trigger: ".stack", scrub: true } });
  gsap.to(".stack .marquee:nth-child(3)", { x: "6vw", ease: "none", scrollTrigger: { trigger: ".stack", scrub: true } });

  /* =========================================================
     Cursor, project preview, magnetic buttons
     ========================================================= */
  const cursor = $("#cursor"), dot = $("#cursorDot"), label = $("#cursorLabel");
  const preview = $("#preview"), pInner = $("#previewInner");
  const pos = { x: innerWidth / 2, y: innerHeight / 2 }, ring = { x: pos.x, y: pos.y }, prev = { x: pos.x, y: pos.y };
  if (fine) {
    addEventListener("pointermove", e => { pos.x = e.clientX; pos.y = e.clientY; }, { passive: true });
    document.addEventListener("pointerleave", () => { cursor.classList.add("hide"); dot.classList.add("hide"); });
    document.addEventListener("pointerenter", () => { cursor.classList.remove("hide"); dot.classList.remove("hide"); });
    gsap.ticker.add(() => {
      ring.x = lerp(ring.x, pos.x, 0.18); ring.y = lerp(ring.y, pos.y, 0.18);
      prev.x = lerp(prev.x, pos.x, 0.1); prev.y = lerp(prev.y, pos.y, 0.1);
      cursor.style.transform = `translate(${ring.x}px, ${ring.y}px)`;
      dot.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
      const rot = Math.max(-12, Math.min(12, (pos.x - prev.x) * 0.15));
      preview.style.transform = `translate(${prev.x + 28}px, ${prev.y - 90}px) rotate(${rot}deg)`;
    });
    const setCursor = (big, text = "", link = false) => { cursor.classList.toggle("big", big); cursor.classList.toggle("link", link); label.textContent = text; };
    document.addEventListener("pointerover", e => {
      const t = e.target.closest("[data-cursor], .proj, a, button, input");
      if (!t) return setCursor(false);
      if (t.classList.contains("proj")) return setCursor(true, "view");
      if (t.matches("input")) return setCursor(false);
      const c = t.getAttribute("data-cursor");
      c ? setCursor(true, c) : setCursor(false, "", true);
    });
  }

  $$(".proj").forEach(p => {
    p.setAttribute("tabindex", "0");
    p.setAttribute("role", "link");
    const open_ = () => open(p.dataset.href, "_blank", "noopener");
    p.addEventListener("click", open_);
    p.addEventListener("keydown", e => { if (e.key === "Enter") open_(); });
    p.addEventListener("pointerenter", () => {
      if (!fine) return;
      const kpis = p.dataset.kpis.split(";").map(k => { const [b, s] = k.split("|"); return `<div><b>${b}</b><small>${s}</small></div>`; }).join("");
      pInner.style.setProperty("--pc", getComputedStyle(p).getPropertyValue("--c"));
      pInner.innerHTML = `<p>${p.dataset.desc}</p><div class="preview-kpis">${kpis}</div>`;
      preview.classList.add("show");
    });
    p.addEventListener("pointerleave", () => preview.classList.remove("show"));
  });

  if (fine && !reduced) {
    $$(".magnetic, .hud-btn, .arrow-down").forEach(m => {
      m.addEventListener("pointermove", e => {
        const b = m.getBoundingClientRect();
        gsap.to(m, { x: (e.clientX - b.left - b.width / 2) * 0.35, y: (e.clientY - b.top - b.height / 2) * 0.35, duration: 0.6, ease: "power3.out" });
      });
      m.addEventListener("pointerleave", () => gsap.to(m, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, .4)" }));
    });
  }

  /* ---------- copy email ---------- */
  const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1800); };
  $("#copyEmail").addEventListener("click", async e => {
    const email = e.currentTarget.dataset.email;
    try { await navigator.clipboard.writeText(email); toast("email copied ✓  " + email); }
    catch { location.href = "mailto:" + email; }
  });

  /* ---------- menu ---------- */
  const menuBtn = $("#menuBtn");
  function closeMenu() { document.body.classList.remove("menu-open"); $("#menu").setAttribute("aria-hidden", "true"); lenis && lenis.start(); }
  menuBtn.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    $("#menu").setAttribute("aria-hidden", String(!open));
    lenis && (open ? lenis.stop() : lenis.start());
  });

  /* =========================================================
     Terminal (press "/")
     ========================================================= */
  const term = $("#term"), body = $("#termBody"), input = $("#termIn");
  const history = []; let hIdx = 0;
  const print = html => { body.insertAdjacentHTML("beforeend", html + "\n"); body.scrollTop = body.scrollHeight; };
  const go = id => { closeTerm(); setTimeout(() => scrollTo(id), 250); };
  const cmds = {
    help: () => print(`<span class="y">available commands</span>
  <span class="c">about</span>        who I am
  <span class="c">experience</span>   where I've worked
  <span class="c">projects</span>     things I've built
  <span class="c">skills</span>       my toolbox
  <span class="c">contact</span>      how to reach me
  <span class="c">resume</span>       open my résumé
  <span class="c">goto</span> &lt;s&gt;    jump: about · numbers · experience · case · projects · stack · contact
  <span class="c">github</span> · <span class="c">linkedin</span> · <span class="c">clear</span> · <span class="c">exit</span>`),
    about: () => print(`<span class="p">Tanmay Pawar</span>, software engineer · Boston, MA
M.S. Information Systems @ Northeastern (Dec 2026)
I build AI agents, simulation tooling and production data platforms.`),
    experience: () => print(`<span class="c">2026</span>  Autodesk             SWE Intern   MCP agent · C++ FEA APIs · 24→~1,000 regression cases
<span class="c">2025</span>  KCap Biotech Fund    SWE Co-op    70%+ approvals automated · DSPy/Prefect LLM pipeline
<span class="c">2022</span>  Persistent Systems   SWE          30s→4s SQL · Airflow on AWS · PySpark`),
    projects: () => print(`<span class="y">provenance-guard</span>   OpenClaw security plugin · injection success 100%→0%
<span class="y">botfolio</span>           AI career platform · LangGraph · Cloud Run
<span class="y">notchpet</span>           macOS notch app for Claude Code / Codex sessions
<span class="y">sec-drug-pipeline</span>  LLM extraction from SEC filings
<span class="y">pytract</span>            PDF / web extraction & standardization`),
    skills: () => print(`<span class="c">lang</span>   Python · C++ · SQL · C# · JavaScript · TypeScript
<span class="c">ai</span>     LangGraph · LangChain · DSPy · MCP · RAG · Gemini · LLM eval
<span class="c">web</span>    REST · FastAPI · React · PostgreSQL · SQL Server
<span class="c">cloud</span>  GCP · AWS · Azure · Docker · Jenkins · GitHub Actions
<span class="c">data</span>   Airflow · Prefect · PySpark · Snowflake · dbt`),
    contact: () => print(`email     <a href="mailto:tanmaypawar6461@gmail.com">tanmaypawar6461@gmail.com</a>
linkedin  <a href="https://linkedin.com/in/tanmaypawar2131" target="_blank" rel="noopener">linkedin.com/in/tanmaypawar2131</a>
github    <a href="https://github.com/Tanmay6461" target="_blank" rel="noopener">github.com/Tanmay6461</a>`),
    resume: () => { print("opening résumé…"); open("assets/Tanmay_Pawar_Resume.pdf", "_blank"); },
    github: () => { print("opening github…"); open("https://github.com/Tanmay6461", "_blank"); },
    linkedin: () => { print("opening linkedin…"); open("https://linkedin.com/in/tanmaypawar2131", "_blank"); },
    goto: arg => {
      const map = { about: "#about", numbers: "#numbers", work: "#experience", experience: "#experience", case: "#case", projects: "#projects", stack: "#stack", skills: "#stack", contact: "#contact", top: "#hero" };
      map[arg] ? go(map[arg]) : print(`<span class="r">usage: goto about|numbers|experience|case|projects|stack|contact</span>`);
    },
    ls: () => print("about  experience  projects  skills  contact  resume.pdf"),
    whoami: () => print("a recruiter with excellent taste, probably"),
    sudo: () => print(`<span class="r">permission denied.</span> Hire me and we can talk about access 😄`),
    clear: () => (body.innerHTML = ""),
    exit: () => closeTerm(),
  };
  const esc = s => s.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
  const run = raw => {
    const line = raw.trim(); if (!line) return;
    print(`<span class="prompt">➜ ~</span> ${esc(line)}`);
    history.push(line); hIdx = history.length;
    const [c, ...args] = line.split(/\s+/);
    (cmds[c.toLowerCase()] || (() => print(`<span class="r">command not found: ${esc(c)}</span> <span class="m">· try 'help'</span>`)))(args.join(" ").toLowerCase());
  };
  function openTerm() {
    term.classList.add("open"); term.setAttribute("aria-hidden", "false");
    lenis && lenis.stop();
    if (!body.innerHTML) print(`<span class="c">tanmay's terminal</span> <span class="m">v2.0</span>\nType <span class="y">help</span> to see commands.\n`);
    input.focus(); setTimeout(() => input.focus(), 60);
  }
  function closeTerm() { term.classList.remove("open"); term.setAttribute("aria-hidden", "true"); input.blur(); lenis && !document.body.classList.contains("menu-open") && lenis.start(); }
  $("#openTerm").addEventListener("click", openTerm);
  $("#closeTerm").addEventListener("click", closeTerm);
  term.addEventListener("click", e => { if (e.target === term) closeTerm(); });
  $("#termForm").addEventListener("submit", e => { e.preventDefault(); run(input.value); input.value = ""; });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowUp") { hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx] || ""; e.preventDefault(); }
    if (e.key === "ArrowDown") { hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; e.preventDefault(); }
    if (e.key === "Tab") { e.preventDefault(); const m = Object.keys(cmds).filter(k => k.startsWith(input.value)); if (m.length === 1) input.value = m[0] + " "; }
  });
  addEventListener("keydown", e => {
    const typing = /input|textarea/i.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); openTerm(); }
    if (e.key === "Escape") { if (term.classList.contains("open")) closeTerm(); else closeMenu(); }
  });

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  addEventListener("load", () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
})();
