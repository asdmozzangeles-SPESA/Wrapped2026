{
  /* Gol, foto e loghi si cambiano in dati.js, non qui.

   Come funziona: 400 palline, quante persone alla finale, vivono per tutto il Wrapped.
   Le scritte con classe "vivo" sono fatte di palline: a riposo le palline bucano le lettere,
   quando si cambia pagina si gonfiano, escono dalle lettere e vanno a comporre quelle dopo. */
  const D = window.DATI || {},
    $ = (i) => document.getElementById(i),
    palco = $("palco"),
    tela = $("tela"),
    cx = tela.getContext("2d"),
    velo = document.createElement("canvas"),
    vx2 = velo.getContext("2d");
  const calma = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const num = (n) => Math.round(n).toLocaleString("it-IT", { useGrouping: "always" });
  const N = 400,
    TAU = Math.PI * 2,
    ORO = 2.399963,
    rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    dolce = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    caso = (k) => (k * 0.6180339 + 0.37) % 1;
  const C = {
      nero: "#0b0b0d",
      bianco: "#ffffff",
      carta: "#f4f1ea",
      prato: "#0a5a3c",
      arancio: "#ff8a00",
      blu: "#2a2bff",
      lime: "#d4ff3f",
      rosa: "#ffb9e6",
      vino: "#4a0a25",
      cielo: "#8ed2ff",
      notte: "#0b1548",
      corallo: "#ff5a36",
      lilla: "#c7b2ff",
      rosso: "#e8231a",
    },
    K = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rgb(v)]));

  /* ---------- premiati ---------- */
  const PREMI = [
      ["Miglior portiere", "Massimiliano", "Poletto", "portiere"],
      ["Miglior marcatore", "Daniel", "Giordano", "marcatore"],
      ["Miglior giocatore", "Christian", "Grimoldi", "giocatore"],
    ],
    PILA = innerHeight / Math.min(innerWidth, innerHeight * 0.62) < 1.85 ? 4 : 5;
  document.querySelector("#premi .stati").innerHTML = PREMI.map(
    ([a, n, c, f]) =>
      `<div data-blocco><p class="t eti">${a}</p><h2 class="t">${n}</h2><div class="senza pila">${`<div class="t"><div class="tp vivo" aria-hidden="true">${c}</div></div>`.repeat(PILA)}</div><div class="con"><div class="tp vivo">${c}</div><div class="foto-box t" data-foto="${f}"></div></div></div>`,
  ).join("");
  $("giorni").innerHTML =
    ["L", "M", "M", "G", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("") +
    "<i></i>".repeat(5) +
    Array.from({ length: 31 }, (_, k) =>
      k == 23 ? '<button id="d24" aria-label="24 maggio">24</button>' : `<div>${k + 1}</div>`,
    ).join("");
  if (+D.gol) $("gol").textContent = num(D.gol);

  /* ---------- forme senza lettere ---------- */
  const nuovo = () => ({
    x: new Float32Array(N),
    y: new Float32Array(N),
    w: new Float32Array(N),
    h: new Float32Array(N),
    a: new Float32Array(N),
    c: new Float32Array(N * 3),
  });
  const metti = (o, k, x, y, w, h, a, c) => {
    o.x[k] = x;
    o.y[k] = y;
    o.w[k] = w;
    o.h[k] = h;
    o.a[k] = a;
    o.c[k * 3] = c[0];
    o.c[k * 3 + 1] = c[1];
    o.c[k * 3 + 2] = c[2];
  };
  const ICO = (() => {
    const p = 1.618034,
      l = Math.hypot(1, p),
      v = [];
    for (const a of [-1, 1]) for (const b of [-p, p]) v.push([0, a, b], [a, b, 0], [b, 0, a]);
    return v.map((q) => q.map((z) => z / l));
  })();
  const PIXEL = (() => {
    const L = window.LOGO_PIXEL;
    return {
      ...L,
      v: L.celle.split(" ").map((s) => {
        const [x, y, c] = s.split(",");
        return [+x, +y, rgb("#" + c)];
      }),
    };
  })();
  let festa = 0;
  const F = {
    raggi(o, R, t) {
      const n = [52, 60, 66, 70, 74, 78],
        M = Math.min(R.w, R.h) * 0.5,
        c = [K.arancio, K.bianco, K.cielo, K.corallo, K.lime, K.lilla];
      let k = 0;
      n.forEach((q, j) => {
        const r = M * (0.76 + j * 0.05),
          v = (j % 2 ? -1 : 1) * t * (0.22 - j * 0.014);
        for (let i = 0; i < q; i++, k++) {
          const a = (i / q) * TAU + v,
            p = 0.6 + 0.4 * Math.sin(a * 3 + t * 1.4 + j);
          metti(
            o,
            k,
            R.x + R.w / 2 + Math.cos(a) * r,
            R.y + R.h / 2 + Math.sin(a) * r,
            M * 0.05 * p,
            ((TAU * r) / q) * 0.62,
            a,
            c[j],
          );
        }
      });
    },
    campo(o, R, t) {
      const { x: X, y: Y, w: W, h: H } = R,
        T = [],
        seg = (a, b, c, d) => T.push([Math.hypot(c - a, d - b), (q) => [a + (c - a) * q, b + (d - b) * q]]),
        arc = (x, y, r, a, b) =>
          T.push([Math.abs(b - a) * r, (q) => [x + Math.cos(a + (b - a) * q) * r, y + Math.sin(a + (b - a) * q) * r]]),
        c = $("cerchio").getBoundingClientRect(),
        r = c.width / 2,
        my = Y + H / 2;
      seg(X, Y, X + W, Y);
      seg(X + W, Y, X + W, Y + H);
      seg(X + W, Y + H, X, Y + H);
      seg(X, Y + H, X, Y);
      seg(X, my, X + W / 2 - r, my);
      seg(X + W / 2 + r, my, X + W, my);
      arc(X + W / 2, my, r, 0, TAU);
      for (const [y, s] of [
        [Y, 1],
        [Y + H, -1],
      ]) {
        if (document.querySelectorAll(".meta")[s > 0 ? 0 : 1].classList.contains("con-foto")) continue;
        const h = H * 0.105 * s;
        seg(X + W * 0.22, y, X + W * 0.22, y + h);
        seg(X + W * 0.22, y + h, X + W * 0.78, y + h);
        seg(X + W * 0.78, y + h, X + W * 0.78, y);
        arc(X + W / 2, y + h, W * 0.11, 0, s * Math.PI);
      }
      const L = T.reduce((s, q) => s + q[0], 0),
        P = L / N;
      let j = 0,
        b = 0;
      for (let k = 0; k < N; k++) {
        const s = (k + 0.5) * P;
        while (j < T.length - 1 && s > b + T[j][0]) b += T[j++][0];
        const [x, y] = T[j][1](lim((s - b) / T[j][0])),
          z = Math.max(0, Math.sin(t * 1.7 - k * 0.0471)) ** 24,
          d = P * (0.62 + z * 1.3);
        metti(o, k, x, y, d, d, 0, z > 0.35 ? K.lime : K.bianco);
      }
    },
    folla(o, R, t) {
      let c = 20,
        b = 9e9;
      for (const q of [16, 20, 25, 40, 50]) {
        const e = Math.abs(R.w / q - R.h / (N / q));
        if (e < b) {
          b = e;
          c = q;
        }
      }
      const r = N / c,
        W = R.w / c,
        H = R.h / r,
        s = Math.min(W, H) * 0.84,
        st = o.stadio;
      for (let k = 0; k < N; k++) {
        const X = k % c,
          Y = (k / c) | 0,
          salto = st
            ? Math.abs(Math.sin(t * 9 + caso(k) * 6)) * festa * 1.1 + 0.12 * Math.sin(t * 3 + caso(k) * 6)
            : Math.max(0, Math.sin(t * 2.4 - X * 0.4 + Y * 0.05)) ** 6 * 0.6,
          m = X / c,
          pol = st ? 0 : Math.max(0, Math.sin(t * 4)) * Math.exp(-m * 4),
          ro = st ? 0 : Math.max(0, -Math.sin(t * 4)) * Math.exp(-(1 - m) * 4),
          B = st && k % 3 == 1 ? K.arancio : K.bianco;
        metti(o, k, R.x + (X + 0.5) * W, R.y + (Y + 0.5) * H - salto * H, s, s, 0, [
          B[0] * (1 - pol * 0.85),
          B[1] * (1 - pol * 0.6 - ro * 0.75),
          B[2] * (1 - ro * 0.8),
        ]);
      }
    },
    sfera: (tipo) => (o, R, t) => {
      const M = Math.min(R.w, R.h) * 0.49,
        ya = t * 0.75,
        xa = 0.42 + Math.sin(t * 0.4) * 0.2,
        cy = Math.cos(ya),
        sy = Math.sin(ya),
        ca = Math.cos(xa),
        sa = Math.sin(xa);
      for (let k = 0; k < N; k++) {
        const y = 1 - (2 * (k + 0.5)) / N,
          q = Math.sqrt(1 - y * y),
          a = k * ORO,
          x = Math.cos(a) * q,
          z = Math.sin(a) * q;
        let X = x * cy + z * sy,
          Z = -x * sy + z * cy,
          Y = y * ca - Z * sa;
        Z = y * sa + Z * ca;
        let c = K.bianco;
        if (tipo == "calcio") {
          for (const v of ICO)
            if (v[0] * x + v[1] * y + v[2] * z > 0.94) {
              c = K.nero;
              break;
            }
        } else if (tipo == "basket")
          c =
            Math.abs(x) < 0.1 || Math.abs(y) < 0.075 || Math.abs(Math.abs(z) - 0.62 - 0.25 * y * y) < 0.09
              ? K.arancio
              : K.nero;
        else c = (((Math.atan2(z, x) / TAU) * 6 + Math.sin(y * 2.2) * 1.3 + 12) | 0) % 2 ? K.nero : K.bianco;
        const s = M * 0.18 * (0.4 + 0.6 * Z) * (Z > -0.1 ? 1 : 0);
        metti(o, k, R.x + R.w / 2 + X * M * 0.95, R.y + R.h / 2 + Y * M * 0.95, s, s, 0, c);
      }
    },
    tanti(o, R, t) {
      const n = 5,
        per = N / n;
      for (let k = 0; k < N; k++) {
        const g = k % n,
          j = (k / n) | 0,
          M = R.w * (0.15 + 0.05 * caso(g + 2)),
          X = R.x + M + (R.w - 2 * M) * [0, 0.5, 1, 0.24, 0.78][g],
          q = (t * 0.6 + caso(g * 3)) % 1,
          Y = R.y + R.h - M - (R.h - 2 * M) * 4 * q * (1 - q) * (0.6 + 0.4 * caso(g + 5)),
          r = Math.sqrt((j + 0.5) / per),
          a = j * ORO + t * (1 + caso(g)),
          s = M * 0.27;
        metti(
          o,
          k,
          X + Math.cos(a) * r * M * 0.88,
          Y + Math.sin(a) * r * M * 0.88,
          s,
          s,
          0,
          (g % 2 ? r < 0.45 : r > 0.72) ? K.nero : K.bianco,
        );
      }
    },
    logo(o, R, t, ts) {
      const L = PIXEL,
        m = Math.min(R.w / L.colonne, R.h / L.righe),
        X = R.x + (R.w - m * L.colonne) / 2,
        Y = R.y + (R.h - m * L.righe) / 2,
        tr = ts > 3.6 ? (ts - 3.6) * 2 : 0;
      for (let k = 0; k < N; k++) {
        const v = L.v[k] || [L.colonne / 2, L.righe / 2, K.nero],
          s = ts < 2.8 ? m * 0.6 : m * 1.02;
        metti(
          o,
          k,
          X + (v[0] + 0.5) * m + Math.sin(t * 31 + k) * tr,
          Y + (v[1] + 0.5) * m + Math.cos(t * 27 + k * 2) * tr,
          s,
          s,
          0,
          v[2],
        );
      }
    },
    cornice(o, R, t) {
      const P = 2 * (R.w + R.h),
        q = N / 2;
      for (let k = 0; k < N; k++) {
        const l = k % 2,
          e = l ? 1 : 9;
        let s = (((k >> 1) / q + (l ? -1 : 1) * t * 0.006 + 9) % 1) * P,
          x,
          y;
        if (s < R.w) {
          x = R.x + s;
          y = R.y + e;
        } else if (s < R.w + R.h) {
          x = R.x + R.w - e;
          y = R.y + s - R.w;
        } else if (s < 2 * R.w + R.h) {
          x = R.x + R.w - (s - R.w - R.h);
          y = R.y + R.h - e;
        } else {
          x = R.x + e;
          y = R.y + R.h - (s - 2 * R.w - R.h);
        }
        metti(o, k, x, y, 5, 5, 0, o.fg);
      }
    },
    /* 400 palline da mille persone: le prime nove sono Mozzate */
    mozzate(o, R, t) {
      let c = 20,
        m = 0;
      for (let q = 10; q <= 50; q++) {
        const s = Math.min(R.w / q, R.h / Math.ceil(N / q));
        if (s > m) {
          m = s;
          c = q;
        }
      }
      const X = R.x + (R.w - m * c) / 2,
        Y = R.y + (R.h - m * Math.ceil(N / c)) / 2;
      for (let k = 0; k < N; k++) {
        const x = k % c,
          y = (k / c) | 0,
          s = m * (k < 9 ? 0.92 : 0.66 + 0.2 * Math.sin(t * 2.2 - x * 0.3 - y * 0.22));
        metti(o, k, X + (x + 0.5) * m, Y + (y + 0.5) * m, s, s, 0, k < 9 ? K.arancio : K.bianco);
      }
    },
    cerchio(o, R, t) {
      const X = R.x + R.w / 2,
        Y = R.y + R.h / 2,
        r = Math.min(R.w * 0.56, ($("giorni").clientHeight / 7) * 0.68);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * TAU * 2 - 1,
          e = r * (1 + (k / N - 0.5) * 0.18);
        metti(
          o,
          k,
          X + Math.cos(a) * e * 1.1 + 1.5 * Math.sin(t * 2 + a),
          Y + Math.sin(a) * e * 0.95,
          6.5,
          6.5,
          0,
          K.rosso,
        );
      }
    },
  };

  /* ---------- pagine: fondo, colore delle scritte, stati ---------- */
  /* stato = {f: forma, el: dove} oppure {vivi: scritte fatte di palline}. resta: la scritta resta leggibile anche senza palline */
  const v = (vivi, x) => ({ vivi, ...x }),
    f = (fn, el, x) => ({ f: fn, el, ...x });
  const PAG = [
    ["cover", "nero", "bianco", [f(F.raggi, "#anello")]],
    ["luoghi", "prato", "bianco", [f(F.campo, "#prato")]],
    [
      "momenti",
      "arancio",
      "nero",
      [v(".stati>:nth-child(1) .vivo", { b: 0 }), v(".stati>:nth-child(2) .vivo", { b: 1 })],
      4.5,
    ],
    ["numeri", "blu", "bianco", [1, 2, 3, 4].map((n) => v(`.righe>:nth-child(${n}) .vivo`, { resta: 1 })), 2.6],
    ["vince", "lime", "nero", [v(".vivo")]],
    ["gente", "nero", "bianco", [f(F.folla, ".art"), v(".vivo", { resta: 1 })], 4.5],
    [
      "premi",
      "rosa",
      "vino",
      PREMI.flatMap((_, p) =>
        Array.from({ length: PILA }, (_, r) =>
          v(`.stati>:nth-child(${p + 1}) .senza>:nth-child(${r + 1}) .vivo,.stati>:nth-child(${p + 1})>.con .vivo`, {
            b: p,
          }),
        ),
      ),
      1.5,
    ],
    ["rigori", "prato", "bianco", [f(F.folla, "#tribuna", { stadio: 1 }), v("#segnati")]],
    ["partita", "cielo", "notte", [v(".vivo")]],
    ["flop", "corallo", "nero", [v(".vivo")]],
    ["leva2003", "vino", "rosa", [v(".vivo", { crolla: 1 })]],
    ["leva2004", "lilla", "nero", [v(".vivo", { pesta: 1 })]],
    ["leva2005", "nero", "corallo", [v(".vivo")]],
    [
      "unst",
      "arancio",
      "nero",
      [f(F.sfera("calcio"), "#o"), f(F.sfera("basket"), "#o"), f(F.sfera("volley"), "#o"), f(F.tanti, "#o")],
      3.6,
    ],
    ["vincitori", "lime", "nero", [f(F.cornice, ".art")]],
    ["views", "blu", "bianco", [f(F.mozzate, ".art")]],
    ["prove", "lime", "nero", [f(F.cornice, ".art")]],
    ["sponsor", "rosa", "vino", [1, 2, 3, 4].map((n) => v(`.senza>:nth-child(${n}) .vivo,.con .vivo`)), 1.5],
    ["futuro", "lime", "nero", [v(".vivo")]],
    ["rebrand", "cielo", "notte", [f(F.logo, ".art"), v("#domanda")]],
    ["cal", "bianco", "nero", [v(".vivo", { resta: 1 }), f(F.cerchio, "#d24")]],
    ["fine", "arancio", "nero", [v(".vivo")]],
  ].filter(([id]) => {
    const s = $(id).dataset.solo;
    if (s && !D.foto?.[s]) {
      $(id).remove();
      return false;
    }
    return true;
  });
  const P = PAG.map(([id, bg, fg, stati, auto]) => {
    const el = $(id);
    el.style.setProperty("--fondo", C[bg]);
    el.style.setProperty("--testo", C[fg]);
    return {
      id,
      el,
      bg: K[bg],
      fondo: C[bg],
      testo: C[fg],
      fg: K[fg],
      stati,
      auto,
      s: 0,
      da: 0,
      pronto: 0,
      t: [...el.querySelectorAll(".t")],
    };
  });
  const pag = (id) => P.find((p) => p.id == id);

  /* ---------- foto e loghi ---------- */
  document.querySelectorAll("[data-logo]").forEach((e) => (e.src = window.LOGO_IMG));
  document.body.classList.toggle("bn", D.fotoInBiancoENero !== false);
  document.querySelectorAll("[data-foto]").forEach((b) => {
    const file = D.foto?.[b.dataset.foto];
    if (!file) return;
    const m = new Image();
    m.alt = "";
    m.onload = () => {
      b.append(m);
      b.classList.add("ok");
      b.closest("[data-blocco]")?.classList.add("con-foto");
      misura();
    };
    m.onerror = () =>
      console.warn("Immagine non trovata: " + file + " (controlla nome, maiuscole ed estensione in dati.js)");
    m.src = file;
  });
  /* sponsor: un file immagine diventa un logo, qualsiasi altro testo diventa un nome */
  const sponsor = (D.sponsor || []).filter(Boolean),
    griglia = document.querySelector(".loghi");
  if (sponsor.length) {
    const n = sponsor.length;
    griglia.closest("[data-blocco]").classList.add("con-foto");
    griglia.classList.toggle("fitti", n > 6);
    griglia.style.gridTemplateColumns = `repeat(${n < 2 ? 1 : n < 7 ? 2 : 3},1fr)`;
    griglia.style.setProperty("--alto", n < 2 ? 50 : n < 5 ? 37 : 28);
    pag("sponsor").auto = 0;
  }
  sponsor.forEach((voce) => {
    const i = document.createElement("i");
    griglia.append(i);
    if (!/\.(png|jpe?g|webp|svg|gif)$/i.test(voce)) {
      i.textContent = voce;
      return;
    }
    const m = new Image();
    m.alt = "";
    m.onload = () => i.append(m);
    m.onerror = () => {
      i.remove();
      console.warn("Logo non trovato: " + voce + " (controlla nome, maiuscole ed estensione in dati.js)");
    };
    m.src = voce;
  });

  /* ---------- misure: ogni riga "tp" riempie la larghezza della colonna ---------- */
  let L = innerWidth,
    A = innerHeight,
    dpr = 1;
  const prova = document.createElement("canvas").getContext("2d", { willReadFrequently: true }),
    FONT = "Spartan, Figtree, sans-serif";
  function misura() {
    L = innerWidth;
    A = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [tela, velo]) {
      c.width = L * dpr;
      c.height = A * dpr;
    }
    const U = Math.min(palco.clientWidth / 100, A * 0.0054);
    for (const q of P) q.t.forEach((e) => (e.style.transform = ""));
    prova.font = `900 100px ${FONT}`;
    const m = prova.measureText("H"),
      cap = m.actualBoundingBoxAscent / 100,
      as = m.fontBoundingBoxAscent / 100,
      ds = m.fontBoundingBoxDescent / 100;
    document.querySelectorAll(".tp").forEach((e) => {
      const w = e.parentElement.clientWidth - (parseFloat(getComputedStyle(e.parentElement).paddingLeft) || 0) * 2;
      if (!w) return;
      const r = prova.measureText(e.textContent),
        largo = (r.actualBoundingBoxRight + r.actualBoundingBoxLeft) / 100,
        z = Math.min((w / largo) * 0.995, (+e.dataset.max || 999) * U),
        H = z * cap;
      e.style.fontSize = z + "px";
      e.style.height = e.style.lineHeight = H + "px";
      e.style.top = (H - as * z + ds * z) / 2 + "px";
      e.style.left = (r.actualBoundingBoxLeft / 100) * z + "px";
      e.style.marginBottom = e.classList.contains("desc") ? z * 0.2 + "px" : "";
    });
    for (const q of P)
      for (const s of q.stati) {
        s.g = null;
        if (s.f) {
          const r = q.el.querySelector(s.el).getBoundingClientRect();
          s.R = { x: r.x, y: r.y, w: r.width, h: r.height };
          continue;
        }
        s.righe = [...q.el.querySelectorAll(s.vivi)]
          .filter((e) => e.offsetWidth)
          .map((e) => {
            const c = getComputedStyle(e),
              r = e.getBoundingClientRect(),
              z = parseFloat(c.fontSize),
              g = document.createRange();
            g.selectNodeContents(e);
            const b = g.getBoundingClientRect(),
              lh = parseFloat(c.lineHeight) || z,
              cy = e.id == "domanda" ? b.y + b.height / 2 : r.y + lh / 2;
            return { e, txt: e.textContent, z, x: b.x, y: cy + ((as - ds) * z) / 2, font: `900 ${z}px ${FONT}` };
          });
      }
    testi();
  }
  let attesa;
  addEventListener("resize", () => {
    clearTimeout(attesa);
    attesa = setTimeout(misura, 120);
  });
  /* celle dentro le lettere: al massimo 400, una per pallina */
  function lettere(s) {
    if (s.g) return s.g;
    let a = 9e9,
      b = 9e9,
      c = -9e9,
      d = -9e9;
    for (const r of s.righe) {
      prova.font = r.font;
      const m = prova.measureText(r.txt);
      a = Math.min(a, r.x - m.actualBoundingBoxLeft);
      c = Math.max(c, r.x + m.actualBoundingBoxRight);
      b = Math.min(b, r.y - m.actualBoundingBoxAscent);
      d = Math.max(d, r.y + m.actualBoundingBoxDescent);
    }
    if (!s.righe.length) return (s.g = { v: [[0, 0]], p: 1 });
    const q = Math.min(1, 430 / Math.max(c - a, d - b)),
      w = Math.ceil((c - a) * q) + 2,
      h = Math.ceil((d - b) * q) + 2;
    prova.canvas.width = w;
    prova.canvas.height = h;
    prova.setTransform(q, 0, 0, q, -a * q, -b * q);
    for (const r of s.righe) {
      prova.font = r.font;
      prova.fillText(r.txt, r.x, r.y);
    }
    const D2 = prova.getImageData(0, 0, w, h).data;
    prova.setTransform(1, 0, 0, 1, 0, 0);
    const giro = (p) => {
      const v = [],
        e = p * 0.28;
      for (let Y = p / 2, j = 0; Y < h; Y += p * 0.88, j++)
        for (let X = j % 2 ? p : p / 2; X < w; X += p) {
          let n = 0;
          for (const [i, k] of [
            [0, 0],
            [-e, 0],
            [e, 0],
            [0, -e],
            [0, e],
          ])
            if (
              D2[((Math.min(h - 1, Math.max(0, Y + k)) | 0) * w + (Math.min(w - 1, Math.max(0, X + i)) | 0)) * 4 + 3] >
              128
            )
              n++;
          if (n > 2) v.push([X / q + a, Y / q + b]);
        }
      return v;
    };
    let p = 34,
      v = giro(p);
    while (p > 1.6) {
      const n = giro(p * 0.975);
      if (n.length > N) break;
      p *= 0.975;
      v = n;
    }
    return (s.g = { v: v.length ? v : [[a, b]], p: p / q });
  }

  /* ---------- motore ---------- */
  let i = 0,
    verso = null,
    p = 0,
    origine = [0, 0],
    ora = 0,
    prima = 0,
    anim = null,
    sotto = null,
    scoppio = 9;
  const X1 = nuovo(),
    X2 = nuovo(),
    VIVO = nuovo(),
    sx = new Float32Array(N),
    sy = new Float32Array(N),
    ax = new Float32Array(N),
    ay = new Float32Array(N),
    mano = { x: 0, y: -999, giu: false, on: false };
  /* calcola le palline di uno stato. Ritorna quanto le lettere sono "piene" (1 = solide con i buchi, 0 = palline libere) */
  function calcola(q, n, o) {
    const s = q.stati[n],
      t = calma ? 1 : ora,
      ts = calma ? 1 : ora - q.pronto;
    o.fg = q.fg;
    o.stadio = s.stadio;
    o.dy = 0;
    o.s = s;
    if (s.f) {
      s.f(o, s.R, t, ts);
      return 0;
    }
    const g = lettere(s);
    let pieno = 1;
    for (let k = 0; k < N; k++) {
      const c = g.v[k % g.v.length];
      metti(o, k, c[0], c[1], k < g.v.length ? g.p * 0.84 : 0, k < g.v.length ? g.p * 0.84 : 0, 0, q.fg);
    }
    if (s.crolla && !calma && !q.el.querySelector(".con-foto") && ts > 0 && verso === null) {
      const z = ts % 6.6,
        giu = q.el.querySelector(".blocco").getBoundingClientRect().bottom - 4;
      pieno = z < 1.5 ? 1 : z < 5.7 ? 0 : lim((z - 5.7) / 0.6);
      if (!pieno)
        for (let k = 0; k < N; k++) {
          const via = lim((z - 1.6 - caso(k) * 1.1) / 0.7),
            su = dolce(lim((z - 4.7 - caso(k) * 0.25) / 0.75)),
            e = via * via * (1 - su);
          o.y[k] = mix(o.y[k], giu - caso(k * 3) * g.p * 3.6, e);
          o.x[k] += (caso(k * 7) - 0.5) * 44 * e;
        }
    }
    if (s.pesta && !calma) {
      const z = Math.max(0, ts) % 3.4,
        b = z < 0.5 ? z / 0.5 : z > 0.62 && z < 1.02 ? (z - 0.62) / 0.4 : 0,
        H = s.righe[0]?.z || 0;
      o.dy = ts < 0 ? 0 : -4 * b * (1 - b) * H * (z < 0.6 ? 0.13 : 0.07);
      const e = $("schiacciato");
      if (e.offsetWidth) e.style.transform = `scaleY(${(0.36 + Math.max(0, -o.dy / H) * 0.9).toFixed(3)})`;
      for (let k = 0; k < N; k++) o.y[k] += o.dy;
    }
    return pieno;
  }
  const solido = (s, si) => {
    if (s?.resta) for (const r of s.righe) r.e.classList.toggle("solido", si);
  };
  function pallina(c, x, y, w, h, a) {
    if (w < 0.5) return;
    if (h != w) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.4);
      else c.rect(-w / 2, -h / 2, w, h);
      c.fill();
      c.restore();
      return;
    }
    c.beginPath();
    c.arc(x, y, w / 2, 0, TAU);
    c.fill();
  }
  const testo = (c, o) => {
    for (const r of o.s.righe) {
      c.font = r.font;
      c.fillText(r.txt, r.x, r.y + o.dy);
    }
  };
  /* lettere: pieno<.5 le palline si gonfiano fino a riempirle, poi compaiono i buchi */
  function scrivi(o, q, pieno, buchi) {
    const c = vx2,
      g = lettere(o.s);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, L, A);
    c.fillStyle = q.testo;
    if (pieno < 0.5) {
      const z = g.p * mix(0.84, 1.7, pieno * 2);
      for (let k = 0; k < g.v.length && k < N; k++) pallina(c, o.x[k] + sx[k], o.y[k] + sy[k], z, z, 0);
      c.globalCompositeOperation = "destination-in";
      testoUnico(c, o);
    } else {
      testo(c, o);
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = q.fondo;
      const u = lim((pieno - 0.5) * 2) * buchi * lim((o.s.righe[0]?.z || 0) / 170, 0.5, 1);
      for (let k = 0; k < g.v.length && k < N; k++) {
        const e = 0.5 + 0.5 * Math.sin(ora * 1.5 - (o.x[k] * 0.8 + o.y[k]) * 0.0115),
          d = mano.on ? Math.hypot(o.x[k] - mano.x, o.y[k] - mano.y) : 999,
          z = g.p * 0.74 * u * Math.max(0.16 + 0.84 * e * e * e, lim(1.25 - d / 70));
        pallina(c, o.x[k] + sx[k], o.y[k] + sy[k], z, z, 0);
      }
    }
    c.globalCompositeOperation = "source-over";
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(velo, 0, 0);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  /* con più righe serve un'unica maschera */
  const masc = document.createElement("canvas"),
    mc = masc.getContext("2d");
  function testoUnico(c, o) {
    if (o.s.righe.length < 2) {
      testo(c, o);
      return;
    }
    if (masc.width != velo.width || masc.height != velo.height) {
      masc.width = velo.width;
      masc.height = velo.height;
    }
    mc.setTransform(dpr, 0, 0, dpr, 0, 0);
    mc.clearRect(0, 0, L, A);
    testo(mc, o);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(masc, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function sciolte(o, scala = 1) {
    for (let k = 0; k < N; k++) {
      cx.fillStyle = `rgb(${o.c[k * 3] | 0},${o.c[k * 3 + 1] | 0},${o.c[k * 3 + 2] | 0})`;
      pallina(cx, o.x[k] + sx[k], o.y[k] + sy[k], o.w[k] * scala, o.h[k] * scala, o.a[k]);
    }
  }
  /* da una scena all'altra: le lettere si sciolgono (0-.2), le palline volano (.2-.8), le nuove lettere si formano (.8-1) */
  function passaggio(qa, na, qb, nb, e, r) {
    const pa = calcola(qa, na, X1),
      a = { ...X1 },
      pb = calcola(qb, nb, X2),
      sa = qa.stati[na],
      sb = qb.stati[nb];
    if (e < 0.2 && sa.vivi && !sa.resta && pa > 0) {
      scrivi(X1, qa, pa * (1 - e / 0.2), 1);
      return;
    }
    if (e > 0.8 && sb.vivi && !sb.resta) {
      scrivi(X2, qb, (e - 0.8) / 0.2, 1);
      return;
    }
    const ox = origine[0],
      oy = origine[1],
      D1 = Math.hypot(L, A);
    for (let k = 0; k < N; k++) {
      const d = Math.hypot(X1.x[k] - ox, X1.y[k] - oy) / D1,
        w = dolce(lim(lim((e - 0.18) / 0.62) * 1.4 - (r == null ? caso(k) : lim(d)) * 0.4)),
        g = Math.sin(w * Math.PI),
        dx = X2.x[k] - X1.x[k],
        dy = X2.y[k] - X1.y[k],
        x = mix(X1.x[k], X2.x[k], w) - dy * 0.17 * g,
        y = mix(X1.y[k], X2.y[k], w) + dx * 0.17 * g,
        ga = sa.resta ? lim(e / 0.25) : 1,
        gb = sb.resta ? 1 : 1,
        z = (1 + g * 0.5) * ga * gb;
      VIVO.x[k] = x;
      VIVO.y[k] = y;
      VIVO.w[k] = mix(X1.w[k], X2.w[k], w) * z;
      VIVO.h[k] = mix(X1.h[k], X2.h[k], w) * z;
      if (X1.w[k] == X1.h[k] && X2.w[k] == X2.h[k]) VIVO.h[k] = VIVO.w[k];
      VIVO.a[k] = mix(X1.a[k] % TAU, X2.a[k] % TAU, w);
      /* il colore cambia dove è già arrivato il fondo nuovo */
      const c = (r == null ? w > 0.5 : Math.hypot(x - ox, y - oy) < r) ? X2 : X1;
      for (let j = 0; j < 3; j++) VIVO.c[k * 3 + j] = c.c[k * 3 + j];
    }
    sciolte(VIVO);
  }
  function giro(n) {
    const dt = Math.min(0.04, (n - prima) / 1000 || 0);
    prima = n;
    ora += dt;
    festa = Math.max(0, festa - dt * 0.7);
    scoppio += dt;
    if (anim) {
      anim.t += (dt * 1000) / anim.ms;
      p = mix(anim.da, anim.a, anim.a ? dolce(lim(anim.t) * 0.5 + lim(anim.t) * 0.5) : 1 - (1 - lim(anim.t)) ** 3);
      if (anim.t >= 1) {
        const f = anim.fine;
        anim = null;
        f();
      }
      testi();
    }
    /* molla: le palline scappano dal dito e tornano */
    for (let k = 0; k < N; k++) {
      ax[k] = (ax[k] - sx[k] * 90 * dt) * Math.exp(-5.5 * dt);
      ay[k] = (ay[k] - sy[k] * 90 * dt) * Math.exp(-5.5 * dt);
      sx[k] += ax[k] * dt;
      sy[k] += ay[k] * dt;
    }
    const q = P[i];
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.fillStyle = q.fondo;
    cx.fillRect(0, 0, L, A);
    if (verso !== null && p > 0) {
      const z = P[verso],
        D1 = Math.hypot(Math.max(origine[0], L - origine[0]), Math.max(origine[1], A - origine[1])),
        r = 30 + D1 * Math.pow(p, 1.2) * 1.25;
      cx.fillStyle = z.fondo;
      cx.beginPath();
      cx.arc(origine[0], origine[1], r, 0, TAU);
      cx.fill();
      passaggio(q, q.s, z, z.s, p, r);
    } else if (sotto) {
      sotto.t += dt / 0.95;
      if (sotto.t >= 1) {
        sotto = null;
        q.pronto = ora;
        solido(q.stati[q.s], false);
      }
      passaggio(q, sotto ? sotto.da : q.s, q, q.s, sotto ? sotto.t : 1, null);
    } else {
      const s = q.stati[q.s],
        pieno = calcola(q, q.s, X1);
      if (mano.on && !s.vivi && s.f != F.cerchio)
        for (let k = 0; k < N; k++) {
          const dx = X1.x[k] + sx[k] - mano.x,
            dy = X1.y[k] + sy[k] - mano.y,
            d = Math.hypot(dx, dy);
          if (d < 74) {
            const e = ((1 - d / 74) * 2600 * dt) / (d || 1);
            ax[k] += dx * e;
            ay[k] += dy * e;
          }
        }
      if (s.vivi) {
        const e = scoppio < 1.5 ? (scoppio < 0.1 ? 1 - scoppio / 0.1 : lim((scoppio - 1.1) / 0.4)) : 1,
          z = pieno * e;
        if (s.resta) solido(s, scoppio < 1.5);
        if (z > 0 && !(s.resta && scoppio < 1.5)) scrivi(X1, q, z, s.resta ? lim((ora - q.pronto) / 0.5) : 1);
        else sciolte(X1);
      } else sciolte(X1);
    }
    passo[q.id]?.(dt);
    auto(q);
    requestAnimationFrame(giro);
  }
  /* un tocco fa esplodere la scritta */
  function urto(x, y, f = 1300) {
    const q = P[i];
    calcola(q, q.s, X1);
    for (let k = 0; k < N; k++) {
      const dx = X1.x[k] - x,
        dy = X1.y[k] - y,
        d = Math.hypot(dx, dy) || 1,
        e = f * Math.exp(-d / 150) + f * 0.12;
      ax[k] += (dx / d) * e * (0.6 + caso(k) * 0.8);
      ay[k] += (dy / d) * e * (0.6 + caso(k * 3) * 0.8);
    }
    scoppio = 0;
  }
  function testi() {
    const m = (q, o, y) =>
      q.t.forEach((e, k) => {
        const v = o(k);
        e.style.opacity = v >= 1 ? "" : v;
        e.style.transform = v >= 1 ? "" : `translateY(${y(k)}px)`;
      });
    for (const q of P)
      if (q != P[i] && q != P[verso])
        q.t.forEach((e) => {
          e.style.opacity = 0;
        });
    m(
      P[i],
      () => (verso === null ? 1 : lim(1 - p * 4)),
      (k) => -p * (60 + (k % 6) * 22),
    );
    if (verso !== null)
      m(
        P[verso],
        (k) => lim((p - 0.66 - (k % 6) * 0.03) * 5),
        (k) => (1 - lim((p - 0.6 - (k % 6) * 0.03) * 3.2)) * 44,
      );
    const c = verso !== null && p > 0.5 ? verso : i;
    $("barra").style.setProperty("--testo", P[c].testo);
    [...$("tacche").children].forEach((e, k) => e.classList.toggle("si", k <= c));
  }

  /* ---------- cambio di stato dentro una pagina ---------- */
  function vestiStato(q) {
    const s = q.stati[q.s],
      b = s.b ?? q.s;
    q.el.querySelectorAll("[data-scelte]>button").forEach((e, k) => {
      e.classList.toggle("si", k == b);
      e.setAttribute("aria-pressed", k == b);
    });
    q.el.querySelectorAll(".stati>*").forEach((e, k) => e.classList.toggle("si", k == b));
  }
  function stato(q, n, subito) {
    if (!subito && (n == q.s || verso !== null || (sotto && sotto.t < 0.75))) return;
    const da = q.s;
    q.s = n;
    q.da = ora;
    vestiStato(q);
    solido(q.stati[da], true);
    if (q == P[i] && !subito && !calma) {
      solido(q.stati[n], true);
      sotto = { da, t: 0 };
      scoppio = 9;
    } else q.pronto = ora;
  }
  function auto(q) {
    if (!q.auto || calma || verso !== null || sotto || ora - q.da < q.auto + 0.95 || scoppio < 1.5) return;
    if (q.id == "premi") {
      const g = (q.s / PILA) | 0,
        c = q.el.querySelectorAll(".stati>*")[g].classList.contains("con-foto"),
        r = q.s % PILA;
      if (c) {
        if (!q.fermo && ora - q.da > 4.5) stato(q, ((g + 1) % 3) * PILA);
      } else stato(q, r < PILA - 1 ? q.s + 1 : q.fermo ? g * PILA : ((g + 1) % 3) * PILA);
      return;
    }
    if (!q.fermo) stato(q, (q.s + 1) % q.stati.length);
  }
  document.querySelectorAll("[data-scelte]").forEach((d) => {
    const q = pag(d.closest(".s").id);
    if (q)
      [...d.children].forEach(
        (b, n) =>
          (b.onclick = () => {
            q.fermo = true;
            fx("tocco");
            stato(q, q.id == "premi" ? n * PILA : n);
          }),
      );
  });

  /* ---------- da una pagina all'altra ---------- */
  $("tacche").innerHTML = "<i></i>".repeat(P.length);
  const freccia = $("avanti");
  function vesti() {
    const n = P[i + 1];
    freccia.classList.toggle("via", !n || i == 0);
    if (n) {
      freccia.style.background = n.fondo;
      freccia.style.color = n.testo;
    }
    $("indietro").style.visibility = i ? "visible" : "hidden";
    for (const q of P) {
      q.el.classList.toggle("viva", q == P[i] || P[verso] == q);
      q.el.classList.toggle("qui", q == P[i]);
    }
  }
  function apri(n, x, y) {
    sotto = null;
    scoppio = 9;
    solido(P[i].stati[P[i].s], true);
    verso = n;
    origine = [x, y];
    const q = P[n];
    q.pronto = ora + 99;
    arrivo[q.id]?.();
    solido(q.stati[q.s], true);
    q.el.classList.add("viva");
    freccia.classList.add("via");
  }
  function arriva() {
    i = verso;
    verso = null;
    p = 0;
    const q = P[i];
    q.da = q.pronto = ora;
    solido(q.stati[q.s], false);
    vesti();
    testi();
  }
  function torna() {
    verso = null;
    p = 0;
    P[i].pronto = ora;
    solido(P[i].stati[P[i].s], false);
    vesti();
    testi();
  }
  function vai(d, x, y) {
    if (anim || i + d < 0 || i + d >= P.length) return;
    au();
    fx("via");
    if (verso === null) apri(i + d, x ?? L / 2, y ?? A * 0.7);
    anim = { da: p, a: 1, t: 0, ms: calma ? 1 : Math.max(380, 1350 * (1 - p)), fine: arriva };
  }
  const centro = (e) => {
    const r = e.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  let g = null;
  addEventListener("pointerdown", (e) => {
    mano.x = e.clientX;
    mano.y = e.clientY;
    mano.on = mano.giu = true;
    if (anim || !e.isPrimary || e.target.closest("button")) return;
    if (e.target.closest("[data-gioco]")) {
      prendi(e);
      return;
    }
    g = { x: e.clientX, y: e.clientY, t: performance.now(), d: 0, l: 0 };
  });
  addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    mano.x = e.clientX;
    mano.y = e.clientY;
    mano.on = true;
    if (tiro) {
      mira(e);
      return;
    }
    if (!g) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.d) {
      if (Math.hypot(dx, dy) < 10) return;
      const d = (Math.abs(dx) >= Math.abs(dy) ? dx : dy) < 0 ? 1 : -1;
      if (i + d < 0 || i + d >= P.length) {
        g = null;
        return;
      }
      g.d = d;
      g.o = Math.abs(dx) >= Math.abs(dy) ? 0 : 1;
      au();
      apri(i + d, e.clientX, e.clientY);
    }
    g.l = (g.o ? dy : dx) * -g.d;
    origine = [e.clientX, e.clientY];
    p = lim(g.l / (Math.min(palco.clientWidth, A) * 0.95), 0, 0.96);
    testi();
  });
  addEventListener("pointerup", (e) => {
    mano.giu = false;
    if (e.pointerType != "mouse") mano.on = false;
    if (tiro) {
      calcia(e);
      return;
    }
    if (!g) return;
    const q = g,
      ms = performance.now() - g.t;
    g = null;
    if (!q.d) {
      if (ms < 450 && !sotto) {
        urto(e.clientX, e.clientY);
        fx("scoppio");
        navigator.vibrate?.(8);
      }
      return;
    }
    if (p > 0.22 || (q.l / ms > 0.4 && q.l > 24)) vai(q.d);
    else anim = { da: p, a: 0, t: 0, ms: 260, fine: torna };
  });
  addEventListener("pointercancel", () => {
    mano.on = mano.giu = false;
    tiro = null;
    if (g?.d) anim = { da: p, a: 0, t: 0, ms: 260, fine: torna };
    g = null;
  });
  document.addEventListener("pointerleave", () => (mano.on = false));
  addEventListener("keydown", (e) => {
    if (["ArrowRight", "ArrowDown"].includes(e.key)) vai(1);
    if (["ArrowLeft", "ArrowUp"].includes(e.key)) vai(-1);
  });
  freccia.onclick = () => vai(1, ...centro(freccia));
  $("indietro").onclick = () => vai(-1, ...centro($("indietro")));
  $("inizia").onclick = () => {
    au();
    ac?.resume();
    vai(1, ...centro($("inizia")));
  };
  $("rivedi").onclick = () => {
    if (anim) return;
    for (const q of P) {
      q.fermo = false;
      if (q.stati.length > 1) stato(q, 0, true);
    }
    azzera();
    $("caltesto").textContent = invitoCal;
    apri(0, ...centro($("rivedi")));
    fx("via");
    anim = { da: 0, a: 1, t: 0, ms: calma ? 1 : 1350, fine: arriva };
  };

  /* ---------- pagine speciali ---------- */
  const arrivo = {
      rebrand: () => {
        $("vecchio").classList.remove("via");
        stato(pag("rebrand"), 0, true);
        pag("rebrand").pronto = ora + 99;
      },
    },
    passo = {};
  passo.rebrand = () => {
    const q = pag("rebrand"),
      t = ora - q.pronto;
    if (q.s || verso !== null) return;
    if (t > 2.8) $("vecchio").classList.add("via");
    if (t > 4.6) {
      stato(q, 1);
      fx("via");
    }
  };
  const invitoCal = $("caltesto").textContent,
    segna = () => {
      const q = pag("cal");
      if (q.s || sotto) return;
      $("caltesto").innerHTML =
        "<b>Lunedì 24 maggio 2027</b>Inizia il Torneo delle Leve. Avete cinque mesi per scaldarvi.";
      misura();
      stato(q, 1);
      fx("gol");
    };
  $("d24").onclick = segna;
  passo.cal = () => {
    if (verso === null && ora - pag("cal").da > 6) segna();
  };

  /* ---------- rigori ---------- */
  const campo = $("campo"),
    palla = $("palla"),
    portiere = $("portiere"),
    linea = $("mira").querySelector("line"),
    bersaglio = $("mira").querySelector("circle"),
    parola = $("parola");
  let tiro = null,
    occupato = false,
    gol = 0,
    Q = [];
  const dico = (s) => ($("rtesto").textContent = s),
    istruzioni = () => dico(`Tiro ${Q.length + 1} di 5. Trascina il pallone verso la porta e lascialo andare.`);
  const segni = () =>
    ($("tiri").innerHTML = Array.from(
      { length: 5 },
      (_, k) => `<i class="${Q[k] || ""}">${Q[k] == "g" ? "✓" : Q[k] ? "✕" : ""}</i>`,
    ).join(""));
  /* la pagina dopo riprende i gol fatti a Poletto */
  function lega() {
    $("legame").textContent =
      Q.length < 5
        ? "Ventitré gol in tutto, rigori compresi. E tu a Poletto quanti ne avresti fatti?"
        : gol >= 3
          ? `Tu a Poletto ne hai fatti ${gol}: potresti giocare in una di queste due squadre.`
          : `Tu a Poletto ${gol == 1 ? "ne hai fatto uno" : gol ? "ne hai fatti due" : "nemmeno uno"}: qui hanno fatto decisamente meglio. Ventitré gol, rigori compresi.`;
  }
  function azzera() {
    gol = 0;
    Q = [];
    lega();
    occupato = false;
    tiro = null;
    segni();
    $("tiri").hidden = false;
    $("tiri").style.display = "";
    $("riprova").hidden = true;
    $("rtitolo").textContent = "Segna a Poletto";
    istruzioni();
    $("rigori").classList.remove("finita");
    $("invito").classList.remove("via");
    for (const e of [palla, portiere]) e.getAnimations().forEach((a) => a.cancel());
    stato(pag("rigori"), 0, true);
    misura();
  }
  $("riprova").onclick = () => {
    azzera();
    fx("tocco");
  };
  const geo = () => {
    const c = campo.getBoundingClientRect(),
      r = $("porta").getBoundingClientRect();
    return {
      c,
      r,
      bx: c.width / 2,
      by: c.height * 0.86,
      x0: r.x - c.x,
      x1: r.right - c.x,
      y0: r.y - c.y,
      y1: r.bottom - c.y,
    };
  };
  function prendi(e) {
    if (occupato) return;
    au();
    tiro = { x: e.clientX, y: e.clientY };
    $("invito").classList.add("via");
  }
  /* dove va il pallone: la direzione è quella del dito, la lunghezza decide l'altezza */
  function dove(e) {
    const G = geo(),
      dx = e.clientX - tiro.x,
      dy = e.clientY - tiro.y;
    if (dy > -22) return null;
    const l = lim((Math.hypot(dx, dy) - 22) / (G.c.height * 0.36)),
      y = mix(G.y1 - 26, G.y0 + 22, l),
      x = G.bx + (dx / -dy) * (G.by - y);
    return { G, x: lim(x, -20, G.c.width + 20), y };
  }
  function mira(e) {
    const d = dove(e);
    $("mira").classList.toggle("si", !!d);
    if (!d) return;
    linea.setAttribute("x1", d.G.bx);
    linea.setAttribute("y1", d.G.by);
    linea.setAttribute("x2", d.x);
    linea.setAttribute("y2", d.y);
    bersaglio.setAttribute("cx", d.x);
    bersaglio.setAttribute("cy", d.y);
  }
  function calcia(e) {
    const d = dove(e);
    tiro = null;
    $("mira").classList.remove("si");
    if (!d) {
      dico("Trascina il pallone in su, verso la porta, e lascialo.");
      $("invito").classList.remove("via");
      return;
    }
    occupato = true;
    fx("calcio");
    const { G, x, y } = d,
      W = G.x1 - G.x0,
      fuori = x < G.x0 + 12 || x > G.x1 - 12,
      kx =
        Math.random() < 0.4
          ? lim(x + (Math.random() - 0.5) * W * 0.14, G.x0 + W * 0.14, G.x1 - W * 0.14)
          : G.x0 + W * [0.16, 0.33, 0.5, 0.67, 0.84][(Math.random() * 5) | 0],
      para = !fuori && Math.abs(kx - x) < W * 0.155,
      V = calma ? 1 : 640,
      sc = 0.55,
      lato = (kx - G.bx) / W;
    const by = y - G.by,
      bx = x - G.bx,
      alto = -G.c.height * 0.07;
    palla.animate(
      [
        { transform: "none" },
        { transform: `translate(${bx * 0.55}px,${by * 0.55 + alto}px) scale(.8) rotate(260deg)`, offset: 0.5 },
        { transform: `translate(${bx}px,${by}px) scale(${sc}) rotate(480deg)` },
      ],
      { duration: V, easing: "cubic-bezier(.2,.5,.5,1)", fill: "forwards" },
    );
    const h = G.y1 - G.y0,
      sale = para ? lim((y - (G.y1 - h * 0.62)) * 0.9, -h * 0.42, h * 0.2) : -h * 0.12;
    portiere.animate(
      [
        { transform: "none" },
        { transform: `translate(${lato * W * 0.25}px,6px) rotate(${lato * 18}deg)`, offset: 0.3 },
        { transform: `translate(${(kx - G.bx) * 0.52}px,${sale}px) rotate(${lim(lato * 150, -74, 74)}deg)` },
      ],
      { duration: V * 1.02, easing: "cubic-bezier(.3,.1,.3,1)", fill: "forwards" },
    );
    setTimeout(() => {
      const ok = !para && !fuori;
      if (ok) {
        gol++;
        festa = 1.3;
      }
      Q.push(ok ? "g" : "x");
      segni();
      fx(ok ? "gol" : "no");
      navigator.vibrate?.(ok ? [25, 50, 25] : 35);
      if (para)
        palla.animate(
          [
            { transform: `translate(${bx}px,${by}px) scale(${sc})` },
            {
              transform: `translate(${bx * 0.86}px,${by * 0.42}px) scale(.8) rotate(220deg)`,
            },
          ],
          { duration: 620, easing: "cubic-bezier(.2,.6,.5,1)", fill: "forwards" },
        );
      else if (ok)
        palla.animate(
          [
            { transform: `translate(${bx}px,${by}px) scale(${sc})` },
            { transform: `translate(${bx}px,${G.y1 - 16 - G.by}px) scale(${sc})` },
          ],
          { duration: 520, easing: "cubic-bezier(.5,0,.9,1)", fill: "forwards" },
        );
      campo.classList.add("parla");
      setTimeout(() => campo.classList.remove("parla"), 1400);
      parola.textContent = ok ? "Gol!" : fuori ? "Fuori" : "Parata";
      parola.style.color = ok ? C.lime : "#fff";
      parola.animate(
        [
          { opacity: 0, transform: "scale(.3) rotate(-8deg)" },
          { opacity: 1, transform: "scale(1.12)", offset: 0.18 },
          { opacity: 1, transform: "scale(1)", offset: 0.3 },
          { opacity: 1, transform: "scale(1)", offset: 0.85 },
          { opacity: 0, transform: "scale(1)" },
        ],
        { duration: 1500 },
      );
      dico(
        ok
          ? ["Poletto finge di niente.", "Dentro, senza discussioni.", "E pure bello."][Q.length % 3]
          : fuori
            ? "Il pallone lo vai a prendere tu."
            : ["Se lo aspettava.", "Non è miglior portiere per caso.", "C’era già arrivato."][Q.length % 3],
      );
      setTimeout(() => {
        if (Q.length < 5) {
          for (const e2 of [palla, portiere]) e2.getAnimations({ subtree: false }).forEach((a) => a.cancel());
          occupato = false;
          istruzioni();
          if (Q.length < 2) $("invito").classList.remove("via");
          return;
        }
        $("segnati").textContent = gol;
        $("rtitolo").textContent = gol >= 3 ? "Niente male" : "Si può fare meglio";
        lega();
        dico(
          gol >= 3
            ? "Ma c’è una partita in cui hanno segnato molto più di te. Vai avanti."
            : "C’è una partita in cui ai rigori hanno fatto molto meglio di te. Vai avanti.",
        );
        $("rigori").classList.add("finita");
        $("tiri").style.display = "none";
        $("riprova").hidden = false;
        misura();
        stato(pag("rigori"), 1, true);
        urto(L / 2, A * 0.5, 1800);
        fx("via");
      }, 1450);
    }, V);
  }

  /* ---------- musica ---------- */
  let ac,
    uscita,
    suona = true,
    batt = 0,
    quando = 0,
    rumore;
  function au() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || webkitAudioContext)();
      uscita = ac.createGain();
      uscita.gain.value = 0.4;
      uscita.connect(ac.destination);
      quando = ac.currentTime + 0.1;
      setInterval(ritmo, 60);
    } catch (e) {
      ac = null;
    }
  }
  function nota(f, at, len, tipo, v, f2) {
    const o = ac.createOscillator(),
      q = ac.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len);
    q.gain.setValueAtTime(v, at);
    q.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(q).connect(uscita);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  function soffio(at, len, v, hz) {
    if (!rumore) {
      rumore = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = rumore.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(),
      q = ac.createGain(),
      f = ac.createBiquadFilter();
    f.type = hz > 4000 ? "highpass" : "bandpass";
    f.frequency.value = hz;
    s.buffer = rumore;
    q.gain.setValueAtTime(v, at);
    q.gain.exponentialRampToValueAtTime(0.001, at + len);
    s.connect(f).connect(q).connect(uscita);
    s.start(at, Math.random() * 0.4, len);
    return f;
  }
  function ritmo() {
    if (!suona || document.hidden) {
      quando = ac.currentTime + 0.05;
      return;
    }
    while (quando < ac.currentTime + 0.15) {
      const b = batt % 16,
        r = [55, 65.4, 49, 43.65][(batt >> 4) % 4],
        n = quando;
      if (b % 4 == 0) nota(140, n, 0.2, "sine", 0.75, 44);
      if (b == 4 || b == 12) soffio(n, 0.15, 0.42, 1800);
      if (b % 4 == 2) soffio(n, 0.05, 0.14, 8000);
      if ([0, 3, 6, 8, 11, 14].includes(b)) nota(r, n, 0.17, "sawtooth", 0.1);
      if ([0, 3, 6].includes(b))
        [4, 5, 6].forEach((m) => nota(r * m * (m == 5 ? 0.952 : 1), n, 0.22, "triangle", 0.05));
      batt++;
      quando += 60 / 112 / 4;
    }
  }
  function fx(k) {
    if (!ac || !suona) return;
    const n = ac.currentTime;
    if (k == "via") {
      const f = soffio(n, 0.6, 0.3, 700);
      f.frequency.exponentialRampToValueAtTime(3600, n + 0.45);
      nota(130, n, 0.5, "sine", 0.22, 390);
    }
    if (k == "tocco") nota(420, n, 0.09, "sine", 0.25, 640);
    if (k == "scoppio") {
      soffio(n, 0.12, 0.3, 2400);
      nota(240, n, 0.16, "sine", 0.4, 90);
    }
    if (k == "calcio") nota(190, n, 0.14, "sine", 0.8, 55);
    if (k == "no") nota(150, n, 0.3, "triangle", 0.35, 65);
    if (k == "gol") [0, 4, 7, 12].forEach((s, j) => nota(330 * 2 ** (s / 12), n + j * 0.07, 0.4, "triangle", 0.17));
  }
  $("suono").onclick = () => {
    au();
    suona = !suona;
    $("onde").style.display = suona ? "" : "none";
    $("suono").setAttribute("aria-label", suona ? "Togli la musica" : "Metti la musica");
  };

  /* ---------- via ---------- */
  for (const q of P) {
    vestiStato(q);
    q.stati.forEach((s) => {
      if (s.resta) q.el.querySelectorAll(s.vivi).forEach((e) => e.classList.add("solido"));
    });
  }
  Promise.all([
    document.fonts.load("900 100px Spartan"),
    document.fonts.load("800 40px Spartan"),
    document.fonts.load("600 18px Figtree"),
  ])
    .catch(() => {})
    .then(() => {
      azzera();
      vesti();
      testi();
      requestAnimationFrame(giro);
    });
}
