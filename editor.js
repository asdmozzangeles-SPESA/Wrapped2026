{
  /* Editor del Wrapped. Tutto resta nel browser finché non si scarica contenuti.js. */
  const $ = (i) => document.getElementById(i),
    crea = (t, x = {}, ...figli) => {
      const e = document.createElement(t);
      for (const [k, v] of Object.entries(x)) {
        if (k == "testo") e.textContent = v;
        else if (k == "stile") Object.assign(e.style, v);
        else if (k.startsWith("on")) e[k] = v;
        else if (k == "class") e.className = v;
        else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
      }
      e.append(...figli.filter((f) => f != null));
      return e;
    },
    ICO = { su: "M6 15l6-6 6 6", giu: "M6 9l6 6 6-6", via: "M6 6l12 12M18 6 6 18", piu: "M12 5v14M5 12h14" },
    ico = (n) => {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
        p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      s.setAttribute("viewBox", "0 0 24 24");
      p.setAttribute("d", ICO[n]);
      s.append(p);
      return s;
    },
    copia = (v) =>
      Array.isArray(v)
        ? v.map(copia)
        : v && typeof v == "object"
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copia(x)]))
          : v,
    uguali = (a, b) => JSON.stringify({ ...a, salvato: 0 }) == JSON.stringify({ ...b, salvato: 0 }),
    nuovoId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    src = (v) => (typeof v == "string" ? v : v?.src || "");

  const COPPIE = [
    ["#000000", "#ffffff", "#ff9f0a"],
    ["#000000", "#ffffff", "#7abcd6"],
    ["#ff9f0a", "#000000", "#ffffff"],
    ["#ff9f0a", "#000000", "#000000"],
    ["#7abcd6", "#000000", "#ff9f0a"],
    ["#7abcd6", "#000000", "#ffffff"],
    ["#ffffff", "#000000", "#ff9f0a"],
    ["#ffffff", "#000000", "#7abcd6"],
    ["#e8231a", "#ffffff", "#000000"],
    ["#0b2a3a", "#7abcd6", "#ff9f0a"],
  ];

  /* ---------- contenuti ---------- */
  const vuoto = { versione: 1, pagine: [], impostazioni: {} },
    online = copia(window.CONTENUTI || vuoto),
    recuperati = window.recuperaDati(online, window.DATI);
  let C = copia(online),
    sel = C.pagine[0]?.id || "imp",
    prima = [],
    dopo = [],
    ultimo = { chiave: "", t: 0 };
  /* controlla un contenuto letto da un file: tiene solo le pagine che conosce */
  function pulisci(x) {
    if (!x || !Array.isArray(x.pagine)) return null;
    const c = copia(x),
      visti = new Set();
    c.pagine = c.pagine.filter((p) => p && MODELLI[p.tipo]);
    for (const p of c.pagine) {
      if (!/^[\w-]+$/.test(p.id || "") || visti.has(p.id)) p.id = nuovoId();
      visti.add(p.id);
      for (const k of MODELLI[p.tipo].campi) if (k.t == "lista" && !Array.isArray(p[k.k])) p[k.k] = [];
    }
    c.impostazioni = c.impostazioni && typeof c.impostazioni == "object" ? c.impostazioni : {};
    return c.pagine.length ? c : null;
  }

  /* ---------- bozza nel browser ---------- */
  const chiave = "bozza2:" + location.pathname,
    base = new Promise((si) => {
      try {
        const r = indexedDB.open("wrapped-editor", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("b");
        r.onsuccess = () => si(r.result);
        r.onerror = () => si(null);
      } catch (e) {
        si(null);
      }
    }),
    bozza = async (v) => {
      const d = await base;
      if (!d) return null;
      return new Promise((si) => {
        try {
          const t = d.transaction("b", v === undefined ? "readonly" : "readwrite"),
            s = t.objectStore("b"),
            r = v === undefined ? s.get(chiave) : v === null ? s.delete(chiave) : s.put(v, chiave);
          if (v === undefined) r.onsuccess = () => si(r.result);
          else t.oncomplete = () => si(true);
          r.onerror = t.onerror = t.onabort = () => si(null);
        } catch (e) {
          si(null);
        }
      });
    };
  let tBozza;
  const stato = (s) => ($("stato").textContent = s);
  function salvaBozza() {
    stato("Modifiche da salvare…");
    clearTimeout(tBozza);
    tBozza = setTimeout(
      async () =>
        stato(
          (await bozza({ C, quando: Date.now() }))
            ? "Bozza salvata in questo browser. Per metterla online premi Pubblica."
            : "Questo browser non conserva la bozza: scarica il file prima di chiudere.",
        ),
      500,
    );
  }

  /* ---------- modifiche, annulla e ripeti ---------- */
  function cambia(fn, { chiave = "", disegna = false } = {}) {
    const ora = Date.now();
    if (!chiave || chiave != ultimo.chiave || ora - ultimo.t > 1500) {
      prima.push({ C: copia(C), sel });
      if (prima.length > 60) prima.shift();
    }
    ultimo = { chiave, t: ora };
    dopo = [];
    fn();
    dopoCambio(disegna);
  }
  function dopoCambio(disegna) {
    elenco();
    if (disegna) modulo();
    salvaBozza();
    manda();
    $("annulla").disabled = !prima.length;
    $("ripeti").disabled = !dopo.length;
  }
  function torna(da, a) {
    if (!da.length) return;
    a.push({ C: copia(C), sel });
    ({ C, sel } = da.pop());
    ultimo = { chiave: "", t: 0 };
    dopoCambio(true);
  }
  $("annulla").onclick = () => torna(prima, dopo);
  $("ripeti").onclick = () => torna(dopo, prima);
  addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() != "z" || e.target.matches("input,textarea")) return;
    e.preventDefault();
    e.shiftKey ? torna(dopo, prima) : torna(prima, dopo);
  });

  /* ---------- elenco delle pagine ---------- */
  const pagina = () => C.pagine.find((p) => p.id == sel),
    unita = (p) => String(p.grande ?? "").replace(/\n/g, /^[\d\n]+$/.test(p.grande || "") ? "" : " "),
    titoloDi = (p) =>
      String(
        [p.titolo, p.riga1, unita(p), p.numero, p.luogo1, p.voci?.[0]?.cognome, p.testo].find((s) =>
          String(s ?? "").trim(),
        ) || "Senza titolo",
      )
        .replace(/\s+/g, " ")
        .slice(0, 60);
  function scegli(id, vista = true) {
    sel = id;
    elenco();
    modulo();
    manda(0);
    if (vista) vediamo("modulo");
  }
  function sposta(da, a) {
    if (a < 0 || a >= C.pagine.length || da == a) return;
    cambia(() => C.pagine.splice(a, 0, C.pagine.splice(da, 1)[0]));
  }
  let presa = null;
  function elenco() {
    const n = $("pagine"),
      y = n.scrollTop,
      attivo = document.activeElement?.dataset?.f;
    n.replaceChildren(
      crea(
        "div",
        { class: "voce imp" + (sel == "imp" ? " si" : ""), onclick: () => scegli("imp") },
        crea("span", { class: "cam", stile: { background: "#141416", color: "#fff" }, testo: "★" }),
        crea(
          "button",
          { class: "nome", "data-f": "imp" },
          crea("span", { testo: "Impostazioni" }),
          crea("small", { testo: "Logo, foto in bianco e nero, musica" }),
        ),
      ),
      crea("h2", { testo: `Pagine (${C.pagine.filter((p) => !p.nascosta).length})` }),
      ...C.pagine.map((p, k) => {
        const senzaFoto = p.tipo == "fasce" && p.soloFoto && !(p.voci || []).some((v) => src(v.foto)),
          v = crea(
            "div",
            {
              class: "voce" + (sel == p.id ? " si" : "") + (p.nascosta || senzaFoto ? " via" : ""),
              draggable: "true",
              onclick: () => scegli(p.id),
            },
            crea("span", { class: "cam", stile: { background: p.fondo, color: p.scritte }, testo: "Aa" }),
            crea(
              "button",
              { class: "nome", "data-f": p.id },
              crea("span", { testo: titoloDi(p) }),
              crea("small", {
                testo: p.nascosta ? "Nascosta" : senzaFoto ? "Mancano le foto: non compare" : MODELLI[p.tipo].nome,
              }),
            ),
            crea(
              "div",
              { class: "sposta" },
              ...[
                ["su", -1],
                ["giu", 1],
              ].map(([i, d]) =>
                crea(
                  "button",
                  {
                    "aria-label": (d < 0 ? "Sposta su: " : "Sposta giù: ") + titoloDi(p),
                    "data-f": i + p.id,
                    onclick: (e) => {
                      e.stopPropagation();
                      sposta(k, k + d);
                    },
                  },
                  ico(i),
                ),
              ),
            ),
          );
        v.ondragstart = (e) => {
          presa = k;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", "");
        };
        v.ondragover = (e) => {
          if (presa === null) return;
          e.preventDefault();
          v.classList.add("sopra");
        };
        v.ondragleave = () => v.classList.remove("sopra");
        v.ondrop = (e) => {
          e.preventDefault();
          const da = presa;
          presa = null;
          v.classList.remove("sopra");
          if (da !== null) sposta(da, da < k ? k - 1 : k);
        };
        v.ondragend = () => (presa = null);
        return v;
      }),
      crea("button", { class: "pieno", onclick: () => $("aggiungi").showModal() }, ico("piu"), "Aggiungi una pagina"),
    );
    n.scrollTop = y;
    if (attivo) n.querySelector(`[data-f="${CSS.escape(attivo)}"]`)?.focus({ preventScroll: true });
  }

  /* ---------- campi ---------- */
  let conta = 0;
  function campo(d, o, percorso) {
    const id = "c" + ++conta,
      k = percorso + "." + d.k,
      metti = (v, disegna) => cambia(() => (o[d.k] = v), { chiave: k, disegna }),
      aiuto = d.h ? crea("span", { class: "aiuto", testo: d.h }) : null,
      et = crea("label", { for: id, testo: d.l });
    if (d.t == "area" || d.t == "testo") {
      const e = crea(d.t == "area" ? "textarea" : "input", {
        id,
        rows: d.t == "area" ? 2 : null,
        oninput: () => metti(e.value),
      });
      e.value = o[d.k] ?? "";
      return crea("div", { class: "campo" }, et, e, aiuto);
    }
    if (d.t == "numero") {
      const e = crea("input", {
        id,
        type: "number",
        min: d.min,
        max: d.max,
        oninput: () => metti(e.value === "" ? 0 : Math.max(d.min, Math.min(d.max, +e.value))),
      });
      e.value = o[d.k] ?? 0;
      return crea("div", { class: "campo" }, et, e, aiuto);
    }
    if (d.t == "cursore") {
      const val = crea("output", { for: id }),
        e = crea("input", {
          id,
          type: "range",
          min: d.min,
          max: d.max,
          oninput: () => {
            val.textContent = e.value;
            metti(+e.value);
          },
        });
      e.value = o[d.k] ?? d.max;
      val.textContent = e.value;
      return crea("div", { class: "campo" }, et, crea("div", { class: "riga" }, e, val), aiuto);
    }
    if (d.t == "data") {
      const e = crea("input", { id, type: "date", onchange: () => e.value && metti(e.value) });
      e.value = o[d.k] || "";
      return crea("div", { class: "campo" }, et, e, aiuto);
    }
    if (d.t == "spunta") {
      const e = crea("input", { id, type: "checkbox", onchange: () => metti(e.checked) });
      e.checked = !!o[d.k];
      return crea("div", { class: "campo sp" }, crea("label", { for: id }, e, d.l), aiuto);
    }
    if (d.t == "scelta") {
      const e = crea(
        "select",
        { id, onchange: () => metti(e.value) },
        ...d.opz.map(([v, n]) => crea("option", { value: v, testo: n })),
      );
      e.value = o[d.k] ?? "";
      if (e.selectedIndex < 0) e.selectedIndex = 0;
      return crea("div", { class: "campo" }, et, e, aiuto);
    }
    if (d.t == "img" || d.t == "logo") return immagine(d, o, metti, aiuto);
    if (d.t == "lista") return voci(d, o, k);
    return crea("div");
  }

  /* ---------- foto e loghi ---------- */
  let riceve = null;
  $("fileimg").onchange = () => {
    const f = $("fileimg").files[0];
    if (f && riceve) riceve(f);
  };
  async function prepara(file, logo) {
    const u = URL.createObjectURL(file);
    try {
      const m = new Image();
      m.src = u;
      await m.decode();
      const W = m.naturalWidth || 700,
        H = m.naturalHeight || 700,
        q = Math.min(logo && file.type == "image/svg+xml" ? 9 : 1, (logo ? 700 : 1400) / Math.max(W, H)),
        c = crea("canvas");
      c.width = Math.max(1, Math.round(W * q));
      c.height = Math.max(1, Math.round(H * q));
      const x = c.getContext("2d", { willReadFrequently: true });
      x.imageSmoothingQuality = "high";
      x.drawImage(m, 0, 0, c.width, c.height);
      /* con lo sfondo trasparente resta PNG, altrimenti JPG che pesa meno */
      const p = x.getImageData(0, 0, c.width, c.height).data;
      let trasparente = false;
      for (let k = 3; k < p.length; k += 4 * 7)
        if (p[k] < 250) {
          trasparente = true;
          break;
        }
      return c.toDataURL(trasparente ? "image/png" : "image/jpeg", logo ? 0.9 : 0.82);
    } finally {
      URL.revokeObjectURL(u);
    }
  }
  function immagine(d, o, metti, aiuto) {
    const logo = d.t == "logo",
      v = o[d.k],
      s = src(v),
      errore = crea("span", { class: "errore", role: "alert" }),
      prendi = async (f) => {
        errore.textContent = "Preparo l'immagine…";
        try {
          const u = await prepara(f, logo);
          metti(logo ? u : { src: u, y: 50 }, true);
        } catch (e) {
          errore.textContent =
            "Non riesco a leggere questo file. Usa un JPG o un PNG (le foto HEIC dell'iPhone vanno prima convertite).";
        }
      },
      cose = crea(
        "div",
        { class: "cose" },
        crea(
          "button",
          {
            type: "button",
            "aria-label": (s ? "Cambia: " : "Scegli: ") + d.l,
            onclick: () => {
              riceve = prendi;
              $("fileimg").value = "";
              $("fileimg").click();
            },
          },
          s ? "Cambia" : "Scegli un file",
        ),
      );
    if (s) {
      cose.append(
        crea("button", { type: "button", "aria-label": "Togli: " + d.l, onclick: () => metti("", true) }, "Togli"),
      );
      if (!logo) {
        const p = crea(
          "select",
          { "aria-label": "Inquadratura: " + d.l, onchange: () => metti({ src: s, y: +p.value }) },
          ...[
            ["0", "Tieni la parte alta"],
            ["25", "Un po' più in alto"],
            ["50", "Tieni il centro"],
            ["75", "Un po' più in basso"],
            ["100", "Tieni la parte bassa"],
          ].map(([a, b]) => crea("option", { value: a, testo: b })),
        );
        p.value = String(v?.y ?? 50);
        if (p.selectedIndex < 0) p.value = "50";
        cose.append(p);
      }
    } else cose.append("oppure trascinalo qui");
    cose.append(errore);
    const z = crea(
      "div",
      { class: "zona" },
      s
        ? crea("img", { class: "mini" + (logo ? " lo" : ""), src: s, alt: "" })
        : crea("span", { class: "mini", testo: "Vuoto" }),
      cose,
    );
    z.ondragover = (e) => {
      if (![...e.dataTransfer.types].includes("Files")) return;
      e.preventDefault();
      z.classList.add("su");
    };
    z.ondragleave = () => z.classList.remove("su");
    z.ondrop = (e) => {
      e.preventDefault();
      z.classList.remove("su");
      const f = e.dataTransfer.files[0];
      if (f) prendi(f);
    };
    return crea("div", { class: "campo" }, crea("span", { class: "et", testo: d.l }), z, aiuto);
  }
  /* un file lasciato fuori dalle zone non deve far uscire dall'editor */
  for (const t of ["dragover", "drop"])
    addEventListener(t, (e) => {
      if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault();
    });

  /* ---------- elenchi dentro una pagina ---------- */
  const aperte = new Set();
  function voci(d, o, k) {
    const l = o[d.k] || (o[d.k] = []),
      titolo = (v, n) => {
        const s = [
          v.cognome,
          v.numero && `${v.numero} ${v.etichetta || ""}`,
          v.nome && String(v.nome).replace(/\n/g, " "),
          v.etichetta && `${v.etichetta} (da scrivere)`,
        ].find(Boolean);
        return s ? s : `${d.uno} ${n + 1}`;
      },
      b = (i, nome, fn, off) =>
        crea(
          "button",
          {
            type: "button",
            "aria-label": nome,
            title: nome,
            disabled: off,
            onclick: (e) => {
              e.preventDefault();
              e.stopPropagation();
              fn();
            },
          },
          ico(i),
        );
    return crea(
      "div",
      { class: "campo lista" },
      crea(
        "div",
        { class: "riga2" },
        crea("h3", { testo: d.l }),
        crea(
          "button",
          {
            type: "button",
            disabled: l.length >= d.max,
            onclick: () => {
              aperte.add(k + l.length);
              cambia(() => l.push(copia(d.nuovo)), { disegna: true });
            },
          },
          ico("piu"),
          "Aggiungi",
        ),
      ),
      ...(l.length ? [] : [crea("p", { class: "vuoto", testo: "Ancora niente qui. Premi Aggiungi." })]),
      ...l.map((v, n) => {
        const nome = crea("span", { testo: titolo(v, n) }),
          muovi = (x) => cambia(() => l.splice(x, 0, l.splice(n, 1)[0]), { disegna: true }),
          t = crea(
            "details",
            {
              open: aperte.has(k + n) || l.length == 1,
              ontoggle: () => (t.open ? aperte.add(k + n) : aperte.delete(k + n)),
            },
            crea(
              "summary",
              {},
              nome,
              b("su", "Sposta su", () => muovi(n - 1), n == 0),
              b("giu", "Sposta giù", () => muovi(n + 1), n == l.length - 1),
              b("via", "Elimina", () => cambia(() => l.splice(n, 1), { disegna: true }), l.length <= d.min),
            ),
            crea("div", { class: "corpo" }, ...d.campi.map((c) => campo(c, v, `${k}.${n}`))),
          );
        t.addEventListener("input", () => (nome.textContent = titolo(v, n)));
        return t;
      }),
    );
  }

  /* ---------- colori ---------- */
  const chiaro = (h) => {
      const c = [1, 3, 5]
        .map((k) => parseInt(h.slice(k, k + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    },
    contrasto = (a, b) => {
      const x = chiaro(a),
        y = chiaro(b);
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
  function colori(p) {
    const male = crea("p", {
        class: "male",
        testo: "Le scritte si leggono poco su questo sfondo: scegli due colori più lontani tra loro.",
      }),
      vedi = () => (male.hidden = contrasto(p.fondo, p.scritte) >= 4.5),
      uno = (k, l) => {
        const id = "col" + k,
          t = crea("input", {
            type: "text",
            "aria-label": l + ", codice",
            maxlength: 7,
            spellcheck: "false",
            oninput: () => {
              if (/^#[0-9a-f]{6}$/i.test(t.value)) {
                c.value = t.value;
                cambia(() => (p[k] = t.value.toLowerCase()), { chiave: p.id + k });
                vedi();
              }
            },
          }),
          c = crea("input", {
            id,
            type: "color",
            oninput: () => {
              t.value = c.value;
              cambia(() => (p[k] = c.value), { chiave: p.id + k });
              vedi();
            },
          });
        if (!/^#[0-9a-f]{6}$/i.test(p[k] || "")) p[k] = "#ffffff";
        c.value = t.value = p[k];
        return crea(
          "div",
          { class: "campo" },
          crea("label", { for: id, testo: l }),
          crea("div", { class: "riga" }, c, t),
        );
      },
      r = crea(
        "div",
        {},
        crea("div", { class: "colori" }, uno("fondo", "Sfondo"), uno("scritte", "Scritte"), uno("accento", "Dettagli")),
        crea(
          "div",
          { class: "coppie", "aria-label": "Abbinamenti pronti" },
          ...COPPIE.map(([f, s, a]) =>
            crea(
              "button",
              {
                type: "button",
                "aria-label": `Abbinamento sfondo ${f}, scritte ${s}`,
                stile: { background: f, color: s },
                onclick: () => cambia(() => Object.assign(p, { fondo: f, scritte: s, accento: a }), { disegna: true }),
              },
              "Aa",
            ),
          ),
        ),
        male,
      );
    vedi();
    return r;
  }

  /* ---------- modulo ---------- */
  let ultimoModulo = "";
  function modulo() {
    const m = $("modulo"),
      y = m.scrollTop,
      p = pagina();
    if (!p) {
      sel = "imp";
      m.replaceChildren(
        crea(
          "div",
          { class: "capo" },
          crea("h2", { testo: "Impostazioni" }),
          crea("p", { testo: "Valgono per tutto il Wrapped." }),
        ),
        ...IMPOSTAZIONI.map((d) => campo(d, C.impostazioni, "imp")),
      );
    } else {
      const M = MODELLI[p.tipo],
        k = C.pagine.indexOf(p);
      m.replaceChildren(
        crea(
          "div",
          { class: "capo" },
          crea("h2", { testo: M.nome }),
          crea("p", { testo: M.descrizione }),
          crea(
            "div",
            { class: "azioni" },
            crea(
              "button",
              { onclick: () => cambia(() => (p.nascosta = !p.nascosta), { disegna: true }) },
              p.nascosta ? "Mostra sul sito" : "Nascondi",
            ),
            crea(
              "button",
              {
                onclick: () =>
                  cambia(
                    () => {
                      const q = { ...copia(p), id: nuovoId() };
                      C.pagine.splice(k + 1, 0, q);
                      sel = q.id;
                    },
                    { disegna: true },
                  ),
              },
              "Duplica",
            ),
            crea(
              "button",
              {
                disabled: C.pagine.length < 2,
                onclick: () => {
                  cambia(
                    () => {
                      C.pagine.splice(k, 1);
                      sel = C.pagine[Math.min(k, C.pagine.length - 1)].id;
                    },
                    { disegna: true },
                  );
                  stato("Pagina eliminata. Con Annulla la recuperi.");
                },
              },
              "Elimina",
            ),
          ),
        ),
        ...M.campi.map((d) => campo(d, p, p.id)),
        crea("h3", { testo: "Colori" }),
        colori(p),
      );
    }
    m.scrollTop = ultimoModulo == sel ? y : 0;
    ultimoModulo = sel;
  }

  /* ---------- aggiungi ---------- */
  $("tipi").append(
    ...Object.entries(MODELLI).map(([t, M]) =>
      crea(
        "button",
        {
          onclick: () => {
            const q = { id: nuovoId(), tipo: t, ...copia(M.nuovo) };
            $("aggiungi").close();
            cambia(
              () => {
                C.pagine.splice(sel == "imp" ? C.pagine.length : C.pagine.findIndex((p) => p.id == sel) + 1, 0, q);
                sel = q.id;
              },
              { disegna: true },
            );
            vediamo("modulo");
          },
        },
        crea("i", { stile: { background: M.nuovo.fondo, color: M.nuovo.scritte }, testo: "Aa" }),
        crea("span", {}, M.nome, crea("small", { testo: M.descrizione })),
      ),
    ),
  );
  document.querySelectorAll("dialog").forEach((d) => {
    d.querySelector(".chiudi").onclick = () => d.close();
    d.onclick = (e) => e.target == d && d.close();
  });

  /* ---------- anteprima ---------- */
  const vista = $("vista");
  let pronta = false,
    tManda,
    strette = [],
    piene = [];
  function manda(ms = 320) {
    clearTimeout(tManda);
    tManda = setTimeout(() => {
      if (pronta) vista.contentWindow.postMessage({ wrapped: 1, contenuti: C, id: sel }, "*");
    }, ms);
  }
  const avvisaStretta = () => {
    const troppo = piene.includes(sel);
    $("stretta").hidden = !troppo && !strette.includes(sel);
    $("stretta").textContent = troppo
      ? "Qui non ci sta tutto, nemmeno rimpicciolendo: accorcia qualche testo."
      : "In questa pagina c'è molto testo: le scritte sono state rimpicciolite per farlo stare tutto.";
  };
  addEventListener("message", (e) => {
    if (e.source != vista.contentWindow || !e.data?.wrapped) return;
    const m = e.data;
    if (m.tipo == "pronto") {
      pronta = true;
      manda(0);
    }
    if (m.tipo == "misure") {
      strette = m.strette || [];
      piene = m.piene || [];
      avvisaStretta();
    }
    if (m.tipo == "pagina" && m.id != sel && C.pagine.some((p) => p.id == m.id)) {
      sel = m.id;
      elenco();
      modulo();
      avvisaStretta();
      $("pagine").querySelector(".si")?.scrollIntoView({ block: "nearest" });
    }
  });
  function inquadra() {
    const [w, h] = $("misura").value.split("x").map(Number),
      t = $("telaio"),
      q = Math.min(1, (t.clientWidth - 16) / w, (t.clientHeight - 16) / h);
    if (!(q > 0)) return;
    Object.assign(vista.style, {
      width: w + "px",
      height: h + "px",
      transform: `translate(${(-w * q) / 2}px,8px) scale(${q})`,
    });
  }
  new ResizeObserver(inquadra).observe($("telaio"));
  $("misura").onchange = () => {
    inquadra();
    manda(150);
  };
  function vediamo(v) {
    document.body.dataset.vista = v;
    document.querySelectorAll(".schede button").forEach((b) => b.classList.toggle("si", b.dataset.v == v));
    if (v == "prova") manda(60);
  }
  document.querySelectorAll(".schede button").forEach((b) => (b.onclick = () => vediamo(b.dataset.v)));

  /* ---------- pubblica ---------- */
  const file = () =>
      "/* Tutti i contenuti del Wrapped. Si modificano aprendo editor.html, non a mano. */\nwindow.CONTENUTI = " +
      JSON.stringify({ ...C, salvato: true }, null, 1) +
      ";\n",
    repo = (u) => {
      try {
        const x = new URL(u),
          n = x.hostname.toLowerCase().match(/^([a-z0-9-]+)\.github\.io$/);
        if (!n) return "";
        const r = x.pathname.split("/").filter((s) => s && !/\.html?$/.test(s))[0];
        return `https://github.com/${n[1]}/${encodeURIComponent(r || n[1] + ".github.io")}/upload/main`;
      } catch (e) {
        return "";
      }
    },
    collega = () => {
      const r = repo($("sito").value.trim()),
        a = $("github");
      if (r) a.href = r;
      else a.removeAttribute("href");
      a.style.opacity = r ? 1 : 0.35;
    };
  $("sito").oninput = () => {
    collega();
    try {
      localStorage.setItem("wrapped-sito", $("sito").value);
    } catch (e) {}
  };
  $("pubblica").onclick = () => {
    let s = repo(location.href) ? location.origin + location.pathname.replace(/[^/]*$/, "") : "";
    try {
      s = s || localStorage.getItem("wrapped-sito") || "";
    } catch (e) {}
    $("sito").value = s;
    collega();
    const mb = new Blob([file()]).size / 1e6;
    $("peso").textContent =
      `Pesa ${mb.toLocaleString("it-IT", { maximumFractionDigits: 1 })} MB.` +
      (mb > 24
        ? " È troppo per GitHub (massimo 25 MB): togli qualche foto."
        : mb > 6
          ? " Con tante foto il sito si apre più lentamente."
          : "");
    $("uscita").showModal();
  };
  $("scarica").onclick = () => {
    const u = URL.createObjectURL(new Blob([file()], { type: "text/javascript" })),
      a = crea("a", { href: u, download: "contenuti.js" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  $("carica").onclick = () => {
    $("filejs").value = "";
    $("filejs").click();
  };
  $("filejs").onchange = async () => {
    const f = $("filejs").files[0];
    if (!f) return;
    try {
      const t = await f.text(),
        letto = JSON.parse(
          t
            .slice(t.indexOf("=") + 1)
            .trim()
            .replace(/;\s*$/, ""),
        ),
        vecchio = letto?.versione === 1;
      let x;
      if (vecchio) {
        /* file della grafica precedente: le pagine sono diverse, si riprendono foto, gol e sponsor */
        x = copia(C);
        window.recuperaDati(x, null, letto);
      } else x = pulisci(letto);
      if (!x) throw 0;
      if (vecchio)
        avviso("Questo file è della grafica precedente: ho ripreso foto, gol e sponsor, i testi vanno riscritti.");
      cambia(
        () => {
          C = x;
          sel = C.pagine[0].id;
        },
        { disegna: true },
      );
      stato("File aperto.");
    } catch (e) {
      avviso("Questo file non è un contenuti.js salvato dall'editor.");
    }
  };
  function avviso(testo, nome, fn) {
    const a = $("avviso"),
      chiudi = () => (a.hidden = true),
      tasti = [crea("button", { onclick: chiudi }, "Ho capito")];
    if (nome)
      tasti.unshift(
        crea(
          "button",
          {
            onclick: () => {
              chiudi();
              fn();
            },
          },
          nome,
        ),
      );
    a.hidden = false;
    a.replaceChildren(crea("span", { testo }), ...tasti);
  }

  /* ---------- via ---------- */
  (async () => {
    const b = await bozza(),
      x = b && pulisci(b.C);
    if (x && !uguali(x, online)) {
      C = x;
      sel = C.pagine[0].id;
      avviso(
        `Stai continuando la bozza del ${new Date(b.quando).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.`,
        "Riparti da quello online",
        () =>
          cambia(
            () => {
              C = copia(online);
              sel = C.pagine[0].id;
            },
            { disegna: true },
          ),
      );
    } else if (recuperati)
      avviso("Ho ritrovato gol, foto e sponsor che avevi messo in dati.js: sono già al loro posto.");
    stato("Le modifiche restano qui finché non premi Pubblica.");
    $("annulla").disabled = $("ripeti").disabled = true;
    elenco();
    modulo();
    vediamo("pagine");
    inquadra();
    manda(0);
  })();
}
