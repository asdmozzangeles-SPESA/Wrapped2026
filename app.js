{
  /* Gol, foto e loghi si cambiano in dati.js, non qui.

   Come funziona: 400 pezzi, quanti eravate alla finale, vivono per tutto il Wrapped.
   Ogni pagina è una "forma" che dice a ogni pezzo dove stare. Passando da una pagina
   all'altra i pezzi vanno da una forma alla successiva, e il dito decide quanto. */
  const D = window.DATI || {},
    $ = (i) => document.getElementById(i),
    palco = $("palco"),
    tela = $("tela"),
    cx = tela.getContext("2d");
  const calma = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const num = (n) => Math.round(n).toLocaleString("it-IT", { useGrouping: "always" });
  const N = 400,
    TAU = Math.PI * 2,
    ORO = 2.399963;
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const C = {
    nero: "#0c0c0e",
    bianco: "#ffffff",
    arancio: "#ff9500",
    cielo: "#74c9ff",
    blu: "#2a2fff",
    lime: "#cbff3c",
    rosso: "#ff4f2e",
  };
  const K = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rgb(v)]));
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    dolce = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    caso = (k) => (k * 0.6180339 + 0.37) % 1;

  /* ---------- foto e loghi ---------- */
  document.body.classList.toggle("bn", D.fotoInBiancoENero !== false);
  const foto = {};
  function carica(id, file, dove, intera) {
    if (!file) return;
    const m = new Image();
    m.className = "foto" + (intera ? " intera" : "");
    m.alt = "";
    m.onload = () => {
      dove.append(m);
      foto[id] = m;
      aggiornaFoto();
    };
    m.onerror = () =>
      console.warn("Immagine non trovata: " + file + " (controlla nome, maiuscole ed estensione in dati.js)");
    m.src = file;
  }

  /* ---------- forme ---------- */
  /* o = dove scrivere, k = pezzo, poi centro, larghezza, altezza, angolo, raggio degli angoli, colore */
  const nuovo = () => ({
    x: new Float32Array(N),
    y: new Float32Array(N),
    w: new Float32Array(N),
    h: new Float32Array(N),
    a: new Float32Array(N),
    r: new Float32Array(N),
    c: new Float32Array(N * 3),
  });
  const metti = (o, k, x, y, w, h, a, r, c) => {
    o.x[k] = x;
    o.y[k] = y;
    o.w[k] = w;
    o.h[k] = h;
    o.a[k] = a;
    o.r[k] = r;
    o.c[k * 3] = c[0];
    o.c[k * 3 + 1] = c[1];
    o.c[k * 3 + 2] = c[2];
  };
  let memoria = {};
  /* trasforma un disegno (una scritta, una stella) in al massimo 400 celle */
  function celle(chiave, R, disegna) {
    const id = chiave + "|" + (R.w | 0) + "x" + (R.h | 0);
    if (memoria[id]) return memoria[id];
    const s = Math.min(1, 420 / Math.max(R.w, R.h)),
      w = Math.max(8, (R.w * s) | 0),
      h = Math.max(8, (R.h * s) | 0),
      c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#000";
    disegna(x, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const prova = (p) => {
      const v = [],
        q = p * 0.27;
      for (let Y = p / 2; Y < h; Y += p)
        for (let X = p / 2; X < w; X += p) {
          let n = 0;
          for (const [i, j] of [
            [0, 0],
            [-q, -q],
            [q, -q],
            [-q, q],
            [q, q],
          ])
            if (d[((Math.min(h - 1, Y + j) | 0) * w + (Math.min(w - 1, X + i) | 0)) * 4 + 3] > 128) n++;
          if (n > 2) v.push([X / s, Y / s]);
        }
      return v;
    };
    let p = 30,
      v = prova(p);
    while (p > 1.5) {
      const n = prova(p * 0.975);
      if (n.length > N) break;
      p *= 0.975;
      v = n;
    }
    return (memoria[id] = { v, p: p / s });
  }
  const scritta = (testo, col) => (o, R, t) => {
    const righe = testo.split("\n"),
      g = celle(testo, R, (x, w, h) => {
        let f = (h / righe.length) * 1.32;
        const largo = (q) => [...q].reduce((s, c) => s + x.measureText(c).width + f * 0.045, -f * 0.045),
          carattere = () => (x.font = `900 ${f}px Figtree`);
        carattere();
        f *= Math.min(1, (w * 0.99) / Math.max(...righe.map(largo)));
        carattere();
        const H = f * 0.72,
          G = f * 0.16,
          T = (h - (H * righe.length + G * (righe.length - 1))) / 2;
        righe.forEach((q, n) => {
          let X = (w - largo(q)) / 2;
          for (const c of q) {
            x.fillText(c, X, T + H + (H + G) * n);
            X += x.measureText(c).width + f * 0.045;
          }
        });
      });
    for (let k = 0; k < N; k++) {
      const [x, y] = g.v[k % g.v.length] || [0, 0],
        b = 1 + Math.sin(t * 2.2 - x * 0.018 - y * 0.01) * 0.05;
      metti(
        o,
        k,
        R.x + x,
        R.y + y,
        g.p * 0.9 * b,
        g.p * 0.9 * b,
        0,
        g.p * 0.2,
        typeof col == "function" ? col(x / R.w, y / R.h, k) : col,
      );
    }
  };
  const F = {
    raggi(o, R, t) {
      const n = [34, 46, 60, 74, 86, 100],
        M = Math.min(R.h * 0.52, R.w * 0.72),
        c = [K.arancio, K.bianco, K.cielo, K.rosso, K.lime, K.blu];
      let k = 0;
      n.forEach((q, j) => {
        const r = M * (0.52 + j * 0.094),
          v = (j % 2 ? -1 : 1) * t * (0.16 - j * 0.012);
        for (let i = 0; i < q; i++, k++) {
          const a = (i / q) * TAU + v,
            p = 0.62 + 0.38 * Math.sin(a * 3 + t * 1.4 + j);
          metti(
            o,
            k,
            R.x + R.w / 2 + Math.cos(a) * r,
            R.y + R.h / 2 + Math.sin(a) * r,
            M * 0.088 * p,
            ((TAU * r) / q) * 0.6,
            a,
            3,
            c[j],
          );
        }
      });
    },
    campo(o, R, t) {
      const H = Math.min(R.h * 0.96, R.w * 1.42),
        W = H * 0.66,
        X = R.x + (R.w - W) / 2,
        Y = R.y + (R.h - H) / 2,
        T = [];
      const seg = (a, b, c, d) =>
          T.push([Math.hypot(c - a, d - b), (q) => [a + (c - a) * q, b + (d - b) * q, Math.atan2(d - b, c - a)]]),
        arc = (x, y, r, a, b) =>
          T.push([
            Math.abs(b - a) * r,
            (q) => {
              const s = a + (b - a) * q;
              return [x + Math.cos(s) * r, y + Math.sin(s) * r, s + Math.PI / 2];
            },
          ]);
      seg(X, Y, X + W, Y);
      seg(X + W, Y, X + W, Y + H);
      seg(X + W, Y + H, X, Y + H);
      seg(X, Y + H, X, Y);
      seg(X, Y + H / 2, X + W, Y + H / 2);
      arc(X + W / 2, Y + H / 2, W * 0.17, 0, TAU);
      for (const [y, s] of [
        [Y, 1],
        [Y + H, -1],
      ]) {
        seg(X + W * 0.2, y, X + W * 0.2, y + s * H * 0.15);
        seg(X + W * 0.2, y + s * H * 0.15, X + W * 0.8, y + s * H * 0.15);
        seg(X + W * 0.8, y + s * H * 0.15, X + W * 0.8, y);
        arc(X + W / 2, y + s * H * 0.15, W * 0.13, 0, s * Math.PI);
      }
      const L = T.reduce((s, q) => s + q[0], 0),
        P = L / N;
      let j = 0,
        b = 0;
      for (let k = 0; k < N; k++) {
        const s = (k + 0.5) * P;
        while (j < T.length - 1 && s > b + T[j][0]) b += T[j++][0];
        const [x, y, a] = T[j][1](lim((s - b) / T[j][0])),
          z = Math.sin(t * 2 - k * 0.047) > 0.93;
        metti(o, k, x, y, P * 0.8, z ? 9 : 5.5, a, 2.5, z ? K.bianco : K.nero);
      }
    },
    girasole(o, R, t) {
      const M = Math.min(R.w, R.h) * 0.49;
      for (let k = 0; k < N; k++) {
        const q = Math.sqrt((k + 0.5) / N),
          a = k * ORO + t * 0.1,
          s = M * 0.036 * (1 + q * 1.2) * (1 + 0.22 * Math.sin(t * 1.8 - q * 9));
        metti(
          o,
          k,
          R.x + R.w / 2 + Math.cos(a) * q * M,
          R.y + R.h / 2 + Math.sin(a) * q * M,
          s * 1.5,
          s,
          a,
          s,
          k % 8 < 3 ? K.bianco : K.nero,
        );
      }
    },
    gruppi: (n) => (o, R, t) => {
      let c = 1,
        m = 0;
      for (let q = 1; q <= n; q++) {
        const s = Math.min(R.w / q, R.h / Math.ceil(n / q));
        if (s > m) {
          m = s;
          c = q;
        }
      }
      const righe = Math.ceil(n / c),
        per = Math.max(1, Math.floor(N / n)),
        G = m * 0.4,
        X = R.x + (R.w - m * c) / 2,
        Y = R.y + (R.h - m * righe) / 2;
      for (let k = 0; k < N; k++) {
        const g = k % n,
          j = Math.floor(k / n),
          r = Math.floor(g / c),
          inR = r == righe - 1 ? n - c * (righe - 1) : c,
          q = per < 2 ? 0 : Math.sqrt(j / (per + 1)),
          a = j * ORO + t * (g % 2 ? 0.5 : -0.5),
          s = per < 2 ? m * 0.72 : ((m * 0.7) / Math.sqrt(per + 1)) * 0.98;
        metti(
          o,
          k,
          X + ((g % c) + 0.5 + (c - inR) / 2) * m + Math.cos(a) * q * G,
          Y + (r + 0.5) * m + Math.sin(a) * q * G,
          s,
          s,
          0,
          s,
          g % 5 == 2 ? K.lime : g % 5 == 4 ? K.arancio : K.bianco,
        );
      }
    },
    folla(o, R, t) {
      let c = 20;
      for (const q of [16, 20, 25]) if (Math.abs(R.w / q - R.h / (N / q)) < Math.abs(R.w / c - R.h / (N / c))) c = q;
      const r = N / c,
        W = R.w / c,
        H = R.h / r,
        s = Math.min(W, H) * 0.8,
        luce = [116, 175, 255];
      for (let k = 0; k < N; k++) {
        const X = k % c,
          Y = (k / c) | 0,
          o1 = Math.max(0, Math.sin(t * 2.4 - X * 0.42 + Y * 0.05)) ** 6,
          l =
            Math.max(0, Math.sin(t * 3.1 + (X < c / 2 ? 0 : Math.PI))) ** 3 * Math.exp(-Math.min(X, c - 1 - X) * 0.22),
          b = K.bianco;
        metti(
          o,
          k,
          R.x + (X + 0.5) * W,
          R.y + (Y + 0.5) * H - o1 * H * 0.55,
          s * (1 - 0.12 * o1),
          s * (1 + 0.45 * o1),
          0,
          s,
          k % 23 == 7 ? K.arancio : [mix(b[0], luce[0] - 80, l), mix(b[1], luce[1] - 90, l), 255],
        );
      }
    },
    muro(o, R, t) {
      const r = Math.max(10, Math.round(Math.sqrt(((N * R.h) / R.w) * 2.3))),
        c = Math.ceil(N / r),
        W = R.w / c,
        H = R.h / r;
      for (let k = 0; k < N; k++) {
        const Y = (k / c) | 0,
          X = k % c,
          s = (Y % 2 ? 0.25 : -0.25) * W,
          on = Math.sin(t * 1.3 + X * 0.7 + Y * 1.9) > 0.86;
        metti(
          o,
          k,
          R.x + (X + 0.5) * W + s * 0.45,
          R.y + (Y + 0.5) * H,
          W * 0.9,
          H * 0.8,
          0,
          3,
          on ? K.bianco : K.nero,
        );
      }
    },
    bersaglio(o, R, t) {
      const M = Math.min(R.w, R.h) * 0.5,
        A = 8,
        q = N / A;
      for (let k = 0; k < N; k++) {
        const j = (k / q) | 0,
          f = (j / A + 1 - ((t * 0.11) % 1)) % 1,
          r = M * (0.06 + f * 0.94),
          a = ((k % q) / q) * TAU + j * 0.4;
        metti(
          o,
          k,
          R.x + R.w / 2 + Math.cos(a) * r,
          R.y + R.h / 2 + Math.sin(a) * r,
          M * 0.075 * lim(f * 5) * lim((1 - f) * 9),
          ((TAU * r) / q) * 1.06,
          a,
          0,
          j % 2 ? K.nero : K.bianco,
        );
      }
    },
    stella(o, R, t) {
      const g = celle("stella", R, (x, w, h) => {
        const M = Math.min(w, h) * 0.52;
        x.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? M * 0.45 : M,
            a = (i * Math.PI) / 5 - Math.PI / 2;
          x.lineTo(w / 2 + Math.cos(a) * r, h * 0.53 + Math.sin(a) * r);
        }
        x.fill();
      });
      for (let k = 0; k < N; k++) {
        const [x, y] = g.v[k % g.v.length],
          d = Math.hypot(x - R.w / 2, y - R.h * 0.53),
          l = Math.sin(d * 0.05 - t * 3);
        metti(
          o,
          k,
          R.x + x,
          R.y + y,
          g.p * (0.8 + 0.16 * l),
          g.p * (0.8 + 0.16 * l),
          0,
          g.p,
          l > 0.55 ? K.bianco : K.nero,
        );
      }
    },
    /* 2003: la scritta non regge */
    crollo(o, R, t, ts) {
      F._03(o, R, t);
      const g = ts % 6.5,
        giu = R.y + R.h;
      for (let k = 0; k < N; k++) {
        const via = lim((g - 1.3 - caso(k) * 1.3) / 0.75),
          su = lim((g - 5.3 - caso(k) * 0.3) / 0.8),
          f = via * via * (1 - dolce(su)),
          m = giu - 4 - caso(k * 3) * R.h * 0.07;
        o.y[k] = mix(o.y[k], m, f);
        o.x[k] += (caso(k * 7) - 0.5) * 36 * f;
        o.a[k] = (caso(k * 5) - 0.5) * 5 * f;
      }
    },
    _03: scritta("2003", K.nero),
    rete(o, R, t) {
      const c = 25,
        r = 16,
        W = R.w / c,
        H = R.h / r;
      for (let k = 0; k < N; k++)
        metti(o, k, R.x + ((k % c) + 0.5) * W, R.y + (((k / c) | 0) + 0.5) * H, 4.5, 4.5, 0, 3, [150, 150, 160]);
    },
    sfera: (tipo) => (o, R, t) => {
      const M = Math.min(R.w, R.h) * 0.47,
        b = Math.abs(Math.sin(t * 1.7)) * R.h * 0.0,
        ya = t * 0.7 + (mano.x - innerWidth / 2) * 0.002,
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
            if (v[0] * x + v[1] * y + v[2] * z > 0.945) {
              c = K.nero;
              break;
            }
        } else if (tipo == "basket")
          c =
            Math.abs(x) < 0.1 || Math.abs(y) < 0.075 || Math.abs(Math.abs(z) - 0.62 - 0.25 * y * y) < 0.09
              ? K.bianco
              : K.nero;
        else c = (((Math.atan2(z, x) / TAU) * 6 + Math.sin(y * 2.2) * 1.3 + 12) | 0) % 2 ? K.nero : K.bianco;
        const s = M * 0.168 * (0.45 + 0.55 * Z) * (Z > -0.1 ? 1 : 0);
        metti(o, k, R.x + R.w / 2 + X * M, R.y + R.h / 2 + Y * M - b, s, s, 0, s, c);
      }
    },
    tanti(o, R, t) {
      const n = 8,
        per = N / n;
      for (let k = 0; k < N; k++) {
        const g = k % n,
          j = (k / n) | 0,
          M = Math.min(R.w, R.h) * (0.13 + 0.05 * caso(g + 2)),
          X = R.x + M + (R.w - 2 * M) * ((g % 4) / 3),
          q = (t * 0.55 + caso(g * 3)) % 1,
          Y = R.y + R.h - M - (R.h - 2 * M) * 4 * q * (1 - q) * (0.55 + 0.45 * caso(g + 5)),
          r = Math.sqrt((j + 0.5) / per),
          a = j * ORO + t * (1 + caso(g));
        const s = M * 0.27;
        metti(
          o,
          k,
          X + Math.cos(a) * r * M * 0.9,
          Y + Math.sin(a) * r * M * 0.9,
          s,
          s,
          0,
          s,
          (g % 2 ? r < 0.45 : r > 0.72) ? K.nero : g % 3 ? K.bianco : K.blu,
        );
      }
    },
    mozzate(o, R, t, ts) {
      const n = 115;
      let c = 1,
        m = 0;
      for (let q = 5; q <= 23; q++) {
        const s = Math.min(R.w / q, R.h / Math.ceil(n / q));
        if (s > m) {
          m = s;
          c = q;
        }
      }
      const r = Math.ceil(n / c),
        X = R.x,
        Y = R.y + (R.h - m * r) / 2;
      for (let k = 0; k < N; k++) {
        const g = k % n,
          q = lim((ts - 0.25 - g * 0.009) / 0.3),
          z = g ? m * 0.86 * q : m * (0.9 + 0.08 * Math.sin(t * 4));
        metti(o, k, X + ((g % c) + 0.5) * m, Y + (((g / c) | 0) + 0.5) * m, z, z, 0, m * 0.16, g ? K.nero : K.rosso);
      }
    },
    anelli(o, R, t) {
      const r = Math.min(R.h * 0.4, R.w * 0.27),
        d = r * 0.72,
        q = N / 2 / 5;
      for (let k = 0; k < N; k++) {
        const u = k % 2,
          j = (k >> 1) % 5,
          i = (k / 10) | 0,
          a = (i / q) * TAU + (u ? -1 : 1) * t * 0.3 + j * 0.03,
          e = r * (0.72 + j * 0.13),
          x = R.x + R.w / 2 + (u ? d : -d) + Math.cos(a) * e,
          y = R.y + R.h / 2 + Math.sin(a) * e;
        metti(o, k, x, y, r * 0.1, ((TAU * e) / q) * 0.78, a, 3, u ? K.arancio : K.bianco);
      }
    },
    logo(o, R, t, ts) {
      const L = PIXEL,
        m = Math.min(R.w / L.colonne, R.h / L.righe),
        X = R.x + (R.w - m * L.colonne) / 2,
        Y = R.y + (R.h - m * L.righe) / 2;
      for (let k = 0; k < N; k++) {
        const v = L.v[k];
        if (!v) {
          metti(o, k, R.x + R.w / 2, R.y + R.h / 2, 0, 0, 0, 0, K.nero);
          continue;
        }
        const tr = ts > 1.8 ? (ts - 1.8) * 1.6 : 0;
        metti(
          o,
          k,
          X + (v[0] + 0.5) * m + Math.sin(t * 31 + k) * tr,
          Y + (v[1] + 0.5) * m + Math.cos(t * 27 + k * 2) * tr,
          m * 0.96,
          m * 0.96,
          0,
          m * 0.12,
          v[2],
        );
      }
    },
    cornice(o, R, t) {
      const col = o.testo || K.nero,
        P = 2 * (R.w + R.h),
        q = N / 2,
        pa = P / q;
      for (let k = 0; k < N; k++) {
        const l = k % 2;
        let s = (((k >> 1) / q + (l ? -1 : 1) * t * 0.006 + 9) % 1) * P,
          x,
          y,
          a = 0;
        const e = l ? 1 : 9;
        if (s < R.w) {
          x = R.x + s;
          y = R.y + e;
        } else if (s < R.w + R.h) {
          x = R.x + R.w - e;
          y = R.y + s - R.w;
          a = Math.PI / 2;
        } else if (s < 2 * R.w + R.h) {
          x = R.x + R.w - (s - R.w - R.h);
          y = R.y + R.h - e;
        } else {
          x = R.x + e;
          y = R.y + R.h - (s - 2 * R.w - R.h);
          a = Math.PI / 2;
        }
        metti(o, k, x, y, pa * 0.62, 4, a, 2, col);
      }
    },
    cerchio(o, R, t) {
      const b = $("d23").getBoundingClientRect(),
        X = b.x + b.width / 2,
        Y = b.y + b.height / 2,
        r = Math.max(b.width, 46) * 0.56;
      for (let k = 0; k < N; k++) {
        const a = (k / N) * TAU * 2 - 1,
          e = r * (1 + (k / N - 0.5) * 0.2);
        metti(
          o,
          k,
          X + Math.cos(a) * e * 1.12 + 2 * Math.sin(t * 2 + a),
          Y + Math.sin(a) * e * 0.92,
          5.5,
          ((TAU * e) / N) * 3.2,
          a,
          2,
          K.rosso,
        );
      }
    },
    spirale(o, R, t) {
      const M = Math.min(R.h * 0.52, R.w * 0.62),
        c = [K.nero, K.bianco, K.nero, K.rosso, K.nero, K.bianco, K.nero, K.blu];
      for (let k = 0; k < N; k++) {
        const g = k % 8,
          q = ((k / 8) | 0) / 50,
          f = (q + t * 0.03) % 1,
          r = M * (0.05 + f * 0.95),
          a = (g / 8) * TAU + f * 3.6 + t * 0.16;
        metti(
          o,
          k,
          R.x + R.w / 2 + Math.cos(a) * r,
          R.y + R.h / 2 + Math.sin(a) * r,
          M * 0.13 * (0.3 + f) * lim((1 - f) * 8),
          M * 0.075 * (0.25 + f) * lim(f * 8),
          a + 1.05,
          99,
          c[g],
        );
      }
    },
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

  /* ---------- pagine: colore di fondo, colore del testo, forme ---------- */
  const st = (f, id) => ({ f, foto: id });
  const G = +D.gol || 0;
  const P = [
    ["cover", "nero", "bianco", [st(F.raggi)]],
    ["luoghi", "cielo", "nero", [st(F.campo, "campetto"), st(F.girasole, "parco")]],
    ["momenti", "arancio", "nero", [st(scritta("13", K.nero), "momento1"), st(scritta("19", K.nero), "momento2")]],
    [
      "numeri",
      "blu",
      "bianco",
      [
        st(F.gruppi(14)),
        st(F.gruppi(36)),
        st(F.gruppi(84)),
        st(G ? F.gruppi(Math.min(400, G)) : scritta("?", K.bianco)),
      ],
    ],
    [
      "vince",
      "lime",
      "nero",
      [
        st(
          scritta("20\n08", (x, y, k) => (k % 17 == 3 ? K.blu : K.nero)),
          "leva2008",
        ),
      ],
    ],
    ["gente", "nero", "bianco", [st(F.folla, "pubblico")]],
    ["premi", "cielo", "nero", [st(F.muro, "portiere"), st(F.bersaglio, "marcatore"), st(F.stella, "giocatore")]],
    [
      "flop",
      "rosso",
      "nero",
      [
        st(F.crollo, "leva2003"),
        st(
          scritta("2007\n2004", (x, y) => (y < 0.5 ? K.nero : K.bianco)),
          "sconfitta2004",
        ),
        st(
          scritta("12-1", (x) => (x < 0.74 ? K.nero : K.bianco)),
          "dodiciauno",
        ),
      ],
    ],
    ["rigori", "nero", "bianco", [st(F.rete), st(scritta("9-10", K.lime))]],
    ["unst", "arancio", "nero", [st(F.sfera("calcio")), st(F.sfera("basket")), st(F.sfera("volley")), st(F.tanti)]],
    ["views", "lime", "nero", [st(F.mozzate, "views")]],
    ["grazie", "blu", "bianco", [st(F.anelli)]],
    ["rebrand", "cielo", "nero", [st(F.logo), st(scritta("?", K.nero))]],
    ["cal", "bianco", "nero", [st(F.cornice), st(F.cerchio)]],
    ["fine", "arancio", "nero", [st(F.spirale)]],
  ].map(([id, bg, fg, stati]) => {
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
      s: 0,
      da: 0,
      t: [...el.querySelectorAll(".t")],
      art: el.querySelector(".art"),
    };
  });
  const pag = (id) => P.find((p) => p.id == id);
  /* se c'è la foto dei vincitori di Unstoppaball, diventa la prima scelta */
  if (D.foto?.unstoppaball) {
    const p = pag("unst");
    p.stati.unshift(st(F.tanti, "unstoppaball"));
    const b = document.createElement("button");
    b.textContent = "I vincitori";
    b.style.gridColumn = "1/-1";
    p.el.querySelector(".scelte").prepend(b);
  }
  for (const p of P) for (const s of p.stati) if (s.foto) carica(s.foto, D.foto?.[s.foto], p.art, s.foto == "views");
  const logo = (el, f) => {
    if (!f) return;
    const m = new Image();
    m.alt = "";
    m.onload = () => {
      el.append(m);
      el.classList.add("si");
      misura();
    };
    m.onerror = () => console.warn("Logo non trovato: " + f);
    m.src = f;
  };
  document.querySelectorAll("[data-logo]").forEach((e) => logo(e, D.loghi?.[e.dataset.logo]));
  (D.sponsor || []).filter(Boolean).forEach((f) => {
    const e = document.createElement("i");
    $("sponsor").append(e);
    $("sponsor").classList.add("si");
    logo(e, f);
  });
  function aggiornaFoto() {
    for (const p of P) p.stati.forEach((s, n) => foto[s.foto]?.classList.toggle("si", n == p.s));
  }

  /* ---------- motore ---------- */
  let i = 0,
    verso = null,
    p = 0,
    origine = [0, 0],
    ora = 0,
    prima = 0,
    anim = null,
    L = innerWidth,
    A = innerHeight,
    dpr = 1;
  const X1 = nuovo(),
    X2 = nuovo(),
    VIVO = nuovo(),
    FOTO0 = nuovo(),
    sx = new Float32Array(N),
    sy = new Float32Array(N),
    vx = new Float32Array(N),
    vy = new Float32Array(N);
  const mano = { x: innerWidth / 2, y: -999, giu: false, on: false };
  function misura() {
    L = innerWidth;
    A = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    tela.width = L * dpr;
    tela.height = A * dpr;
    for (const q of P) {
      const r = (q.id == "rigori" && q.s == 0 ? $("porta") : q.art).getBoundingClientRect();
      q.R =
        q.id == "rigori" && q.s == 0
          ? { x: r.x + 13, y: r.y + 13, w: r.width - 26, h: r.height - 13 }
          : { x: r.x, y: r.y, w: r.width, h: r.height };
    }
  }
  addEventListener("resize", () => {
    memoria = {};
    misura();
  });
  function forma(q, o) {
    const s = q.stati[q.s];
    o.testo = q.fg;
    (foto[s.foto] ? F.cornice : s.f)(o, q.R, calma ? 1 : ora, calma ? 1 : ora - q.da);
  }
  function fondi(a, b, t, o) {
    for (const c of ["x", "y", "w", "h", "a", "r"]) for (let k = 0; k < N; k++) o[c][k] = mix(a[c][k], b[c][k], t);
    for (let k = 0; k < N * 3; k++) o.c[k] = mix(a.c[k], b.c[k], t);
  }
  /* cambio di forma dentro la stessa pagina */
  let sotto = null;
  function stato(q, n, muto) {
    if (n == q.s && !muto) return;
    if (q == P[i] && !calma) {
      for (const c in FOTO0) if (c != "testo") FOTO0[c].set(VIVO[c]);
      sotto = { q, t: 0 };
    }
    q.s = n;
    q.da = ora;
    q.el.querySelectorAll(".scelte button").forEach((b, k) => {
      b.classList.toggle("si", k == n);
      b.setAttribute("aria-pressed", k == n);
    });
    q.el.querySelectorAll(".testi p").forEach((b, k) => b.classList.toggle("si", k == n));
    misura();
    aggiornaFoto();
  }
  function giro(n) {
    const dt = Math.min(0.04, (n - prima) / 1000 || 0);
    prima = n;
    ora += dt;
    if (anim) {
      anim.t += (dt * 1000) / anim.ms;
      p = mix(anim.da, anim.a, anim.a ? dolce(lim(anim.t)) : 1 - (1 - lim(anim.t)) ** 3);
      if (anim.t >= 1) {
        const f = anim.fine;
        anim = null;
        f();
      }
      testi();
    }
    const q = P[i];
    forma(q, X1);
    let base = X1;
    if (sotto) {
      sotto.t += dt / 0.75;
      if (sotto.q != q || sotto.t >= 1) sotto = null;
      else {
        const e = sotto.t;
        for (let k = 0; k < N; k++) {
          const f = dolce(lim(e * 1.35 - caso(k) * 0.35));
          for (const c of ["x", "y", "w", "h", "a", "r"]) X1[c][k] = mix(FOTO0[c][k], X1[c][k], f);
          for (let z = 0; z < 3; z++) X1.c[k * 3 + z] = mix(FOTO0.c[k * 3 + z], X1.c[k * 3 + z], f);
        }
      }
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.fillStyle = q.fondo;
    cx.fillRect(0, 0, L, A);
    if (verso !== null && p > 0) {
      const z = P[verso];
      forma(z, X2);
      const D1 = Math.hypot(Math.max(origine[0], L - origine[0]), Math.max(origine[1], A - origine[1])),
        r = 30 + D1 * Math.pow(p, 1.25) * 1.02;
      cx.fillStyle = z.fondo;
      cx.beginPath();
      cx.arc(origine[0], origine[1], r, 0, TAU);
      cx.fill();
      for (let k = 0; k < N; k++) {
        const d = Math.hypot(X1.x[k] - origine[0], X1.y[k] - origine[1]) / D1,
          f = dolce(lim(p * 1.45 - lim(d) * 0.45)),
          g = Math.sin(f * Math.PI),
          dx = X2.x[k] - X1.x[k],
          dy = X2.y[k] - X1.y[k];
        VIVO.x[k] = mix(X1.x[k], X2.x[k], f) - dy * 0.16 * g;
        VIVO.y[k] = mix(X1.y[k], X2.y[k], f) + dx * 0.16 * g;
        const s = 1 + g * 0.35;
        VIVO.w[k] = mix(X1.w[k], X2.w[k], f) * s;
        VIVO.h[k] = mix(X1.h[k], X2.h[k], f) * s;
        VIVO.a[k] = mix(X1.a[k] % TAU, X2.a[k] % TAU, f);
        VIVO.r[k] = mix(X1.r[k], X2.r[k], f);
        for (let z = 0; z < 3; z++) VIVO.c[k * 3 + z] = mix(X1.c[k * 3 + z], X2.c[k * 3 + z], lim((f - 0.4) * 6));
      }
    } else for (const c in VIVO) if (c != "testo") VIVO[c].set(base[c]);
    /* i pezzi scappano dal dito e tornano al loro posto */
    const RG = mano.giu ? 92 : 66;
    for (let k = 0; k < N; k++) {
      if (mano.on) {
        const dx = VIVO.x[k] + sx[k] - mano.x,
          dy = VIVO.y[k] + sy[k] - mano.y,
          d = Math.hypot(dx, dy);
        if (d < RG) {
          const f = ((1 - d / RG) * 2600 * dt) / (d || 1);
          vx[k] += dx * f;
          vy[k] += dy * f;
        }
      }
      vx[k] = (vx[k] - sx[k] * 120 * dt) * Math.exp(-7 * dt);
      vy[k] = (vy[k] - sy[k] * 120 * dt) * Math.exp(-7 * dt);
      sx[k] += vx[k] * dt;
      sy[k] += vy[k] * dt;
      const w = VIVO.w[k],
        h = VIVO.h[k];
      if (w < 0.4 || h < 0.4) continue;
      const x = VIVO.x[k] + sx[k],
        y = VIVO.y[k] + sy[k];
      cx.fillStyle = `rgb(${VIVO.c[k * 3] | 0},${VIVO.c[k * 3 + 1] | 0},${VIVO.c[k * 3 + 2] | 0})`;
      const r = Math.min(VIVO.r[k], w / 2, h / 2);
      if (r >= w / 2 - 0.3 && Math.abs(w - h) < 0.5) {
        cx.beginPath();
        cx.arc(x, y, w / 2, 0, TAU);
        cx.fill();
      } else {
        const a = VIVO.a[k] + sx[k] * 0.02;
        cx.save();
        cx.translate(x, y);
        if (a) cx.rotate(a);
        cx.beginPath();
        if (r > 0.5 && cx.roundRect) cx.roundRect(-w / 2, -h / 2, w, h, r);
        else cx.rect(-w / 2, -h / 2, w, h);
        cx.fill();
        cx.restore();
      }
    }
    passo[q.id]?.(dt);
    requestAnimationFrame(giro);
  }
  function urto(x, y, f = 900) {
    for (let k = 0; k < N; k++) {
      const dx = VIVO.x[k] - x,
        dy = VIVO.y[k] - y,
        d = Math.hypot(dx, dy) || 1,
        e = f * Math.exp(-d / 110);
      vx[k] += (dx / d) * e;
      vy[k] += (dy / d) * e;
    }
  }
  /* le scritte seguono il passaggio: prima escono, poi entrano le nuove */
  function testi() {
    const metti = (q, o, y) =>
      q.t.forEach((e, k) => {
        const v = o(k);
        e.style.opacity = v;
        e.style.transform = v >= 1 && e.id != "logo" ? "" : `translateY(${y(k)}px)`;
      });
    metti(
      P[i],
      () => (verso === null ? 1 : lim(1 - p * 3.4)),
      (k) => -p * (70 + k * 26),
    );
    if (verso !== null)
      metti(
        P[verso],
        (k) => lim((p - 0.6 - k * 0.05) * 4.2),
        (k) => (1 - lim((p - 0.55 - k * 0.05) * 2.8)) * 46,
      );
    const c = verso !== null && p > 0.5 ? verso : i;
    $("barra").style.setProperty("--testo", P[c].testo);
    [...$("tacche").children].forEach((e, k) => e.classList.toggle("si", k <= c));
  }

  /* ---------- passaggio da una pagina all'altra ---------- */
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
    verso = n;
    origine = [x, y];
    const q = P[n];
    q.da = ora;
    arrivo[q.id]?.();
    q.el.classList.add("viva");
    if (n > i) freccia.classList.add("via");
  }
  function arriva() {
    i = verso;
    verso = null;
    p = 0;
    vesti();
    testi();
    dopo[P[i].id]?.();
  }
  function torna() {
    verso = null;
    p = 0;
    vesti();
    testi();
  }
  function vai(d, x, y) {
    if (anim || i + d < 0 || i + d >= P.length) return;
    au();
    fx("via");
    if (verso === null) apri(i + d, x ?? L / 2, y ?? A * 0.7);
    anim = { da: p, a: 1, t: 0, ms: calma ? 1 : Math.max(320, 1050 * (1 - p)), fine: arriva };
  }
  const centro = (e) => {
    const r = e.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  let g = null;
  palco.parentElement.addEventListener("pointerdown", (e) => {
    mano.x = e.clientX;
    mano.y = e.clientY;
    mano.on = mano.giu = true;
    if (anim || !e.isPrimary || e.target.closest("button")) return;
    if (e.target.closest("[data-gioco]")) {
      tiro(e);
      return;
    }
    g = { x: e.clientX, y: e.clientY, t: performance.now(), d: 0, l: 0 };
  });
  addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    mano.x = e.clientX;
    mano.y = e.clientY;
    mano.on = true;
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
    const l = (g.o ? dy : dx) * -g.d;
    g.l = l;
    origine = [e.clientX, e.clientY];
    p = lim(l / (Math.min(palco.clientWidth, A) * 0.95), 0, 0.96);
    testi();
  });
  addEventListener("pointerup", (e) => {
    mano.giu = false;
    if (e.pointerType != "mouse") mano.on = false;
    if (!g) return;
    const q = g,
      ms = performance.now() - g.t;
    g = null;
    if (!q.d) {
      if (ms < 450) {
        urto(e.clientX, e.clientY);
        fx("tocco");
        navigator.vibrate?.(8);
      }
      return;
    }
    if (p > 0.24 || (q.l / ms > 0.4 && q.l > 24)) vai(q.d);
    else anim = { da: p, a: 0, t: 0, ms: 260, fine: torna };
  });
  addEventListener("pointercancel", () => {
    mano.on = mano.giu = false;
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
    for (const q of P) if (q.stati.length > 1) stato(q, 0, true);
    azzera();
    $("caltesto").textContent = invitoCal;
    verso = null;
    apri(0, ...centro($("rivedi")));
    fx("via");
    anim = { da: 0, a: 1, t: 0, ms: calma ? 1 : 1100, fine: arriva };
  };
  document.querySelectorAll("[data-scelte]").forEach((d) => {
    const q = pag(d.closest(".s").id);
    [...d.children].forEach((b, n) => {
      b.onclick = () => {
        stato(q, n);
        q.fermo = true;
        fx("tocco");
      };
    });
  });

  /* ---------- cose che succedono arrivando su una pagina ---------- */
  const conta = (el, da, a, ms, suf) => {
    if (calma) return;
    const t0 = performance.now(),
      f = (n) => {
        const k = lim((n - t0) / ms);
        el.textContent = num(mix(da, a, 1 - (1 - k) ** 3)) + (k == 1 ? suf : "");
        if (k < 1) requestAnimationFrame(f);
      };
    f(t0);
  };
  const arrivo = {
    gente: () => conta($("quanti"), 0, 400, 1500, "+"),
    views: () => conta($("milione"), 8684, 1e6, 2000, "+"),
    rebrand: () => {
      $("vecchio").classList.remove("via");
      stato(pag("rebrand"), 0, true);
    },
  };
  const dopo = {
    rebrand: () => {
      pag("rebrand").da = ora;
    },
  };
  /* le pagine con più scelte scorrono da sole finché nessuno tocca */
  const passo = {};
  for (const id of ["luoghi", "momenti", "numeri", "premi", "flop", "unst"])
    passo[id] = () => {
      const q = pag(id);
      if (!q.fermo && verso === null && !calma && ora - q.da > (id == "flop" ? 5 : 3.8))
        stato(q, (q.s + 1) % q.stati.length);
    };
  passo.rebrand = () => {
    const q = pag("rebrand");
    if (q.s == 0 && verso === null && ora - q.da > 1.6) $("vecchio").classList.add("via");
    if (q.s == 0 && verso === null && ora - q.da > 3.4) {
      stato(q, 1);
      fx("via");
    }
  };
  if (G) $("gol").textContent = num(G);

  /* ---------- rigori ---------- */
  const porta = $("porta"),
    portiere = $("portiere"),
    palla = $("palla"),
    invito = "Scorri verso la porta per tirare, oppure tocca il punto dove vuoi mandarla.";
  let tiri = 0,
    gol = 0,
    via = false,
    Q = [];
  const esiti = () =>
    ($("esiti").innerHTML = Array.from({ length: 5 }, (_, k) => `<i class="${Q[k] || ""}"></i>`).join(""));
  const posa = () => {
    palla.style.transform = "";
    portiere.style.transform = "";
  };
  function azzera() {
    tiri = gol = 0;
    via = false;
    Q = [];
    posa();
    esiti();
    $("esiti").hidden = false;
    $("esiti").style.display = "";
    $("riprova").hidden = true;
    $("rtitolo").textContent = "Cinque rigori contro Poletto";
    $("rtesto").textContent = invito;
    $("rigori").classList.remove("finita");
    stato(pag("rigori"), 0, true);
  }
  $("riprova").onclick = () => {
    azzera();
    fx("tocco");
  };
  function tiro(e) {
    if (via || tiri >= 5) return;
    const x0 = e.clientX,
      y0 = e.clientY;
    addEventListener(
      "pointerup",
      (u) => {
        if (via) return;
        const r = porta.getBoundingClientRect(),
          [bx, by] = centro(palla),
          dx = u.clientX - x0,
          dy = u.clientY - y0;
        let x, y;
        if (dy < -24) {
          const l = lim(Math.hypot(dx, dy) / (A * 0.32));
          y = r.y + r.height * (0.82 - 0.62 * l);
          x = bx + (dx / -dy) * (by - y);
        } else if (y0 < r.bottom + 10) {
          x = x0;
          y = lim(y0, r.y + 24, r.bottom - 20);
        } else {
          $("rtesto").textContent = invito;
          return;
        }
        via = true;
        tiri++;
        fx("calcio");
        const W = r.width,
          fuori = x < r.x + 14 || x > r.right - 14,
          xx = lim(x, r.x - 30, r.right + 30),
          kx =
            Math.random() < 0.42
              ? lim(x + (Math.random() - 0.5) * W * 0.12, r.x + W * 0.16, r.right - W * 0.16)
              : r.x + W * [0.17, 0.33, 0.5, 0.67, 0.83][(Math.random() * 5) | 0],
          para = !fuori && Math.abs(kx - x) < W * 0.17;
        palla.style.transform = `translate(${xx - bx}px,${y - by}px) scale(.62) rotate(300deg)`;
        portiere.style.transform = `translate(${kx - r.x - W / 2}px,${para ? lim(y - (r.bottom - r.height * 0.26), -r.height * 0.5, 0) : -r.height * 0.1}px) rotate(${((kx - r.x - W / 2) / W) * 34}deg)`;
        setTimeout(() => {
          const ok = !para && !fuori;
          if (ok) {
            gol++;
            urto(xx, y, 1500);
          }
          Q.push(ok ? "g" : "x");
          esiti();
          fx(ok ? "gol" : "no");
          navigator.vibrate?.(ok ? [20, 40, 20] : 30);
          $("rtesto").textContent = ok
            ? ["Gol. Poletto finge di niente.", "Dentro, senza discussioni.", "Gol, e pure bello."][tiri % 3]
            : fuori
              ? "Fuori. Il pallone lo vai a prendere tu."
              : ["Parata. Se lo aspettava.", "Presa. Non è miglior portiere per caso.", "Niente da fare, c’era già."][
                  tiri % 3
                ];
          setTimeout(() => {
            if (tiri < 5) {
              posa();
              via = false;
              return;
            }
            $("rtitolo").textContent = `${gol} su 5`;
            $("rtesto").textContent =
              (gol >= 3
                ? "Niente male: potresti giocare in una di queste due squadre."
                : gol
                  ? "Pochini: in questa partita hanno fatto meglio di te."
                  : "Nemmeno uno: in questa partita hanno fatto decisamente meglio.") +
              " 2006 contro 1998, finita 9 a 10 ai calci di rigore.";
            $("rigori").classList.add("finita");
            $("esiti").style.display = "none";
            $("riprova").hidden = false;
            stato(pag("rigori"), 1);
            fx("via");
          }, 950);
        }, 380);
      },
      { once: true },
    );
  }
  azzera();

  /* ---------- calendario: maggio 2027 comincia di sabato ---------- */
  const invitoCal = $("caltesto").textContent;
  $("giorni").innerHTML =
    ["L", "M", "M", "G", "V", "S", "D"].map((d) => `<span>${d}</span>`).join("") +
    "<i></i>".repeat(5) +
    Array.from({ length: 31 }, (_, k) =>
      k == 22 ? '<button id="d23" aria-label="23 maggio">23</button>' : `<div>${k + 1}</div>`,
    ).join("");
  const segna = () => {
    const q = pag("cal");
    if (q.s) return;
    stato(q, 1);
    fx("gol");
    $("caltesto").innerHTML =
      "<b>Domenica 23 maggio 2027</b>Inizia il Torneo delle Leve. Avete cinque mesi per scaldarvi.";
  };
  $("d23").onclick = segna;
  passo.cal = () => {
    if (verso === null && ora - pag("cal").da > 6) segna();
  };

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
      const f = soffio(n, 0.55, 0.32, 700);
      f.frequency.exponentialRampToValueAtTime(3600, n + 0.4);
      nota(130, n, 0.5, "sine", 0.22, 390);
    }
    if (k == "tocco") nota(420, n, 0.09, "sine", 0.25, 640);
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
  if (D.foto?.views)
    $("mozzate").textContent = "Mozzate ha 8.684 abitanti: è come averla raggiunta tutta 115 volte, zie comprese.";
  for (const q of P) if (q.stati.length > 1 && q.id != "rigori") stato(q, 0, true);
  document.fonts
    .load("900 100px Figtree")
    .catch(() => {})
    .then(() => {
      memoria = {};
      misura();
    });
  misura();
  vesti();
  testi();
  requestAnimationFrame(giro);
}
