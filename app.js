/* Mozzangeles Wrapped. I contenuti stanno in contenuti.js e si cambiano da editor.html. */
(() => {
  const $ = (i) => document.getElementById(i),
    palco = $("palco"),
    velo = $("velo"),
    vx = velo.getContext("2d"),
    calma = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const NERO = "#000000",
    ARANCIO = "#ff9f0a",
    AZZURRO = "#7abcd6",
    BIANCO = "#ffffff",
    ROSSO = "#e8231a";
  let W = 390,
    H = 760,
    dpr = 1;

  /* ---------- numeri utili ---------- */
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    mix = (a, b, t) => a + (b - a) * t,
    tra = (t, a, b) => lim((t - a) / (b - a)),
    esce = (t) => 1 - (1 - t) ** 3,
    dolce = (t) => t * t * (3 - 2 * t),
    molla = (t, f = 9, s = 5) => (t <= 0 ? 0 : 1 - Math.exp(-s * t) * Math.cos(f * t)),
    rimbalzo = (t) =>
      t < 0.5
        ? 4 * t * t
        : t < 0.78
          ? 1 - 0.13 * (1 - ((t - 0.64) / 0.14) ** 2)
          : 1 - 0.035 * Math.max(0, 1 - ((t - 0.89) / 0.11) ** 2),
    caso = (k) => {
      const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

  /* ---------- testi ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
    br = (s) => esc(s).replace(/\n/g, "<br>"),
    linee = (s) =>
      String(s ?? "")
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
    src = (v) => (typeof v == "string" ? v : v?.src || ""),
    colore = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d),
    luce = (h) => {
      const c = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
      return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    },
    crea = (cls, padre, testo) => {
      const e = document.createElement("div");
      e.className = cls;
      if (testo != null) e.textContent = testo;
      padre?.append(e);
      return e;
    };

  /* ---------- scritte elastiche ----------
   Il carattere va da strettissimo a larghissimo: ogni riga riempie esattamente la fascia che le tocca. */
  const FONT = "Anybody",
    CAP = 0.675,
    ACC = 0.165,
    BASE = 0.7775,
    V0 = 74,
    V1 = 150;
  const metro = crea("metro", document.body),
    larghi = new Map();
  function larghezze(t) {
    if (!larghi.has(t)) {
      metro.textContent = t;
      const m = (v) => ((metro.style.fontStretch = v + "%"), metro.getBoundingClientRect().width || 1);
      larghi.set(t, [m(V0), m(V1)]);
    }
    return larghi.get(t);
  }
  const maiusc = (t) => String(t ?? "").toUpperCase(),
    accento = (t) => (/[ÀÈÉÌÒÙÁÍÓÚÜÖÄ]/.test(t) ? ACC : 0),
    /* altezza "naturale" di una riga larga w: serve a dare più spazio alle parole corte */
    naturale = (t, w) => {
      const [a, b] = larghezze(maiusc(t));
      return (CAP * w * 100) / mix(a, b, 0.3);
    };
  class Riga {
    constructor(testo, padre, cls = "") {
      this.t = maiusc(testo);
      this.e = crea("r " + cls, padre);
      this.s = document.createElement("span");
      this.s.textContent = this.t;
      this.e.append(this.s);
    }
    /* prepara la riga per una fascia larga w e alta h */
    fissa(w, h, { max = 1.5, allarga = 1.7 } = {}) {
      const [a, b] = larghezze(this.t),
        C = CAP + accento(this.t);
      h = Math.max(4, h);
      let fs = h / C,
        v = V0,
        sx = 1,
        sy = 1;
      const R = (w / fs) * 100;
      if (R < a) {
        fs = (w / a) * 100;
        sy = Math.min(max, h / (fs * C));
      } else if (R > b) {
        v = V1;
        sx = Math.min(allarga, R / b);
      } else v = V0 + ((R - a) / (b - a)) * (V1 - V0);
      this.h = fs * C * sy;
      this.w = R < a ? w : R > b ? (fs * b * sx) / 100 : w;
      Object.assign(this.s.style, {
        fontSize: fs + "px",
        fontStretch: v + "%",
        transform: `translateY(${-(BASE - C) * fs * sy}px) scale(${sx},${sy})`,
      });
      this.fs = fs;
      this.sx = sx;
      this.sy = sy;
      return this;
    }
    /* la mette a (x,y) alta h: si schiaccia o si allunga */
    posa(x, y, h = this.h, w = this.w, extra = "") {
      this.e.style.transform = `translate(${x}px,${y}px) ${extra} scale(${w / this.w},${Math.max(0, h) / this.h})`;
      this.e.style.visibility = h < 0.6 ? "hidden" : "";
    }
    lettere() {
      if (this.l) return this.l;
      this.s.textContent = "";
      this.e.setAttribute("role", "img");
      this.e.setAttribute("aria-label", this.t);
      return (this.l = [...this.t].map((c) => {
        const i = document.createElement("i");
        i.textContent = c;
        this.s.append(i);
        return i;
      }));
    }
    cambia(t) {
      t = maiusc(t);
      if (t != this.t) {
        this.t = t;
        this.s.textContent = t;
      }
    }
  }

  /* ---------- forme ---------- */
  /* lo scudo del logo, largo s e centrato in (x,y) */
  const P = (x, y, s) => (a, b) =>
    `${(x + ((a - 450) / 900) * s).toFixed(1)} ${(y + ((b - 640) / 900) * s).toFixed(1)}`;
  function scudo(x, y, s) {
    const p = P(x, y, s);
    return `M${p(4, 285)}C${p(4, 252)} ${p(14, 236)} ${p(42, 228)}C${p(310, 131)} ${p(590, 131)} ${p(858, 228)}C${p(886, 236)} ${p(896, 252)} ${p(896, 285)}C${p(898, 660)} ${p(735, 985)} ${p(482, 1212)}Q${p(450, 1236)} ${p(418, 1212)}C${p(165, 985)} ${p(2, 660)} ${p(4, 285)}Z`;
  }
  function esagono(x, y, r, g = 0) {
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6 + g;
      d += (k ? "L" : "M") + (x + r * Math.cos(a)).toFixed(1) + " " + (y + r * Math.sin(a)).toFixed(1);
    }
    return d + "Z";
  }
  function stella(x, y, r, g = 0) {
    let d = "";
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2 + g,
        q = k % 2 ? r * 0.44 : r;
      d += (k ? "L" : "M") + (x + q * Math.cos(a)).toFixed(1) + " " + (y + q * Math.sin(a)).toFixed(1);
    }
    return d + "Z";
  }
  const riempi = (c, d, col) => {
      c.fillStyle = col;
      c.fill(new Path2D(d));
    },
    contorno = (c, d, col, w) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineJoin = "round";
      c.stroke(new Path2D(d));
    };
  /* strisce del calabrone, oblique, che scorrono */
  function strisce(c, x, y, w, h, c1, c2, passo, sposta = 0, obliquo = 0.32) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = c1;
    c.fillRect(x, y, w, h);
    c.fillStyle = c2;
    const o = h * obliquo,
      s = ((sposta % (passo * 2)) + passo * 2) % (passo * 2);
    c.beginPath();
    for (let k = x - o - passo * 2 + s; k < x + w + o; k += passo * 2) {
      c.moveTo(k, y + h);
      c.lineTo(k + o, y);
      c.lineTo(k + o + passo, y);
      c.lineTo(k + passo, y + h);
      c.closePath();
    }
    c.fill();
    c.restore();
  }
  /* palloni: stessi colori e stesso tratto nero del logo */
  const figure = new Map();
  function palla(c, x, y, r, a, tipo) {
    /* i palloni piccoli si disegnano una volta sola e poi si copiano */
    if (r > 110) return disegnaPalla(c, x, y, r, a, tipo);
    const g = Math.ceil(r / 12) * 12,
      k = tipo + g;
    let f = figure.get(k);
    if (!f) {
      f = document.createElement("canvas");
      f.width = f.height = g * 4 + 8;
      const q = f.getContext("2d");
      disegnaPalla(q, g * 2 + 4, g * 2 + 4, g * 2, 0, tipo);
      figure.set(k, f);
    }
    const l = (r * f.width) / (g * 4);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.drawImage(f, -l, -l, l * 2, l * 2);
    c.restore();
  }
  function disegnaPalla(c, x, y, r, a, tipo) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.lineCap = "round";
    c.lineJoin = "round";
    const o = r * 0.085;
    c.beginPath();
    c.arc(0, 0, r - o / 2, 0, 7);
    c.fillStyle = tipo == "basket" ? ARANCIO : BIANCO;
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = c.strokeStyle = NERO;
    c.lineWidth = o;
    if (tipo == "basket") {
      c.beginPath();
      c.moveTo(-r, 0);
      c.lineTo(r, 0);
      c.moveTo(0, -r);
      c.lineTo(0, r);
      c.stroke();
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(s * r * 1.18, 0, r * 0.82, 0, 7);
        c.stroke();
      }
    } else if (tipo == "volley") {
      for (let k = 0; k < 3; k++) {
        c.save();
        c.rotate((k * Math.PI * 2) / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(r * 0.62, -r * 0.1, r * 1.05, -r * 0.62);
        c.lineTo(r * 1.4, r * 0.5);
        c.quadraticCurveTo(r * 0.75, r * 0.62, 0, 0);
        c.fillStyle = AZZURRO;
        c.fill();
        for (const s of [0, 0.34, 0.7]) {
          c.beginPath();
          c.moveTo(r * s * 0.35, r * s * 0.6);
          c.quadraticCurveTo(r * 0.66, -r * 0.1 + r * s * 0.72, r * 1.1, -r * 0.62 + r * s);
          c.stroke();
        }
        c.restore();
      }
    } else {
      const pen = (px, py, q, g) => {
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const b = (k * Math.PI * 2) / 5 + g;
          c[k ? "lineTo" : "moveTo"](px + q * Math.cos(b), py + q * Math.sin(b));
        }
        c.closePath();
        c.fill();
      };
      pen(0, 0, r * 0.37, -Math.PI / 2);
      for (let k = 0; k < 5; k++) {
        const b = (k * Math.PI * 2) / 5 - Math.PI / 2;
        c.beginPath();
        c.moveTo(r * 0.35 * Math.cos(b), r * 0.35 * Math.sin(b));
        c.lineTo(r * 0.7 * Math.cos(b), r * 0.7 * Math.sin(b));
        c.stroke();
        pen(r * 0.98 * Math.cos(b), r * 0.98 * Math.sin(b), r * 0.38, b + Math.PI);
      }
    }
    c.restore();
    c.beginPath();
    c.arc(0, 0, r - o / 2, 0, 7);
    c.strokeStyle = NERO;
    c.lineWidth = o;
    c.stroke();
    c.restore();
  }
  /* profilo di palazzi, come quello del logo */
  const PALAZZI = [0.42, 0.62, 0.5, 0.86, 0.58, 0.74, 1, 0.66, 0.9, 0.52, 0.7, 0.46];
  function skyline(c, x, y, w, h, col, luci, T = 0, finestra = 0) {
    const n = PALAZZI.length,
      b = w / n;
    c.fillStyle = col;
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const a = h * PALAZZI[k];
      c.rect(x + k * b - 0.5, y - a, b + 1, a);
      if (k == 6) c.rect(x + (k + 0.45) * b, y - a - h * 0.16, b * 0.1, h * 0.17);
      if (k == 3) {
        c.moveTo(x + k * b, y - a);
        c.lineTo(x + (k + 0.5) * b, y - a - h * 0.09);
        c.lineTo(x + (k + 1) * b, y - a);
      }
    }
    c.fill();
    if (!finestra) return;
    c.fillStyle = luci;
    for (let k = 0; k < n; k++) {
      const a = h * PALAZZI[k],
        g = b / 4;
      for (let j = 0; j < 3; j++)
        for (let i = 1; i < a / g - 1; i++) {
          const z = caso(k * 71 + j * 13 + i * 7);
          if (z < finestra * (0.5 + 0.12 * Math.sin(T * 1.3 + z * 40)))
            c.fillRect(x + k * b + g * (0.68 + j), y - a + g * i, g * 0.55, g * 0.55);
        }
    }
  }
  function copri(c, m, x, y, w, h, py = 50) {
    const q = Math.max(w / m.naturalWidth, h / m.naturalHeight),
      a = m.naturalWidth * q,
      b = m.naturalHeight * q;
    c.drawImage(m, x + (w - a) / 2, y + ((h - b) * py) / 100, a, b);
  }
  /* foto in bianco e nero, se scelto nelle impostazioni */
  const grigio = (c, x, y, w, h) => {
    if (!document.body.classList.contains("bn")) return;
    c.save();
    c.globalCompositeOperation = "saturation";
    c.fillStyle = "#808080";
    c.fillRect(x, y, w, h);
    c.restore();
  };
  /* i browser più vecchi non hanno i rettangoli arrotondati */
  CanvasRenderingContext2D.prototype.roundRect ||= function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
  const immagini = new Map();
  function immagine(u, fatto) {
    if (!u) return null;
    let m = immagini.get(u);
    if (!m) {
      m = new Image();
      m.onload = () => (m.ok = true);
      m.onerror = () => console.warn("Immagine non trovata: " + u.slice(0, 80));
      m.src = u;
      immagini.set(u, m);
    }
    if (!m.ok && fatto) m.addEventListener("load", fatto);
    return m;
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
    if (k == "sirena") for (let j = 0; j < 4; j++) nota(j % 2 ? 392 : 523, n + j * 0.36, 0.38, "square", 0.07);
    if (k == "gol") [0, 4, 7, 12].forEach((s, j) => nota(330 * 2 ** (s / 12), n + j * 0.07, 0.4, "triangle", 0.17));
  }

  /* ---------- passaggi di scena ----------
   Ogni passaggio è una funzione di t (0 = pagina A, 1 = pagina B): si può trascinare avanti e indietro col dito.
   "velo" è la tela che sta davanti a tutte e due. */
  const cl = (q, d) => (q.el.style.clipPath = d ? `path("${d}")` : ""),
    tr = (q, s, o) => {
      q.el.style.transform = s;
      if (o) q.el.style.transformOrigin = o;
    };
  /* copie della pagina A da tagliare a pezzi */
  function copie(c, n) {
    if (c.pezzi) return c.pezzi;
    c.pezzi = Array.from({ length: n }, () => {
      const e = c.A.el.cloneNode(true),
        vere = c.A.el.querySelectorAll("canvas");
      e.classList.add("pezzo");
      e.setAttribute("aria-hidden", "true");
      e.inert = true;
      e.querySelectorAll("canvas").forEach((t, k) => {
        t.width = W;
        t.height = H;
        if (vere[k].width) t.getContext("2d").drawImage(vere[k], 0, 0, W, H);
      });
      e.style.cssText = c.A.el.style.cssText;
      e.style.visibility = "visible";
      e.style.zIndex = 4;
      palco.append(e);
      return e;
    });
    return c.pezzi;
  }
  /* apre un buco nel velo: da lì si vede la pagina che sta sotto */
  const buca = (d) => {
    vx.globalCompositeOperation = "destination-out";
    vx.fill(new Path2D(d));
    vx.globalCompositeOperation = "source-over";
  };
  const PASSAGGI = {
    /* si entra nello scudo del logo, uno dentro l'altro */
    scudo(t, { A, B }) {
      const S = Math.max(W * 1.9, H * 1.5),
        y = H * 0.47,
        col = [NERO, A.acc, BIANCO, NERO, B.acc, B.fondo],
        s = col.map((_, k) => S * tra(t, k * 0.075, 0.6 + k * 0.08) ** 2.4);
      col.forEach((c, k) => s[k] > 1 && k < 5 && riempi(vx, scudo(W / 2, y + s[k] * 0.08, s[k]), c));
      tr(A, `scale(${1 + t * t * 1.4})`, `50% ${y}px`);
      const foro = scudo(W / 2, y + s[5] * 0.08, Math.max(0.1, s[5]));
      buca(foro);
      cl(B, foro);
      tr(B, "");
      B.el.style.zIndex = 6;
    },
    /* strisce del calabrone che chiudono e riaprono */
    strisce(t, { B }) {
      const n = 7,
        o = W * 0.34,
        l = (W + o) / n + 1;
      for (let k = 0; k < n; k++) {
        const d = (k / n) * 0.18,
          a = dolce(tra(t, d, d + 0.34)),
          b = dolce(tra(t, d + 0.48, d + 0.82)),
          su = k % 2;
        const y0 = su ? H * (1 - a) : H * b,
          y1 = su ? H * (1 - b) : H * a;
        if (y1 <= y0) continue;
        const X = (y) => k * l - o + o * (1 - y / H);
        vx.fillStyle = k % 2 ? NERO : ARANCIO;
        vx.beginPath();
        vx.moveTo(X(y0), y0);
        vx.lineTo(X(y0) + l + 1, y0);
        vx.lineTo(X(y1) + l + 1, y1);
        vx.lineTo(X(y1), y1);
        vx.fill();
      }
      B.el.style.opacity = t > 0.46 ? 1 : 0;
    },
    /* A si schiaccia in alto mentre B sale dal basso, con le strisce in mezzo */
    fisarmonica(t, { A, B }) {
      const e = dolce(t),
        y = H * (1 - e),
        g = Math.sin(Math.PI * t) * H * 0.3;
      tr(A, `scaleY(${Math.max(0.001, (y - g * (1 - e)) / H)})`, "0 0");
      tr(B, `scaleY(${Math.max(0.001, (H - y - g * e) / H)})`, "0 100%");
      let z = y - g * (1 - e);
      [0.1, 0.16, 0.24, 0.24, 0.16, 0.1].forEach((q, k) => {
        vx.fillStyle = [NERO, ARANCIO, NERO, AZZURRO, NERO, BIANCO][k];
        vx.fillRect(0, z - 0.5, W, g * q + 1.5);
        z += g * q;
      });
    },
    /* un pallone enorme rotola e si porta dietro la pagina nuova */
    pallone(t, { B }, tipo = "calcio") {
      const R = Math.min(H * 0.36, W * 0.72),
        e = mix(t, dolce(t), 0.6),
        x = mix(-R * 1.05, W + R * 1.05, e),
        y = H * 0.52 - Math.abs(Math.sin(e * Math.PI * 2)) * H * 0.1;
      cl(B, `M-20 -20H${x}V${y - R * 0.96}A${R * 0.96} ${R * 0.96} 0 0 1 ${x} ${y + R * 0.96}V${H + 20}H-20Z`);
      B.el.style.zIndex = 6;
      palla(vx, x, y, R, x / R, tipo);
    },
    basket: (t, c) => PASSAGGI.pallone(t, c, "basket"),
    volley: (t, c) => PASSAGGI.pallone(t, c, "volley"),
    /* i palazzi salgono come un equalizzatore */
    skyline(t, { B }) {
      const n = 8,
        l = W / n;
      let d = `M-1 ${H + 9}`;
      for (let k = 0; k < n; k++) {
        const z = caso(k + 3) * 0.3,
          e = tra(t, z, z + 0.62),
          h = H * 1.12 * dolce(e) + Math.sin(e * 22 + k) * H * 0.045 * Math.sin(Math.PI * e),
          y = H - h,
          g = l * 0.42;
        d += `L${k * l - 0.5} ${y}L${(k + 1) * l + 0.5} ${y}`;
        vx.fillStyle = NERO;
        vx.fillRect(k * l - 0.5, y - g, l + 1, g + 1);
        vx.fillStyle = k % 3 ? ARANCIO : BIANCO;
        if (h > g)
          for (let j = 0; j < 3; j++) vx.fillRect(k * l + l * (0.17 + j * 0.26), y - g * 0.66, l * 0.14, g * 0.36);
      }
      cl(B, d + `L${W + 1} ${H + 9}Z`);
      B.el.style.zIndex = 6;
    },
    /* un alveare cresce e copre tutto */
    esagoni(t, { B }) {
      const r = W / 5.2,
        dx = r * Math.sqrt(3),
        dy = r * 1.5,
        D = Math.hypot(W, H) / 2;
      for (const giro of [0, 1])
        for (let j = -1; j * dy < H + r; j++)
          for (let i = -1; i * dx < W + dx; i++) {
            const x = i * dx + (j & 1 ? dx / 2 : 0),
              y = j * dy,
              z = Math.hypot(x - W / 2, y - H / 2) / D,
              k = caso(i * 17 + j * 5 + 90),
              t0 = giro ? 0.52 + z * 0.22 : z * 0.24,
              e = esce(tra(t, t0, t0 + 0.27));
            if (e < 0.01) continue;
            const d = esagono(x, y, r * (giro ? 1.07 : 1.03) * e);
            if (giro) buca(d);
            else riempi(vx, d, k > 0.7 ? NERO : k > 0.4 ? ARANCIO : k > 0.2 ? AZZURRO : BIANCO);
          }
      B.el.style.opacity = t > 0.52 ? 1 : 0;
    },
    /* la pagina si strappa in due */
    strappo(t, c) {
      const [k2] = copie(c, 1),
        e = dentroPiano(t),
        n = 13,
        lato = [];
      for (let k = 0; k <= n; k++)
        lato.push([W * (0.62 - 0.24 * (k / n)) + (k % 2 ? 1 : -1) * W * (0.03 + 0.03 * caso(k)), (H * k) / n]);
      const pol = lato.map((p) => p.map((v) => v.toFixed(1) + "px").join(" ")).join(",");
      c.A.el.style.clipPath = `polygon(0 0,${pol},0 100%)`;
      k2.style.clipPath = `polygon(100% 0,${pol},100% 100%)`;
      const m = [
        [-1, c.A.el],
        [1, k2],
      ];
      for (const [s, el] of m) {
        const x = s * W * (0.05 * tra(t, 0, 0.25) + 1.15 * e),
          y = H * 0.3 * e * e,
          g = s * 16 * e;
        el.style.transformOrigin = s < 0 ? "0 100%" : "100% 100%";
        el.style.transform = `translate(${x}px,${y}px) rotate(${g}deg)`;
        vx.save();
        vx.translate(s < 0 ? x : x + W, y + H);
        vx.rotate((g * Math.PI) / 180);
        vx.translate(s < 0 ? 0 : -W, -H);
        vx.beginPath();
        lato.forEach((p, k) => vx[k ? "lineTo" : "moveTo"](p[0] + s * 3, p[1]));
        vx.strokeStyle = BIANCO;
        vx.lineWidth = 9 * tra(t, 0, 0.08);
        vx.lineJoin = "round";
        if (t > 0) vx.stroke();
        vx.restore();
      }
      c.A.el.style.zIndex = 4;
    },
    /* il tritadocumenti */
    trita(t, c) {
      const n = 7,
        pz = copie(c, n),
        y0 = H * 0.46,
        e = tra(t, 0.1, 0.96),
        s = H * (0.18 * e + 1.02 * e * e),
        alto = Math.max(0, y0 - s),
        l = W / n;
      tr(c.A, `translateY(${s}px)`);
      c.A.el.style.zIndex = 4;
      c.A.el.style.clipPath = `inset(0 0 ${H - alto}px 0)`;
      pz.forEach((el, k) => {
        const a = Math.max(0, s - (y0 - 0)),
          z = caso(k + 5);
        el.style.clipPath = `inset(${alto}px ${W - (k + 1) * l + 1.5}px 0 ${k * l + 1.5}px)`;
        el.style.transformOrigin = `${(k + 0.5) * l}px ${alto}px`;
        el.style.transform = `translate(${(k - (n - 1) / 2) * 5 * tra(e, 0, 0.3)}px,${s + a * (0.3 + z * 1.1)}px) rotate(${Math.sin(e * 9 + k * 1.7) * 2.6 * tra(e, 0, 0.25) + (z - 0.5) * a * 0.06}deg)`;
      });
      const x = W * (tra(t, 0, 0.12) - 1) + W * 1.02 * tra(t, 0.9, 1),
        h = 30;
      vx.fillStyle = NERO;
      vx.fillRect(x, y0 - h, W, h * 1.5);
      strisce(vx, x, y0 - h + 6, W, h - 10, ARANCIO, NERO, 13, 0, 0.8);
    },
    /* B cade dall'alto, rimbalza e schiaccia A */
    rimbalzo(t, { A, B }) {
      const e = rimbalzo(tra(t, 0, 0.94));
      tr(B, `translateY(${-H * (1 - e)}px)`);
      B.el.style.zIndex = 6;
      tr(A, `scaleY(${Math.max(0.001, 1 - e)})`, "0 100%");
      vx.fillStyle = NERO;
      vx.fillRect(0, H * e - 1, W, 12 * (1 - e) + 2);
    },
  };
  const dentroPiano = (t) => tra(t, 0.16, 1) ** 2.2;
  const NOMI_PASSAGGI = Object.keys(PASSAGGI);

  /* ---------- pezzi comuni ---------- */
  const quadro = (titolo, testo, { eti = "", sotto = "", cls = "" } = {}) =>
    (titolo || eti
      ? `<div class="testa">${eti ? `<p class="eti apre">${esc(eti)}</p>` : ""}${titolo ? `<h2 class="apre">${br(titolo)}</h2>` : ""}</div>`
      : "") +
    `<div class="campo ${cls}"></div>` +
    `<div class="piede">${testo ? `<p class="apre">${br(testo)}</p>` : ""}${sotto}</div>`;
  const somma = (a) => a.reduce((s, v) => s + v, 0);
  /* divide un'altezza fra le righe: le parole corte diventano più alte */
  function impila(R, w, h, gap = 9, max) {
    const n = R.map((r) => naturale(r.t, w)),
      q = Math.max(1, h - gap * (R.length - 1)) / somma(n);
    R.forEach((r, k) => r.fissa(w, n[k] * q, { max }));
    return somma(R.map((r) => r.h)) + gap * (R.length - 1);
  }
  const parolaColore = (q) => (luce(q.fondo) > 128 ? NERO : BIANCO);
  function coriandoli(q, c, T, x, y, da = 0) {
    const t = T - da;
    if (t < 0 || t > 3.2) return;
    const col = [q.acc, BIANCO, NERO, q.testo].filter((v) => v != q.fondo);
    for (let k = 0; k < 46; k++) {
      const a = caso(k) * 6.28,
        v = (0.5 + caso(k + 50)) * H * 0.95,
        px = x + Math.cos(a) * v * (1 - Math.exp(-t * 2.2)) * 0.55,
        py = y + Math.sin(a) * v * (1 - Math.exp(-t * 2.2)) * 0.45 + H * 0.34 * t * t,
        l = 7 + caso(k + 9) * 11;
      c.save();
      c.translate(px, py);
      c.rotate(a + t * (4 + caso(k + 3) * 7));
      c.scale(1, Math.cos(t * 7 + k));
      c.fillStyle = col[k % col.length];
      c.fillRect(-l, -l * 0.28, l * 2, l * 0.56);
      c.restore();
    }
  }
  /* fasce che si aprono: tiene i pesi morbidi e dice dove comincia ognuna */
  function pesi(q, n, voluti, dt, forza = 9) {
    q.pp ||= voluti.slice();
    for (let k = 0; k < n; k++) q.pp[k] += (voluti[k] - q.pp[k]) * Math.min(1, dt * forza);
    const s = somma(q.pp);
    let y = 0;
    return q.pp.map((v) => {
      const h = (v / s) * q.area.h,
        r = { y: q.area.y + y, h };
      y += h;
      return r;
    });
  }
  const ANG = 21;
  const TANTI = ["calcio", "basket", "volley"];

  const TIPI = {
    /* ---------- copertina: il tunnel di scudi ---------- */
    copertina: {
      tela: true,
      senzaFreccia: true,
      minimo: 0.3,
      html: (p) =>
        quadro("", p.testo, {
          sotto: `<div class="tasti"><button class="pieno" data-azione="avanti">${esc(p.pulsante || "Inizia")}</button></div>`,
        }),
      crea(q, p) {
        q.R = [new Riga(p.riga1, q.el), new Riga(p.riga2, q.el)];
        q.logo = immagine(src(p.logo) || src(q.amb.G.logo));
      },
      layout(q, a) {
        const h = H * 0.105;
        q.top = a.y;
        q.R[0].fissa(a.w, Math.min(h, naturale(q.R[0].t, a.w) * 1.5));
        q.R[1].fissa(a.w, Math.min(h * 1.25, naturale(q.R[1].t, a.w) * 1.5));
        q.y1 = a.y + q.R[0].h + 14;
        q.y2 = a.y + a.h - q.R[1].h - 14;
      },
      disegna(q, T, dt, c, p, a) {
        const y1 = q.y1,
          y2 = q.y2,
          cy = (y1 + y2) / 2,
          L = Math.min((y2 - y1) * 0.56, W * 0.62),
          f = T * (0.42 + q.dito.f * 1.6),
          g = 1.24,
          col = [q.acc, q.fondo, AZZURRO, q.fondo, BIANCO, q.fondo],
          ap = esce(tra(T, 0.1, 1.3));
        q.f = (q.f || 0) + dt * (0.42 + q.dito.f * 2.4);
        c.save();
        c.beginPath();
        c.rect(0, y1, W, y2 - y1);
        c.clip();
        for (let k = 11; k >= 0; k--) {
          const z = k + (q.f % 1),
            s = L * 1.03 * g ** z,
            n = k - Math.floor(q.f);
          if (ap < k / 11) continue;
          riempi(c, scudo(W / 2, cy + s * 0.04, s), col[((n % 6) + 6) % 6]);
        }
        riempi(c, scudo(W / 2, cy + L * 0.04, L * 1.03), q.fondo);
        if (q.logo?.ok) {
          const e = molla(tra(T, 0.15, 1.6) * 1.5, 7, 4.5),
            w = L * e,
            r = q.logo.naturalHeight / q.logo.naturalWidth,
            st = r > 1.28 ? 0.075 : 0;
          c.drawImage(q.logo, W / 2 - w / 2, cy + L * 0.04 - (w * r) / 2 - w * st, w, w * r);
        }
        c.restore();
        const e = molla(tra(T, 0, 1.3) * 1.3, 8, 5),
          e2 = molla(tra(T, 0.15, 1.45) * 1.3, 8, 5);
        q.R[0].posa(a.x, a.y, q.R[0].h * e);
        q.R[1].posa(a.x, y2 + 14 + q.R[1].h * (1 - e2), q.R[1].h * e2);
      },
    },

    /* ---------- scritte: righe enormi che si allargano e si schiacciano ---------- */
    scritte: {
      tela: "sopra",
      html: (p) => quadro(p.titolo, p.testo, { eti: p.etichetta }),
      crea(q, p) {
        q.R = linee(p.grande || " ")
          .slice(0, 6)
          .map((r) => new Riga(r, q.el));
        if (["ordine", "crolla"].includes(p.effetto)) q.R.forEach((r) => r.lettere());
      },
      layout(q, a, p) {
        const palle = p.effetto == "pallone";
        q.r = palle ? Math.min(a.w * 0.17, a.h * 0.13) : 0;
        q.gap = Math.max(7, a.h * 0.016);
        q.salto = a.h * 0.17;
        const peso = p.effetto == "peso",
          spazio = palle ? a.h - q.r * 2 - q.salto : peso ? a.h * 0.8 : p.effetto == "crolla" ? a.h * 0.8 : a.h;
        q.tot = impila(q.R, a.w, spazio, q.gap, p.effetto == "crolla" ? 1.35 : 1.5);
        if (p.effetto == "crolla") {
          q.gap += a.h * 0.05;
          q.tot += a.h * 0.05 * (q.R.length - 1);
        } else if (!peso && q.R.length > 1) {
          const piu = Math.min(26 - q.gap, Math.max(0, spazio - q.tot) / (q.R.length - 1));
          if (piu > 0) {
            q.gap += piu;
            q.tot += piu * (q.R.length - 1);
          }
        }
        q.blocco = peso ? Math.max(34, a.h - q.tot - q.gap - H * 0.08) : 0;
        q.base =
          palle || peso
            ? a.y + a.h
            : p.effetto == "crolla"
              ? a.y + a.h * 0.88
              : a.y + a.h - Math.max(0, (a.h - q.tot) * 0.42);
        if (q.R[0].l) q.R.forEach((r) => (r.pos = r.l.map((i) => ({ x: i.offsetLeft + i.offsetWidth / 2, y: 0 }))));
      },
      disegna(q, T, dt, c, p, a) {
        const R = q.R,
          n = R.length,
          H0 = somma(R.map((r) => r.h)),
          ef = p.effetto || "respira",
          D = q.dito;
        let s = 1,
          w = R.map((r, k) => r.h * (1 + (ef == "respira" ? 0.17 : 0.04) * Math.sin(T * 1.8 + k * 1.3)));
        if (ef == "peso") {
          /* un blocco a strisce cade sulle righe, le schiaccia e loro lo rispingono su */
          const giu = 0.95,
            t = T - giu,
            u = t < 3.2 ? t : (t - 3.2) % 3.6,
            primo = t < 3.2,
            salta = primo ? 0 : H * 0.075 * Math.sin(Math.PI * tra(u, 0, 0.42)),
            v = primo ? u : u - 0.42;
          s = v > 0 && t > 0 ? 1 - (primo ? 0.5 : 0.24) * Math.exp(-3.4 * v) * Math.cos(9.5 * v) : 1;
          const cima = q.base - q.tot * s - q.gap,
            y = t < 0 ? mix(-q.blocco - H * 0.2, cima - q.blocco, tra(T, 0.45, giu) ** 2) : cima - q.blocco - salta;
          strisce(c, 0, y, W, q.blocco, q.acc == q.fondo ? BIANCO : q.acc, NERO, Math.max(18, W * 0.062), 0, 0.5);
          c.fillStyle = NERO;
          c.fillRect(0, y, W, 7);
          c.fillRect(0, y + q.blocco - 7, W, 7);
          if ((t > 0 && t - dt <= 0) || (!primo && u > 0.42 && u - dt <= 0.42)) fx("scoppio");
        }
        if (D.f > 0.01) {
          let y = q.base - q.tot;
          w = w.map((v, k) => {
            const m = y + R[k].h / 2;
            y += R[k].h + q.gap;
            return v * mix(1, 0.4 + 2.6 * Math.exp(-((((D.y - m) / a.h) * 3.6) ** 2)), D.f);
          });
        }
        if (ef == "pallone") {
          const per = 0.98,
            z = Math.max(0, T - 0.55) / per,
            nb = Math.floor(z),
            u = z % 1,
            giu = T > 0.55;
          s = giu ? 1 - 0.2 * Math.exp(-u * 5.5) * Math.cos(u * 17) : 1;
          const cima = q.base - q.tot * (giu ? s : molla(tra(T, 0, 1) * 1.2, 8, 5)),
            salto = Math.max(q.r * 0.6, cima - q.r * 2 - a.y),
            lato = (v) => {
              const m = ((v % 2) + 2) % 2;
              return m < 1 ? m : 2 - m;
            };
          const x = a.x + q.r + (a.w - 2 * q.r) * lato((nb + u) * 0.31 + 0.2),
            y = giu ? cima - q.r - salto * 4 * u * (1 - u) : mix(-q.r * 2, cima - q.r, tra(T, 0.15, 0.55) ** 2);
          const sch = giu ? 0.24 * Math.exp(-Math.min(u, 1 - u) * 26) : 0,
            tipo = p.palla == "tanti" ? TANTI[nb % 3] : p.palla || "calcio";
          c.save();
          c.translate(x, y + q.r * sch);
          c.scale(1 + sch * 0.6, 1 - sch);
          palla(c, 0, 0, q.r, T * 3.1, tipo);
          c.restore();
          if (giu && nb != q.nb) {
            q.nb = nb;
            fx("calcio");
          }
        }
        const tot = somma(w),
          hs = w.map(
            (v, k) =>
              (v / tot) *
              H0 *
              (ef == "pallone" || ef == "peso" ? (q.tot * s - q.gap * (n - 1)) / H0 : 1) *
              (calma ? 1 : molla(tra(T, 0.04 + k * 0.09, 1.2 + k * 0.09) * 1.25, 8, 5)),
          );
        let y = q.base - somma(hs) - q.gap * (n - 1);
        const st =
          ef == "crolla" && T > 1.5
            ? dolce(tra((T - 1.5) % 9, 0.1, 1.6)) * (1 - dolce(tra((T - 1.5) % 9, 7.6, 8.4)))
            : 0;
        R.forEach((r, k) => {
          const v = st * lim((Math.sin((ANG * Math.PI) / 180) * r.h) / a.w, 0, 0.3);
          r.st = v;
          r.posa(a.x + a.w * v, y, hs[k], r.w * (1 - v));
          y += hs[k] + q.gap;
        });
        if (R[0].l) {
          let m = 0;
          R.forEach((r, k) =>
            r.l.forEach((i, j) => {
              const z = m++,
                X = r.sx * (1 - (r.st || 0)),
                Y = r.sy * (hs[k] / r.h || 1);
              if (ef == "ordine") {
                const t0 = 1.25 + z * 0.075,
                  e = calma ? 1 : molla(tra(T, t0, t0 + 0.9) * 1.1, 7, 6),
                  da = tra(T, 0, 0.5 + caso(z) * 0.4);
                if (e > 0.999 && T > t0 + 1) {
                  i.style.transform = "";
                  return;
                }
                const px = (a.w * (0.08 + 0.84 * caso(z * 3 + 1))) / r.sx - r.pos[j].x,
                  fine = a.y + a.h * (0.12 + 0.78 * caso(z * 3 + 2)),
                  y0 = q.base - q.tot + somma(R.slice(0, k).map((v) => v.h + q.gap)) + r.h / 2,
                  py = (fine - y0 - (1 - rimbalzo(da)) * H) / r.sy;
                i.style.transform = `translate(${px * (1 - e)}px,${py * (1 - e)}px) scale(${1 / X},${1 / Y}) rotate(${(caso(z + 40) - 0.5) * 230 * (1 - e) + Math.sin(T * 3 + z) * 5 * (1 - e)}deg) scale(${X * mix(0.62, 1, lim(e))},${Y * mix(0.62, 1, lim(e))})`;
                if (T > t0 && T - dt <= t0) fx("tocco");
              } else if (ef == "crolla") {
                /* come un'insegna rotta: ogni lettera resta appesa a un chiodo solo e dondola */
                const u = T < 1.5 ? -1 : (T - 1.5) % 9,
                  t0 = 0.1 + caso(z + 4) * 1.5,
                  t = u - t0,
                  su = dolce(tra(u, 7.6, 8.4)),
                  g0 = Math.min(ANG, (Math.atan2(i.offsetWidth * X, r.h) * 180) / Math.PI),
                  g = t > 0 ? g0 * (1 - Math.exp(-1.5 * t) * Math.cos(6.4 * t)) * (1 - su) : 0;
                i.style.transformOrigin = `0 ${(BASE - CAP) * 100}%`;
                i.style.transform = g
                  ? `translateY(${(Math.min(1, Math.max(0, t) * 3) * (caso(z + 7) * 0.1) * r.h * (1 - su)) / Y}px) scale(${1 / X},${1 / Y}) rotate(${g}deg) scale(${X},${Y})`
                  : "";
                if (t > 0 && t - dt <= 0) fx("no");
              }
            }),
          );
        }
      },
      tocca(q, x, y) {
        if (["ordine", "crolla"].includes(q.p.effetto)) {
          q.T = q.p.effetto == "crolla" ? 1.45 : 0;
        }
        fx("tocco");
      },
    },

    /* ---------- mesi: si accendono solo quelli in cui è successo qualcosa ---------- */
    mesi: {
      minimo: (p) => 0.29 + 0.075 * (p.voci || []).length,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        const col = [ARANCIO, AZZURRO, BIANCO].filter((c) => c != q.fondo);
        let k = 0;
        q.B = MESI.map((m, j) => {
          const v = (p.voci || []).find((v) => +v.mese == j + 1),
            b = crea("mese" + (v ? " acceso" : ""), q.el);
          if (!v) {
            b.textContent = m;
            return { b };
          }
          b.style.background = col[k++ % col.length];
          return { b, v, r: new Riga(m, b), t: crea("cosa", b, v.testo), n: crea("mese", q.el, m) };
        });
      },
      layout(q, a) {
        const on = q.B.filter((x) => x.v),
          n = on.length,
          p = Math.min(25, Math.max(16, (a.h * (n ? 0.36 : 1)) / Math.max(1, 12 - n)));
        q.p = p;
        q.g = n ? (a.h - p * (12 - n)) / n : 0;
        q.B.forEach(({ b, v, r, t, n }) => {
          const e = n || b;
          e.style.height = e.style.lineHeight = p + "px";
          e.style.fontSize = Math.min(16, Math.max(12.5, p * 0.76)) + "px";
          if (!v) return;
          b.style.height = q.g + "px";
          const ht = v.testo ? t.offsetHeight : 0,
            h = q.g - ht - (ht ? 30 : 24);
          r.fissa(a.w, Math.max(16, Math.min(h, naturale(r.t, a.w) * 1.35)));
          const su = (q.g - r.h - (ht ? ht + 8 : 0)) / 2;
          r.posa(a.x, su);
          t.style.top = su + r.h + 8 + "px";
        });
      },
      disegna(q, T, dt, c, p, a) {
        /* un segno scorre da gennaio a dicembre: dove passa, il mese si apre */
        const m = tra(T, 0.5, 3.4) * 12.2;
        let y = a.y;
        if (!q.dito.giu) q.su = -1;
        else q.su = q.B.findIndex((x) => x.y <= q.dito.y && q.dito.y < x.y + x.h);
        const aperti = q.B.map(({ v }, k) => (v ? (calma ? 1 : molla(tra(m, k, k + 5) * 1.6, 8, 5)) : 0)),
          manca = somma(q.B.map(({ v }, k) => (v ? (1 - Math.min(1, aperti[k])) * (q.g - q.p) : 0)));
        y += manca * 0.5;
        q.B.forEach((x, k) => {
          const h = x.v ? mix(q.p, q.g, aperti[k]) : q.p,
            z = q.su == k && x.v ? 1.04 : 1;
          x.y = y;
          x.h = h;
          x.b.style.transform = `translateY(${y}px) scale(${z},${x.v ? h / q.g : 1})`;
          if (x.v) {
            x.b.style.visibility = m > k ? "" : "hidden";
            x.n.style.visibility = m > k ? "hidden" : "";
            x.n.style.opacity = 0.62;
            x.n.style.transform = `translateY(${y}px)`;
          } else x.b.style.opacity = m > k && m < k + 1 ? 1 : 0.62;
          if (x.v && m > k && q.mm <= k) fx("gol");
          y += h;
        });
        q.mm = m;
      },
      azzera(q) {
        q.mm = 0;
      },
    },

    /* ---------- numero gigante a strisce ---------- */
    numero: {
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        const g = linee(p.grande);
        q.g = Math.max(1, g.length);
        q.R = [
          ...(g.length ? g : [" "]).map((r) => new Riga(r, q.el, "strisciata")),
          ...linee(p.sotto).map((r) => new Riga(r, q.el)),
        ];
      },
      layout(q, a) {
        const g = q.R.slice(0, q.g),
          s = q.R.slice(q.g),
          hs = s.map((r) => Math.min(a.h * 0.24, naturale(r.t, a.w) * 1.35));
        q.gap = Math.max(8, a.h * 0.02);
        s.forEach((r, k) => r.fissa(a.w, hs[k]));
        const alto = a.h - somma(s.map((r) => r.h + q.gap)) - q.gap * (q.g - 1);
        g.forEach((r) => r.fissa(a.w, alto / q.g, { allarga: 2.2, max: 1.6 }));
        q.tot = somma(q.R.map((r) => r.h)) + q.gap * (q.R.length - 1);
        q.fondoY = a.y + a.h - Math.max(0, a.h - q.tot) * 0.4;
      },
      disegna(q, T, dt, c, p, a) {
        let y = q.fondoY,
          m = q.dito.f;
        for (let k = q.R.length - 1; k >= 0; k--) {
          const r = q.R[k],
            e = calma ? 1 : molla(tra(T, 0.12 * k, 1.2 + 0.12 * k) * 1.25, 8, 5),
            h =
              r.h *
              e *
              (k >= q.g
                ? 1 + 0.05 * Math.sin(T * 1.8 + k)
                : 1 - (q.R.length > 1 ? 0.02 * Math.sin(T * 1.8 + 1) : 0) - m * 0.35);
          y -= h;
          r.posa(a.x, y, h);
          y -= q.gap;
        }
        for (let k = 0; k < q.g; k++) q.R[k].s.style.backgroundPositionX = (((k % 2 ? -T : T) * 26) % 79.2) + "px";
      },
    },

    /* ---------- fasce: luoghi o foto, una alla volta si apre ---------- */
    fasce: {
      tela: "sopra",
      minimo: 0.5,
      salta: (p, amb) => p.soloFoto && !amb.anteprima && !(p.voci || []).some((v) => src(v.foto)),
      html: (p) => quadro(p.titolo, p.testo, { cls: "pieno" }),
      crea(q, p) {
        if (!(p.voci || []).length)
          crea("manca", q.campo, "Aggiungi le foto. Senza, questa pagina non compare sul sito.");
        const v = (p.voci || []).filter((v) => q.amb.anteprima || !p.soloFoto || src(v.foto)),
          col = [ARANCIO, AZZURRO, BIANCO, NERO].filter((c) => c != q.fondo);
        q.sc = 0;
        q.da = 0;
        q.tocco = false;
        q.B = v.map((v, k) => {
          const b = crea("fascia", q.el),
            fondo = col[k % col.length];
          b.style.background = fondo;
          if (src(v.foto)) {
            const m = document.createElement("img");
            m.src = src(v.foto);
            m.alt = v.nome || "";
            m.style.objectPosition = `50% ${v.foto.y ?? 50}%`;
            m.onerror = () => m.remove();
            b.append(m);
            b.classList.add("con-foto");
          }
          const t = linee(v.nome).map((r) => new Riga(r, b));
          t.forEach((r) => (r.e.style.color = src(v.foto) ? BIANCO : fondo == NERO ? BIANCO : NERO));
          return { b, t, v, fondo };
        });
      },
      azzera(q) {
        q.pp = null;
        q.sc = 0;
        q.da = 0;
        q.tocco = false;
      },
      layout(q, a) {
        q.B.forEach(({ b, t }) => {
          b.style.height = a.h + "px";
          t.forEach((r) => r.fissa(W - a.x * 2, Math.min(a.h * 0.15, naturale(r.t, W - a.x * 2) * 1.25)));
        });
      },
      disegna(q, T, dt, c, p, a) {
        const n = q.B.length;
        if (!n) return;
        if (!q.tocco && T - q.da > 2.9) {
          q.sc = (q.sc + 1) % n;
          q.da = T;
        }
        const f = pesi(
            q,
            n,
            q.B.map((_, k) => (n == 1 ? 1 : k == q.sc ? 1 : 0.62 / (n + 0.4))),
            dt,
            8,
          ),
          e = calma ? 1 : esce(tra(T, 0, 0.75));
        f.forEach(({ y, h }, k) => {
          const { b, t, v, fondo } = q.B[k],
            dx = (k % 2 ? 1 : -1) * W * (1 - e),
            ap = tra(h / a.h, 0.3, 0.6);
          b.style.transform = `translate(${dx}px,${y}px)`;
          b.style.height = h + 1 + "px";
          const ht = somma(t.map((r) => r.h)) + (t.length - 1) * 6,
            q1 = Math.min(1, (h - 22) / ht) * mix(0.72, 1, ap);
          let yy = h - 12 - ht * q1;
          t.forEach((r) => {
            r.posa(a.x, yy, r.h * q1, r.w * mix(Math.min(1, q1 * 1.3), 1, ap));
            yy += (r.h + 6) * q1;
          });
          if (!src(v.foto) && DISEGNI[v.disegno] && h > 60) {
            c.save();
            c.beginPath();
            c.rect(dx, y, W, h - ht * q1 - 22);
            c.clip();
            c.translate(dx, y);
            DISEGNI[v.disegno](c, W, Math.max(1, h - ht * q1 - 22), a.h * 0.42, T, fondo);
            c.restore();
          }
        });
      },
      tocca(q, x, y) {
        if (!q.B.length || y < q.area.y || y > q.area.y + q.area.h) return;
        let k = 0,
          s = somma(q.pp),
          z = q.area.y;
        while (k < q.pp.length - 1 && y > (z += (q.pp[k] / s) * q.area.h)) k++;
        q.sc = k;
        q.tocco = true;
        fx("tocco");
      },
    },

    /* ---------- statistiche: ogni finestra accesa vale uno ---------- */
    numeri: {
      tela: true,
      minimo: 0.46,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.V = (p.voci || []).filter((v) => String(v.numero ?? "").trim());
        q.V.forEach((v) => {
          v = v;
        });
        q.R = q.V.map((v) => new Riga(v.numero, q.el));
        q.L = q.V.map((v) => crea("sotto", q.el, v.etichetta));
        q.t0 = q.V.map(() => 0);
      },
      azzera(q) {
        q.t0 = q.V.map((_, k) => 0.35 + k * 0.3);
      },
      layout(q, a) {
        const n = q.V.length,
          l = W / Math.max(1, n),
          g = Math.min(8, l * 0.06);
        q.l = l;
        q.g = g;
        q.L.forEach((e, k) => {
          e.style.width = l - 6 + "px";
          e.style.fontSize =
            Math.min(
              18,
              Math.max(12.5, ((l - 8) / Math.max(5, ...q.V[k].etichetta.split(/\s/).map((s) => s.length))) * 1.78),
            ) + "px";
        });
        q.hl = Math.max(20, ...q.L.map((e) => e.offsetHeight)) + 14;
        const hn = Math.min(a.h * 0.17, 78);
        q.R.forEach((r) => r.fissa(l - g * 2 - 4, hn, { max: 1.7 }));
        const Hm = a.h - q.hl - hn - 26,
          N = q.V.map((v) => {
            const x = parseInt(String(v.numero).replace(/\D/g, ""));
            return isNaN(x) ? 0 : Math.min(3000, x);
          }),
          mx = Math.max(12, ...N),
          bw = l - g * 2,
          col = Math.max(3, Math.ceil(Math.sqrt((mx * bw) / Hm)));
        q.N = N;
        q.col = col;
        q.cel = bw / (col + 0.6);
        q.bw = bw;
        q.h = N.map((x) => Math.max(q.cel * 3.2, Math.ceil((x || mx * 0.6) / col) * q.cel + q.cel * 1.5));
      },
      disegna(q, T, dt, c, p, a) {
        const base = a.y + a.h - q.hl,
          sole = W * 0.3,
          yS = mix(base + sole, a.y + a.h * 0.3, esce(tra(T, 0, 2.4)));
        c.fillStyle = q.acc;
        c.beginPath();
        c.arc(W * 0.3, yS, sole, 0, 7);
        c.fill();
        c.fillStyle = q.testo;
        c.fillRect(0, base - 0.5, W, H - base + 1 - (H - a.y - a.h));
        c.fillRect(0, a.y + a.h - 1, W, 1);
        q.V.forEach((v, k) => {
          const x = k * q.l + q.g,
            t = T - q.t0[k],
            e = molla(tra(t, 0, 1.6) * 1.5, 8, 5),
            h = q.h[k] * e,
            y = base - h,
            acc = Math.round(q.N[k] * esce(tra(t, 0.25, 1.7)));
          c.fillStyle = q.testo;
          c.fillRect(x, y, q.bw, h + 1);
          const g = q.cel,
            m = q.N[k] || q.col * Math.floor(q.h[k] / g - 1.5);
          for (let i = 0; i < m; i++) {
            const cx = x + g * (0.3 + (i % q.col)) + g * 0.18,
              cy = base - g * (Math.floor(i / q.col) + 1.15);
            if (cy < y + 2) continue;
            const on = q.N[k] ? i < acc : caso(i + Math.floor(T * 1.6)) > 0.7;
            c.fillStyle = on ? (caso(i * 3 + k) > 0.82 ? BIANCO : q.acc) : "rgba(255,255,255,.14)";
            c.fillRect(cx, cy, g * 0.62, g * 0.62);
          }
          const r = q.R[k],
            n = parseInt(String(v.numero).replace(/\D/g, ""));
          r.posa(x + 2, y - 10 - r.h * Math.min(1, e), r.h * Math.min(1.1, e));
          q.L[k].style.transform = `translate(${k * q.l + 3}px,${base + 7}px)`;
        });
      },
      tocca(q, x) {
        const k = Math.floor(x / q.l);
        if (q.V[k]) {
          q.t0[k] = q.T;
          fx("scoppio");
        }
      },
    },

    /* ---------- rumore: il volume sale finché arriva la polizia ---------- */
    rumore: {
      tela: true,
      minimo: 0.44,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.R = [new Riga(p.numero || " ", q.el)];
        q.f = q.$(".piede p");
      },
      azzera(q, p) {
        q.v = 0;
        q.al = 0;
        q.fatto = false;
        if (q.f) q.f.innerHTML = br(p.testo);
      },
      layout(q, a) {
        q.R[0].fissa(a.w, Math.min(a.h * 0.3, naturale(q.R[0].t, a.w) * 1.7));
        q.y0 = a.y + q.R[0].h + 16;
      },
      barra: (q) => (q.al > 0 ? BIANCO : q.testo),
      disegna(q, T, dt, c, p, a) {
        const n = 13,
          h = a.y + a.h - q.y0;
        const spinta = q.dito.giu || (T > 2.4 && !q.fatto) ? 1 : 0,
          voluto =
            q.al > 0 ? 0 : spinta ? 1.06 : (q.fatto ? 0.2 : 0.36) + 0.12 * Math.sin(T * 5) + 0.07 * Math.sin(T * 11.3);
        q.v += (voluto - q.v) * Math.min(1, dt * (q.al > 0 ? 7 : spinta ? 0.95 : 3));
        if (T < 0.05) q.v = 0;
        if (q.v > 0.97 && q.al <= 0) {
          q.al = 2.9;
          q.fatto = true;
          fx("sirena");
          if (q.f && p.testoMax) q.f.innerHTML = br(p.testoMax);
        }
        if (q.al > 0) {
          q.al -= dt;
          const g = T * 4.2,
            z = Math.min(1, q.al * 2, (2.9 - q.al) * 5);
          c.globalAlpha = z;
          c.fillStyle = "#0a1cff";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#4d8dff";
          for (const s of [0, Math.PI]) {
            c.beginPath();
            c.moveTo(W / 2, H * 0.55);
            c.arc(W / 2, H * 0.55, H, g + s - 0.42, g + s + 0.42);
            c.fill();
          }
          c.globalAlpha = 1;
        }
        const s = h / n;
        for (let k = 0; k < n; k++) {
          const on = tra(q.v * n, n - k - 1, n - k),
            y = q.y0 + k * s,
            l = W * (0.24 + 0.76 * on) * (1 - (on > 0 && on < 1 ? 0 : 0.05 * (1 + Math.sin(T * 13 + k * 2))) * on);
          const tr0 = calma ? 1 : esce(tra(T, k * 0.03, 0.6 + k * 0.03));
          c.fillStyle =
            on > 0.02
              ? k < 3
                ? BIANCO
                : k < 7
                  ? q.acc
                  : AZZURRO
              : q.al > 0
                ? "rgba(255,255,255,.25)"
                : "rgba(255,255,255,.17)";
          c.fillRect((W - l * tr0) / 2, y + 2, l * tr0, s - 4);
        }
        const e = calma ? 1 : molla(tra(T, 0, 1.2) * 1.2, 8, 5),
          pul = 1 + 0.07 * q.v * Math.sin(T * 13);
        q.R[0].posa(a.x, a.y + q.R[0].h * (1 - e * Math.min(1, pul)), q.R[0].h * e * pul);
      },
      tocca() {
        fx("scoppio");
      },
    },

    /* ---------- scudetto: chi ha vinto ---------- */
    scudetto: {
      tela: true,
      minimo: 0.44,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.R = linee(p.grande || " ")
          .slice(0, 3)
          .map((r) => new Riga(r, q.el));
        q.foto = immagine(src(p.foto));
        q.R.forEach((r) => (r.e.style.color = BIANCO));
      },
      azzera(q) {
        q.c0 = 0.62;
        q.gi = 0;
      },
      layout(q, a) {
        q.S = Math.min(W * 0.9, (a.h - 8) / 1.36);
        q.cy = a.y + (a.h - q.S * 1.36) / 2 + q.S * 0.74;
        const max = q.S * (q.R.length > 1 ? 0.25 : 0.36),
          l = a.w - 4;
        q.R.forEach((r) => r.fissa(l, Math.min(max, naturale(r.t, l) * 2), { allarga: 1.6 }));
        q.hr = somma(q.R.map((r) => r.h)) + 10 * (q.R.length - 1) + 32;
      },
      disegna(q, T, dt, c, p, a) {
        c.save();
        c.beginPath();
        c.rect(0, a.y, W, H);
        c.clip();
        CAMPI[p.sfondo]?.(c, q, tra(T, 0, 0.9));
        c.restore();
        const colpo = 0.62,
          e = molla(tra(T, colpo, colpo + 1.6) * 1.6, 9, 4.6),
          x = W / 2,
          S = q.S * e,
          tipo = { calcio: "calcio", basket: "basket", volley: "volley" }[p.sfondo] || "calcio";
        if (T > colpo && T - dt <= colpo) {
          fx("gol");
          fx("scoppio");
        }
        if (T > colpo) {
          const o = tra(T, colpo, colpo + 0.8);
          if (o < 1) contorno(c, scudo(x, q.cy, q.S * (1 + o * 1.6)), q.testo, 16 * (1 - o));
          riempi(c, scudo(x, q.cy, S), BIANCO);
          riempi(c, scudo(x, q.cy, S * 0.965), NERO);
          c.save();
          c.clip(new Path2D(scudo(x, q.cy, S * 0.9)));
          const m = q.foto?.ok && q.foto;
          if (m) {
            copri(c, m, x - S / 2, q.cy - S * 0.56, S, S * 1.1, p.foto?.y ?? 50);
            grigio(c, x - S / 2, q.cy - S * 0.56, S, S * 1.1);
          } else {
            const l = S / 7;
            for (let k = -4; k < 4; k++) {
              c.fillStyle = k & 1 ? NERO : q.fondo == ARANCIO ? AZZURRO : ARANCIO;
              c.fillRect(x + (k + 0.5) * l - l / 2, q.cy - S, l + 0.6, S * 2);
            }
          }
          c.restore();
          riempi(
            c,
            stella(x, q.cy - S * 0.655 - H * 0.5 * (1 - rimbalzo(tra(T, colpo + 0.35, colpo + 1.2))), q.S * 0.085, 0),
            q.fondo == BIANCO ? NERO : BIANCO,
          );
        }
        const yb = q.cy + q.S * (q.foto?.ok ? 0.2 : -0.02) - q.hr / 2,
          eb = calma ? 1 : molla(tra(T, colpo + 0.12, colpo + 1.5) * 1.4, 8, 5);
        if (T > colpo) {
          c.save();
          c.translate(W / 2, yb + q.hr / 2);
          c.scale(1, Math.max(0, eb));
          c.fillStyle = NERO;
          c.fillRect(-W / 2, -q.hr / 2, W, q.hr);
          strisce(c, -W / 2, -q.hr / 2 - 9, W, 9, q.acc == NERO ? ARANCIO : q.acc, NERO, 13, T * 30, 0.9);
          strisce(c, -W / 2, q.hr / 2, W, 9, q.acc == NERO ? ARANCIO : q.acc, NERO, 13, -T * 30, 0.9);
          c.restore();
        }
        let y = 16;
        q.R.forEach((r) => {
          const m = q.hr / 2;
          r.posa(
            (W - r.w) / 2,
            yb + m + (y - m) * eb,
            T > colpo ? r.h * Math.max(0, eb) * (1 + 0.03 * Math.sin(T * 2.2)) : 0,
          );
          y += r.h + 10;
        });
        if (T < colpo + 0.05) {
          const t = tra(T, 0, colpo);
          palla(
            c,
            mix(W * 1.2, x, t),
            q.cy - Math.sin(t * Math.PI) * H * 0.3 - H * 0.12 * (1 - t),
            mix(q.S * 0.16, q.S * 0.42, t),
            T * 9,
            tipo,
          );
        }
        coriandoli(q, c, T, x, q.cy, q.c0);
      },
      tocca(q) {
        if (q.T > 1.5) {
          q.c0 = q.T;
          fx("scoppio");
        }
      },
    },

    /* ---------- figurine dei premiati ---------- */
    figurine: {
      minimo: 0.5,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.C = (p.voci || []).map((v, k) => {
          const e = crea("figurina", q.el),
            t = document.createElement("canvas");
          e.append(t);
          crea("nome", e, v.nome);
          const box = crea("cognome", e),
            r = new Riga(v.cognome || " ", box);
          crea("ruolo", e, v.premio);
          const m = immagine(src(v.foto), () => q.pronte && q.def.layout(q, q.area));
          return { e, t, r, box, v, m, st: { x: 0, y: H, g: 0, s: 1 } };
        });
      },
      azzera(q) {
        q.f = 0;
        q.da = 0;
        q.C.forEach((c, k) => (c.st = { x: (k - 1) * W * 0.5, y: H * 0.9, g: (k - 1) * 25, s: 1 }));
      },
      layout(q, a) {
        q.pronte = true;
        const w = Math.min(a.w * 0.84, (a.h - 14) / 1.4),
          h = Math.min(a.h - 14, w * 1.5);
        q.w = w;
        q.h = h;
        q.C.forEach(({ e, t, r, box, v, m }, k) => {
          e.style.width = w + "px";
          e.style.height = h + "px";
          e.style.fontSize = w * 0.062 + "px";
          r.fissa(w - 36, h * 0.22, { max: 1.55 });
          box.style.height = r.h + "px";
          r.posa(0, 0);
          const x = t.offsetWidth,
            y = t.offsetHeight,
            c = t.getContext("2d");
          t.width = x * dpr;
          t.height = y * dpr;
          c.scale(dpr, dpr);
          const f = [ARANCIO, AZZURRO, ARANCIO, AZZURRO][k % 4];
          if (m?.ok) {
            copri(c, m, 0, 0, x, y, v.foto?.y ?? 50);
            grigio(c, 0, 0, x, y);
          } else (SIMBOLI[v.simbolo] || SIMBOLI.stella)(c, x, y, f);
        });
      },
      disegna(q, T, dt, c, p, a) {
        const n = q.C.length;
        if (!n) return;
        if (n > 1 && T - q.da > (q.da ? 3.6 : 4) && !q.dito.giu) q.def.gira(q);
        const u = T - q.da,
          X = a.x + (a.w - q.w) / 2,
          Y = a.y + (a.h - q.h) / 2;
        q.C.forEach((C, k) => {
          const d = (((k - q.f) % n) + n) % n,
            ultimo = d == n - 1 && q.da > 0 && n > 1,
            via = ultimo && u < 0.26;
          const m =
            d == 0
              ? [0, 0, -1.5 + Math.sin(T * 1.4) * 1.2, 1]
              : via
                ? [-W * 0.95, -H * 0.03, -24, 1]
                : [(d % 2 ? 1 : -1) * q.w * 0.085, -q.h * 0.012 * d, (d % 2 ? 1 : -1) * (5 + d * 1.5), 0.95];
          if (d == 0 && q.dito.giu) {
            m[0] += (q.dito.x - q.dito.x0) * 0.5;
            m[1] += (q.dito.y - q.dito.y0) * 0.6;
            m[2] += (q.dito.x - q.dito.x0) * 0.05;
          }
          const f = calma ? 1 : Math.min(1, dt * (via ? 11 : 9)),
            s = C.st,
            vo = T > 0.05 + k * 0.12 ? 1 : 0;
          if (vo) {
            s.x += (m[0] - s.x) * f;
            s.y += (m[1] - s.y) * f;
            s.g += (m[2] - s.g) * f;
            s.s += (m[3] - s.s) * f;
          }
          C.e.style.transform = `translate(${X + s.x}px,${Y + s.y}px) rotate(${s.g}deg) scale(${s.s})`;
          C.e.style.zIndex = via ? 20 : 10 - d;
        });
      },
      gira(q) {
        q.f = (q.f + 1) % q.C.length;
        q.da = q.T;
        fx("tocco");
      },
      tocca(q) {
        if (q.C.length > 1) q.def.gira(q);
      },
      su(q, x, y, no) {
        if (!no && Math.abs(y - q.dito.y0) > 60 && q.C.length > 1) q.def.gira(q);
      },
    },

    /* ---------- la partita con più gol: cadono tanti palloni quanti sono i gol ---------- */
    partita: {
      tela: "sopra",
      minimo: 0.42,
      html: (p) =>
        quadro(p.titolo, p.testo, { sotto: "" }).replace(
          '<div class="piede">',
          `<div class="tabella apre"><div><small>${esc(p.sopra1)}</small><b>${esc(p.squadra1)}</b></div><div class="punti"><small>${esc(p.sopraP)}</small><b>${esc(p.punteggio)}</b></div><div><small>${esc(p.sopra2)}</small><b>${esc(p.squadra2)}</b></div></div><div class="piede">`,
        ),
      crea(q, p) {
        q.R = [new Riga(p.grande || " ", q.el)];
        q.n = lim(parseInt(String(p.grande).replace(/\D/g, "")) || 11, 1, 60);
      },
      azzera(q) {
        const a = q.area;
        q.r = Math.sqrt((0.36 * a.w * a.h) / (Math.PI * q.n));
        q.r = Math.min(q.r, a.w * 0.12);
        q.B = Array.from({ length: q.n }, (_, k) => ({
          x: a.x + q.r + caso(k) * (a.w - 2 * q.r),
          y: -q.r - k * q.r * 1.7,
          vx: (caso(k + 9) - 0.5) * 160,
          vy: 0,
          a: caso(k) * 6,
          g: 0,
        }));
      },
      layout(q, a) {
        q.R[0].fissa(a.w, a.h - 6, { max: 1.7 });
        const t = q.$(".tabella");
        for (let z = 1; z > 0.4; z -= 0.06) {
          t.style.setProperty("--z", z);
          if ([...t.children].every((e) => e.scrollWidth <= e.clientWidth + 1) && t.scrollWidth <= t.clientWidth + 1)
            break;
        }
        if (q.B) q.def.azzera(q);
      },
      disegna(q, T, dt, c, p, a) {
        const r = q.r,
          x0 = r * 0.92,
          x1 = W - r * 0.92,
          y1 = a.y + a.h - r,
          B = q.B,
          D = q.dito;
        for (let s = 0; s < 3; s++) {
          const h = Math.min(dt, 0.033) / 3;
          for (const b of B) {
            b.vy += 1900 * h;
            if (D.giu) {
              const dx = b.x - D.x,
                dy = b.y - D.y,
                d = Math.hypot(dx, dy) || 1;
              if (d < 95) {
                b.vx += (dx / d) * 5200 * h;
                b.vy += (dy / d) * 5200 * h;
              }
            }
            b.x += b.vx * h;
            b.y += b.vy * h;
            if (b.x < x0) {
              b.x = x0;
              b.vx = Math.abs(b.vx) * 0.55;
            }
            if (b.x > x1) {
              b.x = x1;
              b.vx = -Math.abs(b.vx) * 0.55;
            }
            if (b.y > y1) {
              b.y = y1;
              b.vy = -Math.abs(b.vy) * 0.52;
              b.vx *= 0.97;
              if (Math.abs(b.vy) < 30) b.vy = 0;
            }
          }
          for (let i = 0; i < B.length; i++)
            for (let j = i + 1; j < B.length; j++) {
              const p = B[i],
                q = B[j],
                dx = q.x - p.x,
                dy = q.y - p.y,
                d = Math.hypot(dx, dy) || 0.01,
                k = 2 * r - d;
              if (k <= 0) continue;
              const nx = dx / d,
                ny = dy / d;
              p.x -= (nx * k) / 2;
              p.y -= (ny * k) / 2;
              q.x += (nx * k) / 2;
              q.y += (ny * k) / 2;
              const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
              if (v < 0) {
                const m = v * 0.72;
                p.vx += m * nx;
                p.vy += m * ny;
                q.vx -= m * nx;
                q.vy -= m * ny;
              }
            }
        }
        for (const b of B) {
          b.a += (b.vx / r) * dt;
          palla(c, b.x, b.y, r, b.a, p.palla || "calcio");
        }
        const R = q.R[0],
          e = calma ? 1 : molla(tra(T, 0, 1.2) * 1.2, 8, 5);
        R.posa(a.x, a.y + (a.h - 6 - R.h) / 2 + R.h * (1 - e), R.h * e);
      },
      tocca(q, x, y) {
        for (const b of q.B) {
          b.vy -= 700 + Math.random() * 700;
          b.vx += (b.x - x) * 4;
        }
        fx("calcio");
      },
    },

    /* ---------- confronto: una fascia schiaccia l'altra, in proporzione ---------- */
    confronto: {
      minimo: 0.44,
      html: (p) => quadro(p.titolo, p.testo, { eti: p.etichetta, cls: "pieno" }),
      crea(q, p) {
        const f = (c, t, col) => {
          const b = crea("fascia", q.el);
          b.style.background = c;
          b.style.color = col;
          const r = new Riga(t || " ", b);
          return { b, r };
        };
        q.A = f(q.acc, p.sopra, luce(q.acc) > 128 ? NERO : BIANCO);
        q.Z = f(q.testo, p.sotto, q.fondo);
        q.A.n = crea("chi", q.A.b, p.nomeSopra);
        q.Z.n = crea("chi", q.Z.b, p.nomeSotto);
        const n = (v, d) => (+String(v ?? "").replace(",", ".") > 0 ? +String(v).replace(",", ".") : d);
        q.v = lim(n(p.pesoSopra, 1) / (n(p.pesoSopra, 1) + n(p.pesoSotto, 1)), 0.5, 0.925);
      },
      azzera(q) {
        q.s = 0.5;
        q.vs = 0;
      },
      layout(q, a) {
        q.A.r.fissa(W - a.x * 2, a.h * q.v - (q.p.nomeSopra ? 58 : 32), { max: 1.6 });
        q.A.s ||= crea("spinta", q.A.b);
        q.lz = q.p.nomeSotto ? a.w * 0.52 : a.w;
        q.Z.r.fissa(q.lz, Math.min(a.h * 0.42, naturale(q.Z.r.t, q.lz) * 2.4));
      },
      disegna(q, T, dt, c, p, a) {
        const u = (T - 3.4) % 3.2,
          prova = T > 3.4 && u < 0.9 ? 0.16 * Math.sin((Math.PI * u) / 1.8) : 0,
          meta = T < 1.25 ? 0.5 : q.v - prova,
          D = q.dito;
        if (D.giu && T > 1.3) q.s += (lim((D.y - a.y) / a.h, 0.3, 0.96) - q.s) * Math.min(1, dt * 12);
        else
          for (let k = 0; k < 4; k++) {
            q.vs += ((meta - q.s) * 260 - q.vs * 15) * (dt / 4);
            q.s += (q.vs * dt) / 4;
          }
        q.s = lim(q.s, 0.1, 0.965);
        if (T > 1.25 && T - dt <= 1.25) fx("scoppio");
        const h = a.h * q.s,
          e = calma ? 1 : esce(tra(T, 0, 0.7));
        q.A.b.style.transform = `translate(${-W * (1 - e)}px,${a.y}px)`;
        q.A.b.style.height = h + "px";
        q.Z.b.style.transform = `translate(${W * (1 - e)}px,${a.y + h}px)`;
        q.Z.b.style.height = a.h - h + "px";
        const t = p.nomeSopra ? 42 : 16,
          hA = Math.max(8, h - t - 16);
        const hn = Math.min(hA, q.A.r.h * 1.06),
          libero = h - t - 16 - hn;
        q.A.r.posa(a.x, h - 16 - hn, hn);
        q.A.s.style.height = Math.max(0, libero > 60 ? libero - 6 : 0) + "px";
        q.A.s.style.top = (p.nomeSopra ? t : 0) + "px";
        q.A.s.style.backgroundPositionY = ((T * 30) % 1000) + "px";
        const hz = Math.max(5, a.h - h - Math.min(28, (a.h - h) * 0.36));
        q.Z.r.posa(
          a.x,
          (a.h - h - Math.min(hz, q.Z.r.h)) / 2,
          Math.min(hz, q.Z.r.h),
          Math.min(q.Z.r.w, (Math.min(hz, q.Z.r.h) * mix(...larghezze(q.Z.r.t), 0.7) * 1.35) / (CAP * 100)),
        );
        q.Z.n.style.top = (a.h - h) / 2 + "px";
        q.Z.n.style.fontSize = lim((a.h - h) * 0.55, 15, 22) + "px";
      },
    },

    /* ---------- alveare: quante volte il paese ---------- */
    alveare: {
      tela: true,
      minimo: 0.5,
      html: (p) =>
        quadro("", p.testo, { sotto: p.nota ? `<small class="apre">${esc(p.nota)}</small>` : "" }).replace(
          '<div class="campo',
          `<h2 class="apre sotto-numero">${br(p.titolo)}</h2><div class="campo`,
        ),
      crea(q, p) {
        q.n = lim(Math.round(+p.volte || 1), 1, 200);
        q.R = [
          new Riga(p.numero || " ", q.el),
          new Riga(q.n + " volte", q.el),
          ...linee(p.sotto)
            .slice(0, 2)
            .map((r) => new Riga(r, q.el)),
        ];
      },
      layout(q, a) {
        const h2 = q.$("h2");
        q.R[0].fissa(a.w, Math.min(H * 0.13, naturale(q.R[0].t, a.w) * 1.5));
        h2.style.paddingTop = q.R[0].h + 10 + "px";
        q.y0 = h2.offsetTop;
        a.y = q.campo.offsetTop;
        a.h = q.campo.clientHeight;
        const s = q.R.slice(1);
        s.forEach((r) => r.fissa(a.w, Math.min(a.h * 0.17, naturale(r.t, a.w) * 1.3)));
        q.hs = somma(s.map((r) => r.h + 9));
        const v = [],
          ra = W / Math.max(60, a.h - q.hs - 14);
        for (let r = -16; r <= 16; r++)
          for (let s = -20; s <= 20; s++) {
            const x = Math.sqrt(3) * (s + r / 2),
              y = 1.5 * r;
            v.push([
              x,
              y,
              Math.max(Math.hypot(x / ra, y), Math.abs(y) * 1.06, (Math.abs(x) / ra) * 1.06) + caso(r * 31 + s) * 0.01,
            ]);
          }
        q.H = v.sort((a, b) => a[2] - b[2]).slice(0, q.n);
        const mx = Math.max(...q.H.map((v) => Math.abs(v[0]))) + 0.9,
          my = Math.max(...q.H.map((v) => Math.abs(v[1]))) + 1,
          z = a.h - q.hs - 14;
        q.rf = Math.min(W / 2 / mx, z / 2 / my);
        q.cy = a.y + 4 + z / 2;
        q.z = z;
        q.r0 = Math.max(W, z) * 0.78;
        const t = (q.til ||= [0, 1].map(() => document.createElement("canvas")));
        t.forEach((e, k) => {
          const r = 150;
          e.width = e.height = r * 2;
          const c = e.getContext("2d");
          riempi(c, esagono(r, r, r * 0.95), k ? q.acc : NERO);
          c.save();
          c.clip(new Path2D(esagono(r, r, r * 0.88)));
          c.fillStyle = k ? AZZURRO : q.acc;
          c.fillRect(0, 0, r * 2, r * 2);
          c.fillStyle = BIANCO;
          c.beginPath();
          c.arc(r * 1.35, r * 0.72, r * 0.26, 0, 7);
          c.fill();
          skyline(c, 0, r * 1.62, r * 2, r * 0.98, NERO);
          c.fillRect(0, r * 1.6, r * 2, r);
          c.fillStyle = k ? q.acc : BIANCO;
          for (let i = 0; i < 26; i++)
            c.fillRect(r * (0.15 + 0.068 * i), r * (1.12 + 0.5 * caso(i + k)), r * 0.035, r * 0.045);
          c.restore();
        });
      },
      azzera(q) {
        q.t0 = 0;
      },
      disegna(q, T, dt, c, p, a) {
        const t = T - q.t0,
          z = dolce(tra(t, 0.9, 3.7)),
          r = q.r0 * (q.rf / q.r0) ** z,
          vis = Math.max(1, Math.round(mix(1, q.n, tra(z, 0.12, 0.98) ** 1.6)));
        c.save();
        c.beginPath();
        c.rect(0, a.y - 2, W, q.z + 10);
        c.clip();
        q.H.forEach((v, k) => {
          const e = k < vis ? 1 : 0,
            x = W / 2 + v[0] * r,
            y = q.cy + v[1] * r;
          if (!e || x < -r || x > W + r || y < a.y - r || y > a.y + q.z + r) return;
          const s = r * (1 + (z > 0.99 ? 0.05 * Math.sin(T * 3 - v[2] * 0.9) : 0));
          c.drawImage(q.til[k && caso(k + 2) > 0.62 ? 1 : 0], x - s, y - s, s * 2, s * 2);
        });
        c.restore();
        if (vis != q.vis) {
          q.vis = vis;
          q.R[1].cambia(vis + (vis == 1 ? " volta" : " volte"));
          if (t > 1 && vis % 4 == 0) fx("tocco");
        }
        const e = calma ? 1 : molla(tra(T, 0, 1.2) * 1.2, 8, 5);
        q.R[0].posa(a.x, q.y0, q.R[0].h * e);
        let y = a.y + a.h - q.hs + 9;
        q.R.slice(1).forEach((r, k) => {
          const f = calma ? 1 : molla(tra(T, 0.25 + k * 0.1, 1.4 + k * 0.1) * 1.2, 8, 5);
          r.posa(a.x, y, r.h * f);
          y += r.h + 9;
        });
      },
      tocca(q) {
        if (q.T - q.t0 > 3.7) {
          q.t0 = q.T - 0.6;
          fx("via");
        }
      },
    },

    /* ---------- nastri che si incrociano fra le scritte ---------- */
    nastri: {
      minimo: 0.44,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.R = linee(p.grande || " ")
          .slice(0, 4)
          .map((r) => new Riga(r, q.el));
        const n = linee(p.nomi),
          t = n.length ? n : ["Mozzangeles"];
        q.N = [0, 1, 2, 3].map((k) => {
          const e = crea("nastro", q.el),
            s = document.createElement("span"),
            g = t.slice(k % t.length).concat(t.slice(0, k % t.length)),
            u = g.map((x) => `<b>${esc(x)}</b><i></i>`).join(""),
            m = Math.ceil(40 / g.join("").length) + 1;
          s.innerHTML = u.repeat(m * 2);
          e.append(s);
          e.style.background = [q.acc, BIANCO, AZZURRO, q.acc][k];
          if ([q.acc, BIANCO, AZZURRO, q.acc][k] == q.fondo) (e.style.background = NERO), (e.style.color = BIANCO);
          return { e, s };
        });
      },
      layout(q, a) {
        q.gap = Math.max(8, a.h * 0.02);
        q.zona = a.h * 0.36;
        q.tot = impila(q.R, a.w, a.h - q.zona - q.gap, q.gap);
        q.meta = Math.ceil(q.R.length / 2);
        q.N.forEach((n) => (n.w = n.s.scrollWidth / 2));
      },
      disegna(q, T, dt, c, p, a) {
        let y = a.y + (a.h - q.zona - q.tot) * 0.4;
        q.R.forEach((r, k) => {
          const e = calma ? 1 : molla(tra(T, 0.08 * k, 1.2 + 0.08 * k) * 1.25, 8, 5);
          if (k == q.meta) {
            q.yn = y;
            y += q.zona;
          }
          r.posa(a.x, y, r.h * e * (1 + 0.05 * Math.sin(T * 1.9 + k * 2)));
          y += r.h + q.gap;
        });
        if (q.R.length <= q.meta) q.yn = y;
        const m = q.yn + q.zona / 2 - q.gap / 2,
          sp = q.dito.f * 260;
        q.sc = (q.sc || 0) + dt * (70 + sp);
        q.N.forEach((n, k) => {
          const g = [-11, 8, -4, 13][k],
            v = k % 2 ? -1 : 1,
            e = calma ? 1 : esce(tra(T, 0.35 + k * 0.13, 1 + k * 0.13)),
            x = v > 0 ? -(q.sc * (1 + k * 0.14)) % n.w : ((q.sc * (1 + k * 0.14)) % n.w) - n.w;
          n.e.style.transform = `translate(${v * W * 1.5 * (1 - e)}px,${m + [-0.2, -0.02, 0.17, 0.02][k] * q.zona - n.e.offsetHeight / 2}px) rotate(${g}deg)`;
          n.s.style.transform = `translateX(${x}px)`;
        });
      },
    },

    /* ---------- insieme: celle che si incastrano ---------- */
    insieme: {
      minimo: 0.42,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.R = linee(p.grande)
          .slice(0, 2)
          .map((r) => new Riga(r, q.el));
        const v = (p.voci || []).filter((v) => v.nome || src(v.logo));
        q.vuoto = !v.length;
        if (p.noi) v.unshift({ nome: "Mozzangeles", logo: src(q.amb.G.logo) });
        q.C = (v.length > (p.noi ? 1 : 0) ? v : [...v, ...Array(p.noi ? 2 : 7).fill(null)]).slice(0, 19).map((v, k) => {
          const e = crea("cella", q.el),
            d = crea("dentro", e);
          if (!v) {
            e.classList.add("vuota");
            return { e, d };
          }
          if (src(v.logo)) {
            const m = document.createElement("img");
            m.src = src(v.logo);
            m.alt = v.nome || "";
            m.onerror = () => {
              m.remove();
              d.textContent = v.nome || "";
            };
            d.append(m);
          } else d.textContent = v.nome;
          return { e, d, v };
        });
      },
      layout(q, a) {
        const hs = q.R.map((r) => r.fissa(a.w, Math.min(a.h * 0.22, naturale(r.t, a.w) * 1.4)).h);
        q.hs = somma(hs) + 10 * hs.length;
        const n = q.C.length,
          w = W - 16,
          h = a.h - q.hs - 8;
        let B = null;
        for (let c = 1; c < 6; c++) {
          const righe = Math.ceil(n / c),
            r = Math.min(w / ((c + (righe > 1 ? 0.5 : 0)) * Math.sqrt(3)), h / (1.5 * righe + 0.5));
          if (!B || r > B.r) B = { r, c, righe };
        }
        if (n == 7) B = { r: Math.min(w / (3 * Math.sqrt(3)), h / 5), c: 3, righe: 3 };
        const { r, c, righe } = B,
          dx = r * Math.sqrt(3),
          ht = r * (1.5 * righe + 0.5),
          y0 = a.y + q.hs + 8 + (h - ht) / 2 + r;
        const posti = q.C.map((_, k) => {
          const j = Math.floor(k / c),
            m = Math.min(c, n - j * c);
          return [
            W / 2 +
              ((k % c) - (m - 1) / 2) * dx +
              (righe > 1 && m == c && n % c == 0
                ? j & 1
                  ? dx / 4
                  : -dx / 4
                : righe > 1 && m == c
                  ? (j & 1 ? dx / 4 : -dx / 4) * (n - Math.floor(n / c) * c == c - 1 ? 0 : 1)
                  : 0),
            y0 + j * r * 1.5,
          ];
        });
        if (n == 7)
          [
            [0, 0],
            [-1, 0],
            [1, 0],
            [-0.5, -1],
            [0.5, -1],
            [-0.5, 1],
            [0.5, 1],
          ].forEach(([x, y], k) => (posti[k] = [W / 2 + x * dx, a.y + q.hs + 8 + h / 2 + y * r * 1.5]));
        q.C.forEach((C, k) => {
          C.x = posti[k][0];
          C.y = posti[k][1];
          C.r = r;
          Object.assign(C.e.style, { width: dx + "px", height: r * 2 + "px" });
          if (C.v && !src(C.v.logo))
            C.d.style.fontSize =
              Math.min(r * 0.42, (dx * 1.02) / Math.max(...C.v.nome.split(/\s/).map((s) => s.length))) + "px";
        });
      },
      disegna(q, T, dt, c, p, a) {
        let y = a.y;
        q.R.forEach((r, k) => {
          const e = calma ? 1 : molla(tra(T, 0.08 * k, 1.2 + 0.08 * k) * 1.25, 8, 5);
          r.posa(a.x, y, r.h * e);
          y += r.h + 10;
        });
        const D = q.dito;
        q.C.forEach((C, k) => {
          const e = calma ? 1 : molla(tra(T, 0.2 + k * 0.1, 1.7 + k * 0.1) * 1.4, 7, 4.6),
            g = caso(k + 2) * 6.28,
            d = (1 - e) * Math.max(W, H) * 0.85,
            s = 1 - 0.03 * Math.exp(-((((T % 4) - 2 - k * 0.12) * 5) ** 2)) * 2;
          let ox = Math.cos(g) * d,
            oy = Math.sin(g) * d;
          if (D.f > 0.01) {
            const vx0 = C.x - D.x,
              vy0 = C.y - D.y,
              l = Math.hypot(vx0, vy0) || 1,
              m = (D.f * 2600) / (l + 55);
            ox += (vx0 / l) * m;
            oy += (vy0 / l) * m;
          }
          C.e.style.transform = `translate(${C.x - C.e.offsetWidth / 2 + ox}px,${C.y - C.r + oy}px) scale(${s}) rotate(${(1 - e) * 120}deg)`;
          if (T > 0.65 + k * 0.1 && T - dt <= 0.65 + k * 0.1) fx("tocco");
        });
      },
    },

    /* ---------- cambio di logo ---------- */
    logo: {
      tela: true,
      minimo: 0.46,
      html: (p) => quadro(p.titolo, p.testo),
      crea(q, p) {
        q.v = immagine(src(p.vecchio) || src(q.amb.G.logo));
        q.n = immagine(src(p.nuovo));
        q.R = [new Riga(p.simbolo || "?", q.el)];
        q.R[0].e.style.color = BIANCO;
      },
      layout(q, a) {
        q.S = Math.min(W * 0.66, a.h / 1.86);
        q.cy = a.y + a.h / 2 + q.S * 0.05;
        q.R[0].fissa(q.S * 0.34, q.S * 0.46, { max: 2 });
      },
      disegna(q, T, dt, c, p, a) {
        const x = W / 2,
          S = q.S * (calma ? 1 : molla(tra(T, 0, 1.5) * 1.4, 8, 5)),
          k = tra(T, 2.3, 3.2),
          nuovo = q.n?.ok,
          ap = nuovo ? tra(T, 4.3, 5.2) : 0;
        const metti = (m) => {
          const r = m.naturalHeight / m.naturalWidth,
            st = r > 1.28 ? 0.075 : 0;
          c.drawImage(m, x - S / 2, q.cy - (S * r) / 2 - S * st, S, S * r);
        };
        if (T > 2.3)
          for (let j = 3; j > 0; j--) {
            const s = S * (1 + 0.13 * j * esce(tra(T, 2.3 + j * 0.06, 3.3 + j * 0.06)) + 0.02 * Math.sin(T * 3 + j));
            contorno(c, scudo(x, q.cy, s), j % 2 ? q.testo : q.acc, S * 0.035);
          }
        if (ap > 0) metti(q.n);
        if (ap < 1) {
          if (q.v?.ok && k < 1) metti(q.v);
          if (k > 0) {
            c.save();
            c.clip(new Path2D(scudo(x, q.cy, S * 1.004)));
            const n = 12,
              l = (S * 1.86) / n;
            for (let j = 0; j < n; j++) {
              const g = dolce(tra(k, j * 0.045, 0.5 + j * 0.045)) * (1 - dolce(tra(ap, j * 0.045, 0.5 + j * 0.045))),
                y0 = q.cy - S * 0.62 + j * l,
                w = S * 1.1 * g,
                xa = j % 2 ? x - S * 0.55 : x + S * 0.55 - w,
                su = (v) => (v - (x - S * 0.55)) * 0.42;
              c.fillStyle = j % 2 ? NERO : ARANCIO;
              c.beginPath();
              c.moveTo(xa, y0 - su(xa));
              c.lineTo(xa + w, y0 - su(xa + w));
              c.lineTo(xa + w, y0 + l + 1 - su(xa + w));
              c.lineTo(xa, y0 + l + 1 - su(xa));
              c.fill();
            }
            c.restore();
            if (ap < 1) contorno(c, scudo(x, q.cy, S), NERO, S * 0.03);
          }
        }
        if (T > 2.35 && T - dt <= 2.35) fx("via");
        const e = calma ? 1 : molla(tra(T, 3.05, 4.4) * 1.4, 9, 5) * (1 - tra(T, 4.1, 4.4) * (nuovo ? 1 : 0)),
          r = q.R[0];
        if (e > 0) riempi(c, scudo(x, q.cy, S * 0.72 * Math.min(1.1, e)), NERO);
        r.posa(x - r.w / 2, q.cy - (r.h * e) / 2, r.h * e * (1 + 0.05 * Math.sin(T * 2.6)));
      },
      tocca(q) {
        if (q.T > 3) {
          q.T = 2.1;
        } else q.T = Math.max(q.T, 2.25);
      },
    },

    /* ---------- segreto: il testo è censurato ---------- */
    segreto: {
      minimo: 0.3,
      html: (p) => {
        const r = linee(p.risposte);
        let k = 0;
        return quadro(p.titolo, p.testo, { cls: "foglio" }).replace(
          /(<div class="campo foglio">)/,
          `$1<div class="carta"><p>${br(p.documento).replace(/\[([^\]]*)\]/g, (_, t) => `<button class="omissis" aria-label="Parola coperta, tocca per provare a leggerla"><span>${esc(r.length ? r[k++ % r.length] : t)}</span></button>`)}</p>${p.timbro ? `<b class="timbro">${esc(p.timbro)}</b>` : ""}</div>`,
        );
      },
      crea(q) {
        q.O = q.$$(".omissis").map((e) => ({ e, a: 0, v: 0 }));
        q.tb = q.$(".timbro");
        q.O.forEach((o) => (o.e.onclick = () => (o.v = 1.5)));
      },
      layout(q, a) {
        let s = 34 * q.k;
        const f = q.$(".carta");
        for (; s > 15; s -= 1) {
          f.style.fontSize = s + "px";
          if (f.scrollHeight <= q.area.h - s * 0.9 && f.scrollWidth <= f.clientWidth + 1) break;
        }
      },
      disegna(q, T, dt, c, p, a) {
        const f = q.$(".carta"),
          e = calma ? 1 : molla(tra(T, 0, 1.4) * 1.3, 7, 5);
        f.style.transform = `translateY(${(1 - e) * H * 0.9}px) rotate(${-1.5 + (1 - e) * 14}deg)`;
        q.O.forEach((o, k) => {
          if (q.dito.giu) {
            const r = o.e.getBoundingClientRect(),
              z = palco.getBoundingClientRect();
            if (
              q.dito.x > r.left - z.left - 4 &&
              q.dito.x < r.right - z.left + 4 &&
              q.dito.y > r.top - z.top - 6 &&
              q.dito.y < r.bottom - z.top + 6
            )
              o.v = 1.5;
          }
          o.v -= dt;
          o.a += ((o.v > 0 ? 1 : 0) - o.a) * Math.min(1, dt * 12);
          const ar = calma ? 1 : esce(tra(T, 0.75 + k * 0.28, 1.1 + k * 0.28));
          o.e.style.setProperty("--x", ar * (1 - o.a));
        });
        if (q.tb) {
          const t = tra(T, 2.1, 2.35);
          q.tb.style.transform = `rotate(-9deg) scale(${mix(3, 1, t * t)})`;
          q.tb.style.opacity = t;
          if (T > 2.35 && T - dt <= 2.35) fx("scoppio");
        }
      },
    },

    /* ---------- data da cerchiare ---------- */
    data: {
      tela: "sopra",
      minimo: 0.42,
      html: (p) => quadro(p.titolo, giorno(p, p.testo)),
      crea(q, p) {
        const d = quando2(p);
        q.R = [new Riga(d.g, q.el), new Riga(MESI[d.m - 1], q.el), new Riga(d.a, q.el)];
      },
      layout(q, a) {
        const g = q.R,
          w = a.w * 0.86,
          z = a.h * 0.1;
        g[1].fissa(a.w, Math.min(a.h * 0.16, naturale(g[1].t, a.w) * 1.3));
        g[2].fissa(a.w, Math.min(a.h * 0.16, naturale(g[2].t, a.w) * 1.3));
        g[0].fissa(w, a.h - g[1].h - g[2].h - z * 1.5 - 10, { max: 1.6 });
        q.yg = a.y + z * 0.75;
      },
      azzera(q) {
        q.tr = [];
        q.tc = 0;
      },
      tiene: () => true,
      giu(q, x, y) {
        q.tr.push([[x, y]]);
        q.tc = q.tc || 1e9;
      },
      muovi(q, x, y) {
        q.tr.at(-1)?.push([x, y]);
      },
      su(q) {
        if (q.tc == 1e9) {
          const t = q.tr.at(-1);
          if (!t || t.length < 12) {
            q.tr.pop();
            q.tc = q.T;
          } else fx("gol");
        }
      },
      disegna(q, T, dt, c, p, a) {
        const [d, m, y] = q.R,
          e = (k) => (calma ? 1 : molla(tra(T, 0.1 * k, 1.2 + 0.1 * k) * 1.25, 8, 5)),
          x = a.x + (a.w - d.w) / 2;
        d.posa(x, q.yg + d.h * (1 - e(0)), d.h * e(0));
        const y1 = a.y + a.h - m.h - y.h - 10;
        m.posa(a.x, y1, m.h * e(1));
        y.posa(a.x, y1 + m.h + 10, y.h * e(2));
        if (!q.tc && T > 2) q.tc = T;
        c.strokeStyle = ROSSO;
        c.lineCap = c.lineJoin = "round";
        c.lineWidth = Math.max(9, W * 0.028);
        if (q.tc && q.tc < 1e9) {
          const g = dolce(tra(T, q.tc, q.tc + 1.1)),
            cx = W / 2,
            cy = q.yg + d.h / 2;
          if (T - dt <= q.tc + 1.1 && T > q.tc + 1.1) fx("gol");
          c.beginPath();
          for (let k = 0; k <= 90 * g; k++) {
            const b = -2.2 + (k / 90) * 7.1,
              z = 1 + 0.045 * Math.sin(b * 1.5) + (k / 90) * 0.05;
            c[k ? "lineTo" : "moveTo"](
              cx + Math.cos(b) * Math.min(W * 0.475, d.w * 0.6) * z,
              cy + Math.sin(b) * d.h * 0.64 * z,
            );
          }
          if (g > 0) c.stroke();
        }
        for (const t of q.tr) {
          c.beginPath();
          t.forEach((z, k) => c[k ? "lineTo" : "moveTo"](z[0], z[1]));
          c.stroke();
        }
      },
    },

    /* ---------- finale: il tramonto dietro lo skyline ---------- */
    fine: {
      tela: true,
      senzaFreccia: true,
      minimo: 0.5,
      html: (p) =>
        quadro("", p.testo, {
          sotto: `<div class="tasti">${p.pulsante ? `<button class="pieno" data-azione="daCapo">${esc(p.pulsante)}</button>` : ""}${p.linkTesto && /^https:\/\//i.test(p.linkUrl || "") ? `<a class="pieno vuoto" href="${esc(p.linkUrl)}" target="_blank" rel="noopener">${esc(p.linkTesto)}</a>` : ""}</div>`,
        }),
      crea(q, p) {
        q.R = linee(p.grande || " ")
          .slice(0, 3)
          .map((r) => new Riga(r, q.el));
        q.logo = immagine(src(q.amb.G.logo));
      },
      barra: () => NERO,
      layout(q, a) {
        q.tot = impila(q.R, a.w, a.h * 0.4, 9);
        q.yt = a.y + a.h - q.tot;
        q.yb = q.yt - 24;
      },
      disegna(q, T, dt, c, p, a) {
        const n = dolce(tra(T, 1, 7)),
          hs = H * 0.17,
          y = q.yb,
          r = W * 0.36,
          ys = mix(y - hs - r * 0.55, y - r * 0.15, n);
        c.fillStyle = q.fondo == NERO ? AZZURRO : q.fondo;
        c.fillRect(0, 0, W, y + 2);
        for (let k = 5; k >= 0; k--) {
          c.fillStyle = k % 2 ? ARANCIO : AZZURRO;
          if (k == 0) c.fillStyle = ARANCIO;
          const z = r * (1 + 0.26 * k * esce(tra(T, 0.2, 1.8)) + 0.02 * Math.sin(T * 2 + k));
          c.beginPath();
          c.arc(W / 2, ys, z, 0, 7);
          c.fill();
        }
        const e = calma ? 1 : molla(tra(T, 0.1, 1.8) * 1.5, 7, 4.5);
        skyline(c, 0, y + 1, W, hs * e, NERO, ARANCIO, T, 0.75 * n);
        c.fillStyle = NERO;
        c.fillRect(0, y, W, H - y);
        if (q.logo?.ok) {
          const m = q.logo,
            w = Math.min(W * 0.36, (y - hs - H * 0.07) * 0.62),
            f = molla(tra(T, 0.5, 2) * 1.5, 8, 5),
            z = (w * m.naturalHeight) / m.naturalWidth;
          c.drawImage(m, W / 2 - (w * f) / 2, Math.max(H * 0.075, y - hs - z - 8) + (z * (1 - f)) / 2, w * f, z * f);
        }
        let yy = q.yt;
        q.R.forEach((R, k) => {
          const g = calma ? 1 : molla(tra(T, 0.25 + k * 0.12, 1.5 + k * 0.12) * 1.25, 8, 5);
          R.posa(a.x, yy + R.h * (1 - Math.min(1, g)), R.h * g);
          yy += R.h + 9;
        });
      },
    },
  };

  /* ---------- date ---------- */
  const MESI = "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(
      " ",
    ),
    GIORNI = "domenica lunedì martedì mercoledì giovedì venerdì sabato".split(" ");
  function quando2(p) {
    const [a, m, g] = /^\d{4}-\d\d-\d\d$/.test(p.data || "") ? p.data.split("-").map(Number) : [2027, 5, 24];
    return { a, m, g };
  }
  function giorno(p, s) {
    const { a, m, g } = quando2(p),
      o = new Date(),
      n = Math.round((Date.UTC(a, m - 1, g) - Date.UTC(o.getFullYear(), o.getMonth(), o.getDate())) / 864e5),
      nome = GIORNI[new Date(a, m - 1, g).getDay()];
    return String(s ?? "")
      .replaceAll(
        "{mancano}",
        n > 1 ? `Mancano ${n} giorni` : n == 1 ? "Manca un giorno" : n == 0 ? "È oggi" : "È già iniziato",
      )
      .replaceAll("{data}", `${nome[0].toUpperCase() + nome.slice(1)} ${g} ${MESI[m - 1]} ${a}`)
      .replaceAll("{giorno}", g);
  }

  /* ---------- disegni dei luoghi: geometrie semplici con i colori del logo ---------- */
  const DISEGNI = {
    campetto(c, w, h, H0, T, f) {
      const y = (h - H0) / 2;
      c.strokeStyle = NERO;
      c.lineWidth = 7;
      c.lineJoin = "round";
      c.strokeRect(22, y + 18, w - 44, H0 - 26);
      const m = y + 18 + (H0 - 26) / 2,
        r = H0 * 0.2;
      c.beginPath();
      c.moveTo(w / 2, y + 18);
      c.lineTo(w / 2, y + H0 - 8);
      c.moveTo(w / 2 + r, m);
      c.arc(w / 2, m, r, 0, 7);
      c.stroke();
      for (const s of [0, 1]) {
        const x = s ? w - 22 : 22,
          d = s ? -1 : 1;
        c.strokeRect(s ? x - w * 0.15 : x, m - H0 * 0.22, w * 0.15, H0 * 0.44);
        c.beginPath();
        c.arc(x + d * w * 0.15, m, H0 * 0.1, s ? Math.PI / 2 : -Math.PI / 2, s ? -Math.PI / 2 : Math.PI / 2);
        c.stroke();
      }
      const t = T * 0.9,
        px = w / 2 + Math.sin(t) * w * 0.36,
        py = m + Math.sin(t * 2.3) * H0 * 0.26;
      palla(c, px, py, 19, t * 4, "calcio");
    },
    parco(c, w, h, H0, T, f) {
      const y = (h - H0) / 2;
      c.strokeStyle = BIANCO;
      c.lineWidth = 26;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-20, y + H0 * 0.86);
      c.bezierCurveTo(w * 0.35, y + H0 * 0.9, w * 0.4, y + H0 * 0.3, w * 0.62, y + H0 * 0.42);
      c.bezierCurveTo(w * 0.8, y + H0 * 0.52, w * 0.8, y + H0 * 0.95, w + 20, y + H0 * 0.8);
      c.stroke();
      [
        [0.13, 0.36, 0.23],
        [0.33, 0.2, 0.15],
        [0.52, 0.72, 0.19],
        [0.79, 0.24, 0.25],
        [0.95, 0.55, 0.13],
        [0.25, 0.62, 0.1],
        [0.68, 0.98, 0.13],
      ].forEach(([a, b, r], k) => {
        const R = r * H0 * (1 + 0.045 * Math.sin(T * 1.6 + k * 1.8));
        [NERO, ARANCIO, NERO, f == ARANCIO ? AZZURRO : ARANCIO].forEach((q, j) => {
          c.fillStyle = q;
          c.beginPath();
          c.arc(a * w, y + b * H0, R * (1 - j * 0.24), 0, 7);
          c.fill();
        });
      });
    },
    villa(c, w, h, H0, T, f) {
      const y = h - H0 * 0.02,
        a = w * 0.82,
        x = (w - a) / 2,
        q = H0 * 0.62;
      c.fillStyle = NERO;
      c.fillRect(x, y - q, a, q);
      c.beginPath();
      c.moveTo(w / 2 - a * 0.22, y - q);
      c.lineTo(w / 2, y - q - H0 * 0.2);
      c.lineTo(w / 2 + a * 0.22, y - q);
      c.fill();
      c.fillRect(x - 9, y - q - 5, a + 18, 13);
      const luci = (k) => (caso(k + Math.floor(T * 0.8 + k * 0.37)) > 0.42 ? ARANCIO : f);
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 7; k++) {
          if (j && k == 3) continue;
          c.fillStyle = luci(k + j * 9);
          const l = a * 0.075,
            m = x + a * (0.075 + k * 0.1417),
            t = y - q + q * (j ? 0.56 : 0.17);
          c.fillRect(m - l / 2, t, l, q * (j ? 0.3 : 0.26));
        }
      c.fillStyle = f == BIANCO ? AZZURRO : BIANCO;
      c.beginPath();
      c.arc(w / 2, y - q * 0.34, a * 0.05, Math.PI, 0);
      c.lineTo(w / 2 + a * 0.05, y);
      c.lineTo(w / 2 - a * 0.05, y);
      c.fill();
      c.fillRect(0, y - 1, 0, 0);
      c.fillStyle = f;
      c.beginPath();
      c.arc(w / 2, y - q - H0 * 0.07, H0 * 0.032, 0, 7);
      c.fill();
    },
  };
  /* ---------- sfondi dei vincitori: le linee del campo ---------- */
  const linea = (q) => (q.fondo == NERO ? "rgba(255,255,255,.26)" : "rgba(0,0,0,.2)");
  const CAMPI = {
    calcio(c, q, t) {
      c.strokeStyle = linea(q);
      c.lineWidth = 6;
      const m = q.cy;
      c.beginPath();
      c.arc(W / 2, m, W * 0.44 * t + 1, 0, 7);
      c.moveTo(W / 2 - W * 0.6 * t, m);
      c.lineTo(W / 2 + W * 0.6 * t, m);
      c.stroke();
      c.strokeRect(W * 0.18, H - H * 0.16 * t, W * 0.64, H * 0.2);
    },
    basket(c, q, t) {
      c.strokeStyle = linea(q);
      c.lineWidth = 6;
      c.strokeRect(W * 0.27, -8, W * 0.46, H * 0.3 * t);
      c.beginPath();
      c.arc(W / 2, H * 0.3 * t, W * 0.23, 0, Math.PI);
      c.moveTo(W * 0.04, -8);
      c.lineTo(W * 0.04, H * 0.2 * t);
      c.quadraticCurveTo(W * 0.1, H * 0.72 * t, W / 2, H * 0.74 * t);
      c.quadraticCurveTo(W * 0.9, H * 0.72 * t, W * 0.96, H * 0.2 * t);
      c.lineTo(W * 0.96, -8);
      c.stroke();
    },
    volley(c, q, t) {
      c.strokeStyle = linea(q);
      c.lineWidth = 6;
      c.strokeRect(W * 0.08, H * 0.09, W * 0.84, H * 0.86);
      c.beginPath();
      for (const y of [0.37, 0.67]) {
        c.moveTo(W * 0.08, H * y);
        c.lineTo(W * (0.08 + 0.84 * t), H * y);
      }
      c.stroke();
      c.lineWidth = 3;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        c.moveTo(0, H * 0.49 + k * 15);
        c.lineTo(W * t, H * 0.49 + k * 15);
      }
      for (let x = 0; x < W * t; x += 15) {
        c.moveTo(x, H * 0.49);
        c.lineTo(x, H * 0.49 + 45);
      }
      c.stroke();
    },
  };
  /* ---------- simboli delle figurine ---------- */
  const raggi = (c, w, h, f, n = 18, x = w / 2, y = h / 2) => {
    c.fillStyle = f;
    c.fillRect(0, 0, w, h);
    c.fillStyle = NERO;
    for (let k = 0; k < n; k += 2) {
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, w + h, (k * 6.2832) / n, ((k + 1) * 6.2832) / n);
      c.fill();
    }
  };
  const SIMBOLI = {
    stella(c, w, h, f) {
      raggi(c, w, h, f);
      const r = Math.min(w, h) * 0.43;
      riempi(c, stella(w / 2, h * 0.52, r * 1.16), NERO);
      riempi(c, stella(w / 2, h * 0.52, r * 0.98), BIANCO);
    },
    pallone(c, w, h, f) {
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.3,
        x = w * 0.66,
        y = h * 0.42;
      c.fillStyle = NERO;
      for (let k = -2; k <= 2; k++) {
        c.beginPath();
        c.moveTo(x, y + k * r * 0.4 - r * 0.13);
        c.lineTo(-10, y + h * 0.42 + k * r * 0.62);
        c.lineTo(-10, y + h * 0.42 + k * r * 0.62 + r * 0.34);
        c.lineTo(x, y + k * r * 0.4 + r * 0.13);
        c.fill();
      }
      palla(c, x, y, r * 1.12, 0.5, "calcio");
    },
    guanti(c, w, h, f) {
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(0,0,0,.28)";
      c.lineWidth = 3;
      c.beginPath();
      for (let k = -h; k < w + h; k += 22) {
        c.moveTo(k, 0);
        c.lineTo(k + h, h);
        c.moveTo(k, h);
        c.lineTo(k + h, 0);
      }
      c.stroke();
      const s = Math.min(w / 2.5, h / 1.35);
      for (const m of [-1, 1]) {
        c.save();
        c.translate(w / 2 + m * s * 0.56, h * 0.56);
        c.scale(m, 1);
        c.rotate(0.13);
        const d = (k, col) => {
          c.fillStyle = col;
          const b = (x, y, l, a, r) => {
            c.beginPath();
            c.roundRect(x * s - k, y * s - k, l * s + k * 2, a * s + k * 2, r * s + k);
            c.fill();
          };
          b(-0.34, -0.14, 0.72, 0.58, 0.14);
          [0, 1, 2, 3].forEach((i) => b(-0.34 + i * 0.185, [-0.46, -0.58, -0.56, -0.42][i], 0.165, 0.6, 0.08));
          c.save();
          c.rotate(-0.7);
          b(-0.44, -0.18, 0.18, 0.5, 0.09);
          c.restore();
          b(-0.24, 0.42, 0.54, 0.2, 0.03);
        };
        d(7, NERO);
        d(0, BIANCO);
        c.fillStyle = NERO;
        c.fillRect(-0.24 * s, 0.42 * s, 0.54 * s, 0.06 * s);
        c.fillStyle = f == ARANCIO ? AZZURRO : ARANCIO;
        c.beginPath();
        c.roundRect(-0.22 * s, -0.02 * s, 0.48 * s, 0.3 * s, 0.08 * s);
        c.fill();
        c.restore();
      }
    },
  };

  /* ---------- tele ----------
   Tre tele condivise fra le pagine: solo quelle in scena ne hanno una. */
  const TELE = [0, 1, 2].map(() => {
    const c = document.createElement("canvas");
    c.className = "tela";
    c.setAttribute("aria-hidden", "true");
    return { c, x: c.getContext("2d"), q: null };
  });
  function misuraTela(c) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  function daiTela(q) {
    if (!q.def.tela || q.tl) return;
    const t = TELE.find((t) => !t.q) || TELE[0];
    if (t.q) t.q.tl = null;
    t.q = q;
    q.tl = t;
    misuraTela(t.c);
    t.c.classList.toggle("sopra", q.def.tela == "sopra");
    q.el.prepend(t.c);
  }
  function togliTela(q) {
    if (q.tl) {
      q.tl.q = null;
      q.tl.c.remove();
      q.tl = null;
    }
  }

  /* ---------- monta il Wrapped ---------- */
  let spegni = null,
    corre = 0,
    limite = 1.8;
  function monta(CONT, { inizio = null, anteprima = false, mostra = null, avviso = null } = {}) {
    spegni?.abort();
    const segnale = (spegni = new AbortController()).signal,
      G = CONT.impostazioni || {},
      giroN = ++corre;
    document.title = G.titolo || "Wrapped";
    document.body.classList.toggle("bn", G.bianconero === true);
    $("suono").style.display = G.musica === false ? "none" : "";
    suona = G.musica !== false && !anteprima && $("onde").style.display != "none";
    TELE.forEach((t) => {
      if (t.q) togliTela(t.q);
    });
    palco.querySelectorAll(".s").forEach((e) => e.remove());
    const amb = { G, anteprima, ridisegna: () => misura() };
    const PG = (CONT.pagine || [])
      .filter((p) => TIPI[p.tipo] && (!p.nascosta || p.id == mostra))
      .map((p) => {
        const def = TIPI[p.tipo];
        if (def.salta?.(p, amb)) return null;
        const el = document.createElement("section"),
          q = {
            id: p.id,
            p,
            def,
            amb,
            el,
            fondo: colore(p.fondo, NERO),
            testo: colore(p.scritte, BIANCO),
            acc: colore(p.accento, ARANCIO),
            T: 0,
            k: 1,
            R: [],
            dito: { x: 0, y: 0, giu: false, f: 0 },
          };
        el.className = "s m-" + p.tipo;
        for (const [k, v] of [
          ["--fondo", q.fondo],
          ["--testo", q.testo],
          ["--accento", q.acc],
        ])
          el.style.setProperty(k, v);
        el.innerHTML = def.html(p, q);
        palco.insertBefore(el, velo);
        q.$ = (s) => el.querySelector(s);
        q.$$ = (s) => [...el.querySelectorAll(s)];
        q.campo = q.$(".campo");
        def.crea?.(q, p);
        return q;
      })
      .filter(Boolean);
    if (!PG.length) {
      $("tacche").innerHTML = "";
      $("avanti").classList.add("via");
      return;
    }

    let i = Math.max(
        0,
        PG.findIndex((q) => q.id == (mostra || inizio)),
      ),
      corsa = null,
      prima = 0,
      lento = 0;
    $("tacche").innerHTML = PG.map(() => "<i></i>").join("");

    /* ---------- misure: se un testo è lungo la pagina si stringe un po' alla volta ---------- */
    function sistema(q) {
      const vis = q.el.style.display;
      q.el.style.display = "flex";
      for (let k = 1; ; k = Math.max(0.55, k * 0.93)) {
        q.k = k;
        q.el.style.setProperty("--k", k);
        const c = q.campo.getBoundingClientRect(),
          fine = Math.max(
            ...[...q.el.querySelectorAll(":scope>*:not(canvas)")].map((e) => e.offsetTop + e.offsetHeight),
          );
        q.piena =
          c.height < H * ((typeof q.def.minimo == "function" ? q.def.minimo(q.p) : q.def.minimo) || 0.36) ||
          fine > H - 12 ||
          [...q.$$(".testa,.piede,h2,p")].some((e) => e.scrollWidth > e.clientWidth + 2);
        if (!q.piena || k <= 0.55) break;
      }
      q.area = { x: q.campo.offsetLeft, y: q.campo.offsetTop, w: q.campo.clientWidth, h: q.campo.clientHeight };
      q.def.layout?.(q, q.area, q.p);
      q.el.style.display = vis;
    }
    function misura() {
      W = palco.clientWidth;
      H = palco.clientHeight;
      dpr = Math.min(limite, devicePixelRatio || 1);
      palco.style.setProperty("--u", Math.min(W / 100, H * 0.0053) + "px");
      misuraTela(velo);
      TELE.forEach((t) => t.q && misuraTela(t.c));
      PG.forEach(sistema);
      avviso?.({
        tipo: "misure",
        strette: PG.filter((q) => q.k < 0.8).map((q) => q.id),
        piene: PG.filter((q) => q.piena).map((q) => q.id),
        visibili: PG.map((q) => q.id),
      });
    }
    let attesa;
    addEventListener(
      "resize",
      () => {
        clearTimeout(attesa);
        attesa = setTimeout(misura, 130);
      },
      { signal: segnale },
    );

    /* ---------- pagine in scena ---------- */
    const pulisci = (q) => {
      q.el.style.transform =
        q.el.style.clipPath =
        q.el.style.opacity =
        q.el.style.transformOrigin =
        q.el.style.zIndex =
          "";
    };
    function entra(q) {
      q.T = 0;
      q.dito.giu = false;
      q.dito.f = 0;
      q.el.style.display = "flex";
      daiTela(q);
      q.def.azzera?.(q, q.p);
      disegna(q, 0);
    }
    function esci(q) {
      pulisci(q);
      q.el.style.display = "none";
      q.el.classList.remove("qui");
      togliTela(q);
    }
    function vesti() {
      const q = PG[i];
      PG.forEach((z) => {
        const s = z == q;
        z.el.classList.toggle("qui", s);
        z.el.inert = !s;
      });
      [...$("tacche").children].forEach((e, k) => e.classList.toggle("si", k <= i));
      veste(q);
      $("indietro").style.visibility = i ? "" : "hidden";
      $("avanti").classList.toggle("via", i == PG.length - 1 || !!q.def.senzaFreccia);
      avviso?.({ tipo: "pagina", id: q.id });
    }
    const veste = (q) => {
      $("barra").style.color = q.def.barra?.(q) || q.testo;
      const a = $("avanti"),
        s = luce(q.acc) > 0 && q.acc != q.fondo ? q.acc : q.testo;
      a.style.setProperty("--sotto", s);
      a.style.setProperty("--sopra", luce(s) > 128 ? NERO : BIANCO);
    };
    function disegna(q, dt) {
      const c = q.tl?.x;
      if (c) {
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, W, H);
      }
      q.dito.f += ((q.dito.giu ? 1 : 0) - q.dito.f) * Math.min(1, dt * 9);
      /* titoli e testi si aprono come una striscia */
      q.$$(".apre").forEach((e, k) => {
        const t = calma ? 1 : molla(tra(q.T, 0.05 + k * 0.12, 0.85 + k * 0.12) * 1.1, 7, 6);
        e.style.transform = t > 0.995 && t < 1.005 ? "" : `scaleY(${Math.max(0.001, t)})`;
      });
      q.def.disegna(q, calma ? Math.max(q.T, 6) : q.T, dt, c, q.p, q.area);
    }

    /* ---------- corsa da una pagina all'altra ---------- */
    function parti(verso, trascina = false) {
      if (corsa || !PG[i + verso]) return false;
      const a = verso > 0 ? i : i - 1,
        A = PG[a],
        B = PG[a + 1],
        nome = PASSAGGI[A.p.passaggio] ? A.p.passaggio : NOMI_PASSAGGI[a % NOMI_PASSAGGI.length];
      corsa = { A, B, nome, t: verso > 0 ? 0 : 1, meta: verso > 0 ? 1 : 0, trascina, verso, pezzi: null };
      if (verso > 0) entra(B);
      else entra(A);
      palco.classList.add("corre");
      if (!trascina) fx("via");
      return true;
    }
    function finisci() {
      const { A, B, pezzi, meta } = corsa;
      pezzi?.forEach((e) => e.remove());
      vx.clearRect(0, 0, velo.width, velo.height);
      const resta = meta ? B : A;
      pulisci(resta);
      esci(meta ? A : B);
      corsa = null;
      i = PG.indexOf(resta);
      palco.classList.remove("corre");
      vesti();
    }
    function applica() {
      vx.setTransform(1, 0, 0, 1, 0, 0);
      vx.clearRect(0, 0, velo.width, velo.height);
      vx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { A, B, t } = corsa;
      if (calma) {
        B.el.style.zIndex = 6;
        B.el.style.opacity = t;
        return;
      }
      pulisci(A);
      pulisci(B);
      A.el.style.zIndex = 3;
      B.el.style.zIndex = 2;
      PASSAGGI[corsa.nome](t, corsa);
      if (corsa.nome == "strisce" || corsa.nome == "esagoni") B.el.style.zIndex = 5;
      veste(t > 0.55 ? B : A);
    }
    function giro(ms) {
      if (giroN != corre) return;
      const dt = Math.min(0.05, (ms - prima) / 1000 || 0);
      prima = ms;
      /* se il telefono fatica, disegna con meno dettaglio */
      lento += ((dt > 0.024 ? 1 : 0) - lento) * 0.03;
      if (lento > 0.72 && limite > 1.3) {
        limite = 1.25;
        lento = 0;
        dpr = Math.min(limite, devicePixelRatio || 1);
        misuraTela(velo);
        TELE.forEach((t) => t.q && misuraTela(t.c));
      }
      if (corsa) {
        if (!corsa.trascina) {
          const d = { trita: 1.7, strappo: 1.35, rimbalzo: 1.25, scudo: 1.25 }[corsa.nome] || 1.15;
          corsa.t = lim(corsa.t + (dt / (calma ? 0.35 : d)) * (corsa.meta ? 1 : -1) * (corsa.meta ? 1 : 1.35));
        }
        const { A, B } = corsa;
        if (corsa.t < 0.12 && !corsa.pezzi) {
          A.T += dt;
          disegna(A, dt);
        }
        if (corsa.t > (corsa.nome == "esagoni" || corsa.nome == "strisce" ? 0.52 : 0.38)) B.T += dt;
        if (corsa.t > 0.02) disegna(B, dt);
        applica();
        if (!corsa.trascina && corsa.t == corsa.meta) finisci();
      } else {
        const q = PG[i];
        q.T += dt;
        disegna(q, dt);
      }
      requestAnimationFrame(giro);
    }

    /* ---------- comandi ---------- */
    const vai = (d) => {
      au();
      if (corsa) {
        if (!corsa.trascina) {
          corsa.t = corsa.meta;
          applica();
          finisci();
        }
      }
      return parti(d);
    };
    const vaiA = (n) => {
      if (corsa) finisci();
      if (n == i) return;
      const v = PG[i];
      esci(v);
      i = n;
      entra(PG[i]);
      vesti();
    };
    amb.avanti = () => vai(1);
    amb.daCapo = () => {
      au();
      const v = PG[i];
      esci(v);
      i = 0;
      entra(PG[0]);
      vesti();
      fx("via");
    };
    $("avanti").onclick = () => vai(1);
    $("indietro").onclick = () => vai(-1);
    addEventListener(
      "keydown",
      (e) => {
        if (e.key == "ArrowRight" || e.key == "PageDown") vai(1);
        else if (e.key == "ArrowLeft" || e.key == "PageUp") vai(-1);
        else if (e.key == " " && e.target == document.body) vai(1);
      },
      { signal: segnale },
    );
    let g = null;
    const dove = (e) => {
      const r = palco.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    palco.onpointerdown = (e) => {
      if (e.button || corsa || e.target.closest("button:not(.omissis),a")) return;
      const [x, y] = dove(e),
        q = PG[i];
      g = { x, y, id: e.pointerId, q, t: performance.now(), modo: q.def.tiene?.(q, x, y) ? "gioco" : "" };
      Object.assign(q.dito, { x, y, x0: x, y0: y, giu: true });
      q.def.giu?.(q, x, y);
      try {
        palco.setPointerCapture(e.pointerId);
      } catch (z) {}
    };
    palco.onpointermove = (e) => {
      const [x, y] = dove(e);
      if (!g) {
        if (e.pointerType == "mouse" && !corsa) Object.assign(PG[i].dito, { px: x, py: y });
        return;
      }
      if (e.pointerId != g.id) return;
      const dx = x - g.x,
        dy = y - g.y;
      if (!g.modo && Math.hypot(dx, dy) > 12) {
        g.modo = Math.abs(dx) > Math.abs(dy) * 1.2 ? "pagina" : "gioco";
        if (g.modo == "pagina") {
          g.q.dito.giu = false;
          g.q.def.su?.(g.q, x, y, true);
          g.v = dx < 0 ? 1 : -1;
          if (!parti(g.v, true)) g.modo = "niente";
        }
      }
      if (g.modo == "pagina" && corsa) {
        const z = lim((-dx * g.v - 12) / (W * 0.8));
        corsa.t = g.v > 0 ? z : 1 - z;
        g.z = z;
      } else if (g.modo != "niente") {
        Object.assign(g.q.dito, { x, y });
        g.q.def.muovi?.(g.q, x, y);
      }
    };
    palco.onpointerup = palco.onpointercancel = (e) => {
      if (!g || e.pointerId != g.id) return;
      const [x, y] = dove(e);
      if (g.modo == "pagina" && corsa) {
        const veloce = Math.abs(x - g.x) > 40 && performance.now() - g.t < 380,
          si = e.type != "pointercancel" && (g.z > 0.3 || veloce);
        corsa.trascina = false;
        corsa.meta = si == g.v > 0 ? 1 : 0;
        au();
        if (si) fx("via");
      } else {
        g.q.dito.giu = false;
        au();
        if (!g.modo) {
          g.q.def.tocca?.(g.q, x, y);
        }
        g.q.def.su?.(g.q, x, y);
      }
      g = null;
    };
    palco.onclick = (e) => {
      const b = e.target.closest("[data-azione]");
      if (b) {
        au();
        fx("tocco");
        amb[b.dataset.azione]?.();
      }
    };

    misura();
    entra(PG[i]);
    vesti();
    window.WRAPPED = {
      vaiA,
      vai,
      pagine: PG,
      get i() {
        return i;
      },
      get corre() {
        return !!corsa;
      },
      ferma(t) {
        const q = PG[i];
        q.T = t;
        disegna(q, 0.016);
      },
    };
    requestAnimationFrame((ms) => {
      prima = ms;
      giro(ms);
    });
  }

  /* ---------- comandi fissi ---------- */
  $("suono").onclick = () => {
    au();
    suona = !suona;
    $("onde").style.display = suona ? "" : "none";
    $("suono").setAttribute("aria-label", suona ? "Togli la musica" : "Metti la musica");
  };

  /* ---------- avvio ---------- */
  const caratteri = Promise.all(["900 60px Anybody", "700 18px Archivo"].map((c) => document.fonts.load(c))).catch(
    () => {},
  );
  if (location.hash == "#anteprima" && parent != window) {
    let ora = null;
    addEventListener("message", (e) => {
      if (e.source != parent || !e.data?.wrapped) return;
      const { contenuti, id } = e.data;
      caratteri.then(() => {
        ora = id;
        monta(contenuti, {
          inizio: id,
          mostra: id,
          anteprima: true,
          avviso: (m) => {
            if (m.tipo == "pagina") {
              if (m.id == ora) return;
              ora = m.id;
            }
            parent.postMessage({ wrapped: 1, ...m }, "*");
          },
        });
      });
    });
    parent.postMessage({ wrapped: 1, tipo: "pronto" }, "*");
  } else
    caratteri.then(() => {
      const C = window.CONTENUTI || { pagine: [] };
      window.recuperaDati?.(C, window.DATI);
      monta(C);
    });
})();
