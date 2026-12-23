/* Tipi di pagina: li usano sia il sito sia l'editor */
(() => {
  const N = "#000000",
    A = "#ff9f0a",
    Z = "#7abcd6",
    B = "#ffffff";
  const T = (k, l, h) => ({ t: "testo", k, l, h }),
    X = (k, l, h) => ({ t: "area", k, l, h }),
    S = (k, l, opz, h) => ({ t: "scelta", k, l, opz, h }),
    V = (k, l, h) => ({ t: "spunta", k, l, h }),
    I = (k, l, h) => ({ t: "img", k, l, h }),
    L = (k, l, h) => ({ t: "logo", k, l, h }),
    Num = (k, l, min, max, h) => ({ t: "numero", k, l, min, max, h }),
    D = (k, l, h) => ({ t: "data", k, l, h });
  const titolo = X("titolo", "Titolo"),
    testo = X("testo", "Testo in basso"),
    col = (fondo, scritte, accento) => ({ fondo, scritte, accento });
  const PALLE = [
    ["calcio", "Calcio"],
    ["basket", "Basket"],
    ["volley", "Pallavolo"],
    ["tanti", "Cambia a ogni rimbalzo"],
  ];
  const M = {
    copertina: {
      nome: "Copertina",
      descrizione: "Il logo al centro di un tunnel di scudi, il pulsante per iniziare",
      campi: [
        T("riga1", "Riga sopra il logo"),
        T("riga2", "Riga sotto il logo"),
        testo,
        T("pulsante", "Scritta del pulsante"),
        L("logo", "Logo di questa pagina", "Se lo lasci vuoto usa quello delle impostazioni"),
      ],
      nuovo: { ...col(N, B, A), riga1: "Wrapped", riga2: "2026", testo: "", pulsante: "Inizia" },
    },
    scritte: {
      nome: "Scritta gigante",
      descrizione: "La più libera: da 1 a 6 righe enormi che si muovono. Premi una riga e si allarga",
      campi: [
        T("etichetta", "Etichetta piccola in alto"),
        titolo,
        X("grande", "Righe giganti", "Una per riga, meglio parole corte"),
        S("effetto", "Effetto", [
          ["respira", "Respira"],
          ["peso", "Un peso cade sulle righe e le schiaccia"],
          ["ordine", "Lettere in disordine che si sistemano"],
          ["pallone", "Un pallone ci rimbalza sopra"],
          ["crolla", "Le lettere cadono come un domino"],
        ]),
        S("palla", "Pallone", PALLE, "Serve solo con l'effetto del pallone"),
        testo,
      ],
      nuovo: {
        ...col(A, N, B),
        etichetta: "",
        titolo: "",
        grande: "Scrivi\nqui",
        effetto: "respira",
        palla: "calcio",
        testo: "",
      },
    },
    mesi: {
      nome: "Mesi dell'anno",
      descrizione: "I dodici mesi in fila: si aprono solo quelli in cui avete fatto qualcosa",
      campi: [
        titolo,
        {
          t: "lista",
          k: "voci",
          l: "Mesi accesi",
          uno: "Mese",
          min: 1,
          max: 5,
          campi: [
            S(
              "mese",
              "Mese",
              "Gennaio Febbraio Marzo Aprile Maggio Giugno Luglio Agosto Settembre Ottobre Novembre Dicembre"
                .split(" ")
                .map((n, k) => [String(k + 1), n]),
            ),
            T("testo", "Che cosa è successo"),
          ],
          nuovo: { mese: "1", testo: "" },
        },
        testo,
      ],
      nuovo: {
        ...col(N, B, A),
        titolo: "Il nostro anno",
        voci: [{ mese: "5", testo: "Che cosa è successo" }],
        testo: "",
      },
    },
    numero: {
      nome: "Numero a strisce",
      descrizione: "Un numero o una parola enorme con le strisce del calabrone che scorrono dentro",
      campi: [titolo, X("grande", "Numero o parola", "Anche su due righe"), X("sotto", "Righe sotto"), testo],
      nuovo: { ...col(Z, N, A), titolo: "", grande: "1", sotto: "Cosa conta", testo: "" },
    },
    fasce: {
      nome: "Luoghi o foto",
      descrizione: "Da 1 a 5 fasce: una alla volta si apre, anche toccandola",
      campi: [
        titolo,
        {
          t: "lista",
          k: "voci",
          l: "Fasce",
          uno: "Fascia",
          min: 0,
          max: 5,
          campi: [
            X("nome", "Nome"),
            I("foto", "Foto", "Prende il posto del disegno"),
            S("disegno", "Disegno", [
              ["campetto", "Campo da calcio"],
              ["parco", "Parco"],
              ["villa", "Villa"],
              ["", "Nessuno"],
            ]),
          ],
          nuovo: { nome: "Nome", foto: "", disegno: "" },
        },
        testo,
        V(
          "soloFoto",
          "Pagina di foto",
          "Le fasce senza foto non compaiono. Se non c'è nessuna foto, tutta la pagina resta fuori dal sito",
        ),
      ],
      nuovo: {
        ...col(N, B, A),
        titolo: "Titolo",
        voci: [
          { nome: "Primo", foto: "", disegno: "campetto" },
          { nome: "Secondo", foto: "", disegno: "parco" },
        ],
        testo: "",
        soloFoto: false,
      },
    },
    numeri: {
      nome: "Statistiche",
      descrizione: "Ogni numero è un palazzo: ogni finestra che si accende vale uno",
      campi: [
        titolo,
        {
          t: "lista",
          k: "voci",
          l: "Statistiche",
          uno: "Statistica",
          min: 1,
          max: 5,
          campi: [T("numero", "Numero", "Se lo lasci vuoto il palazzo non compare"), T("etichetta", "Che cosa conta")],
          nuovo: { numero: "10", etichetta: "cosa" },
        },
        testo,
      ],
      nuovo: {
        ...col(Z, N, A),
        titolo: "I numeri",
        voci: [
          { numero: "14", etichetta: "squadre" },
          { numero: "36", etichetta: "partite" },
        ],
        testo: "",
      },
    },
    rumore: {
      nome: "Volume del pubblico",
      descrizione: "Il volume sale, anche tenendo premuto, finché arriva la polizia",
      campi: [titolo, T("numero", "Numero"), testo, X("testoMax", "Testo quando arriva la polizia")],
      nuovo: {
        ...col(N, B, A),
        titolo: "Eravate",
        numero: "400+",
        testo: "Tieni premuto e fatti sentire.",
        testoMax: "È arrivata la polizia.",
      },
    },
    scudetto: {
      nome: "Chi ha vinto",
      descrizione: "Uno scudetto con il nome di chi ha vinto, stella e coriandoli",
      campi: [
        titolo,
        X("grande", "Nome sullo scudetto", "Una o due righe"),
        testo,
        I("foto", "Foto", "Facoltativa: finisce dentro lo scudetto"),
        S("sfondo", "Campo dietro", [
          ["calcio", "Calcio"],
          ["basket", "Basket"],
          ["volley", "Pallavolo"],
          ["", "Nessuno"],
        ]),
      ],
      nuovo: { ...col(A, N, N), titolo: "Ha vinto", grande: "Nome\nsquadra", testo: "", foto: "", sfondo: "calcio" },
    },
    figurine: {
      nome: "Figurine",
      descrizione: "I premiati come figurine da sfogliare",
      campi: [
        titolo,
        {
          t: "lista",
          k: "voci",
          l: "Figurine",
          uno: "Figurina",
          min: 1,
          max: 8,
          campi: [
            T("nome", "Nome"),
            T("cognome", "Cognome"),
            T("premio", "Scritta sotto"),
            I("foto", "Foto", "Prende il posto del disegno"),
            S("simbolo", "Disegno", [
              ["stella", "Stella"],
              ["guanti", "Guanti da portiere"],
              ["pallone", "Pallone"],
            ]),
          ],
          nuovo: { nome: "Nome", cognome: "Cognome", premio: "Premio", foto: "", simbolo: "stella" },
        },
        testo,
      ],
      nuovo: {
        ...col(Z, N, A),
        titolo: "I premiati",
        voci: [{ nome: "Nome", cognome: "Cognome", premio: "Premio", foto: "", simbolo: "stella" }],
        testo: "",
      },
    },
    partita: {
      nome: "Partita con tanti gol",
      descrizione: "Cadono tanti palloni quanti sono i gol, si possono spostare col dito",
      campi: [
        titolo,
        T("grande", "Gol totali", "È anche il numero dei palloni"),
        T("sopra1", "Sopra la prima squadra"),
        T("squadra1", "Prima squadra"),
        T("sopraP", "Sopra il punteggio"),
        T("punteggio", "Punteggio"),
        T("sopra2", "Sopra la seconda squadra"),
        T("squadra2", "Seconda squadra"),
        S("palla", "Pallone", PALLE.slice(0, 3)),
        testo,
      ],
      nuovo: {
        ...col(B, N, A),
        titolo: "La partita con più gol",
        grande: "12",
        sopra1: "",
        squadra1: "Casa",
        sopraP: "",
        punteggio: "7-5",
        sopra2: "",
        squadra2: "Ospiti",
        palla: "calcio",
        testo: "",
      },
    },
    confronto: {
      nome: "Uno schiaccia l'altro",
      descrizione: "Due fasce grandi in proporzione ai loro valori: quella sopra schiaccia quella sotto",
      campi: [
        T("etichetta", "Etichetta piccola in alto"),
        titolo,
        T("sopra", "Scritta sopra"),
        T("nomeSopra", "Nome sopra"),
        T("pesoSopra", "Valore sopra", "Per esempio i gol: decide quanto è grande la fascia"),
        T("sotto", "Scritta sotto"),
        T("nomeSotto", "Nome sotto"),
        T("pesoSotto", "Valore sotto"),
        testo,
      ],
      nuovo: {
        ...col(N, B, A),
        etichetta: "",
        titolo: "Titolo",
        sopra: "5",
        nomeSopra: "Prima",
        pesoSopra: "5",
        sotto: "1",
        nomeSotto: "Seconda",
        pesoSotto: "1",
        testo: "",
      },
    },
    alveare: {
      nome: "Quante volte il paese",
      descrizione: "Si parte da una cella e si allarga fino a tutto l'alveare",
      campi: [
        T("numero", "Numero"),
        titolo,
        Num("volte", "Quante celle", 1, 200, "400.000 persone diviso gli 8.684 abitanti di Mozzate fa 46"),
        X("sotto", "Righe sotto il conteggio"),
        testo,
        T("nota", "Nota piccola", "Per esempio la fonte di un dato"),
      ],
      nuovo: {
        ...col(B, N, A),
        numero: "400.000",
        titolo: "utenti raggiunti",
        volte: 46,
        sotto: "Mozzate",
        testo: "",
        nota: "",
      },
    },
    nastri: {
      nome: "Nastri che si incrociano",
      descrizione: "Scritte giganti con in mezzo dei nastri pieni di parole che scorrono",
      campi: [titolo, X("grande", "Righe giganti", "Da 1 a 4"), X("nomi", "Parole sui nastri", "Una per riga"), testo],
      nuovo: { ...col(N, B, A), titolo: "", grande: "10+ sport", nomi: "Calcio\nBasket\nVolley", testo: "" },
    },
    insieme: {
      nome: "Insieme (loghi)",
      descrizione: "Loghi o nomi in celle che si incastrano: associazioni, sponsor",
      campi: [
        titolo,
        X("grande", "Righe giganti", "Una o due"),
        {
          t: "lista",
          k: "voci",
          l: "Celle",
          uno: "Cella",
          min: 0,
          max: 18,
          campi: [T("nome", "Nome"), L("logo", "Logo", "Meglio un PNG. Senza logo compare il nome")],
          nuovo: { nome: "Nome", logo: "" },
        },
        V("noi", "Metti anche il nostro logo"),
        testo,
      ],
      nuovo: {
        ...col(A, N, B),
        titolo: "Insieme a",
        grande: "",
        voci: [{ nome: "Nome", logo: "" }],
        noi: true,
        testo: "",
      },
    },
    logo: {
      nome: "Cambio di logo",
      descrizione: "Il logo attuale viene coperto dalle strisce, poi compare un punto di domanda oppure il logo nuovo",
      campi: [
        titolo,
        L("vecchio", "Logo attuale", "Se lo lasci vuoto usa quello delle impostazioni"),
        L("nuovo", "Logo nuovo", "Lascialo vuoto finché è un segreto"),
        T("simbolo", "Al suo posto"),
        testo,
      ],
      nuovo: { ...col(Z, N, B), titolo: "Nuovo logo in arrivo", vecchio: "", nuovo: "", simbolo: "?", testo: "" },
    },
    segreto: {
      nome: "Documento segreto",
      descrizione: "Un foglio con parole coperte: chi prova a leggerle trova una risposta",
      campi: [
        titolo,
        X("documento", "Testo del foglio", "Le parole tra [parentesi quadre] vengono coperte"),
        X(
          "risposte",
          "Che cosa si legge sotto",
          "Una per riga, in ordine. Non scriverci il segreto vero: chi guarda il codice lo trova",
        ),
        T("timbro", "Timbro"),
        testo,
      ],
      nuovo: {
        ...col(A, N, A),
        titolo: "Top secret",
        documento: "Abbiamo [segreto] e [segreto].",
        risposte: "ancora no\nneanche",
        timbro: "Segreto",
        testo: "",
      },
    },
    data: {
      nome: "Data da cerchiare",
      descrizione: "Un giorno enorme che si cerchia di rosso, anche col dito",
      campi: [
        titolo,
        D("data", "Data"),
        X("testo", "Testo in basso", "{mancano} diventa il conto alla rovescia, {data} la data scritta per intero"),
      ],
      nuovo: { ...col(B, N, A), titolo: "Segnatevi la data", data: "2027-05-24", testo: "{mancano}." },
    },
    fine: {
      nome: "Finale",
      descrizione: "Il sole tramonta dietro lo skyline del logo",
      campi: [
        X("grande", "Righe giganti", "Da 1 a 3"),
        testo,
        T("pulsante", "Pulsante per ricominciare"),
        T("linkTesto", "Scritta del link"),
        T("linkUrl", "Indirizzo del link", "Deve iniziare con https://"),
      ],
      nuovo: {
        ...col(Z, B, A),
        grande: "Ci vediamo\npresto",
        testo: "",
        pulsante: "Rivedi",
        linkTesto: "",
        linkUrl: "",
      },
    },
  };
  const PASSI = [
    ["scudo", "Dentro lo scudo"],
    ["strisce", "Strisce del calabrone"],
    ["fisarmonica", "Fisarmonica"],
    ["skyline", "Palazzi che salgono"],
    ["esagoni", "Alveare"],
    ["pallone", "Pallone da calcio che rotola"],
    ["basket", "Pallone da basket che rotola"],
    ["volley", "Pallone da pallavolo che rotola"],
    ["strappo", "Strappo"],
    ["trita", "Tritadocumenti"],
    ["rimbalzo", "Caduta con rimbalzo"],
  ];
  for (const m of Object.values(M)) {
    if (m !== M.fine) {
      m.campi.push(S("passaggio", "Passaggio alla pagina dopo", PASSI));
      m.nuovo.passaggio = "strisce";
    }
  }
  window.MODELLI = M;
  window.IMPOSTAZIONI = [
    T("titolo", "Titolo della scheda del browser"),
    L("logo", "Logo dell'associazione"),
    V("bianconero", "Foto in bianco e nero"),
    V("musica", "Musica ed effetti", "Partono al primo tocco, chi guarda può toglierli"),
  ];

  /* mette nei contenuti nuovi le foto, i loghi, gli elenchi e i numeri di un file salvato con la versione precedente */
  window.riprendi = (C, V) => {
    let n = 0;
    const pieno = (v) => v && (typeof v == "string" ? v : v.src),
      campi = (cc, o, w) => {
        for (const c of cc)
          if ((c.t == "img" || c.t == "logo" || c.k == "numero") && pieno(w[c.k]) && (c.t != "testo" || !o[c.k])) {
            if (o[c.k] !== w[c.k]) n++;
            o[c.k] = w[c.k];
          }
      };
    for (const p of C.pagine) {
      const w = V.pagine.find((q) => q.id == p.id && q.tipo == p.tipo);
      if (!w) continue;
      campi(M[p.tipo].campi, p, w);
      for (const c of M[p.tipo].campi)
        if (c.t == "lista" && Array.isArray(w[c.k])) {
          if (!p[c.k].length && w[c.k].length) {
            p[c.k] = JSON.parse(JSON.stringify(w[c.k]));
            n++;
          } else p[c.k].forEach((v, k) => w[c.k][k] && campi(c.campi, v, w[c.k][k]));
        }
    }
    Object.assign(C.impostazioni, V.impostazioni);
    return n;
  };

  /* riprende gol, foto e sponsor dalla prima versione (dati.js) o da un contenuti.js della grafica precedente */
  window.recuperaDati = (C, D, V1) => {
    if ((!D && !V1) || (C.salvato && !V1)) return false;
    let n = 0;
    const p = (id) => C.pagine.find((q) => q.id == id),
      metti = (o, k, v) => {
        if (o && v) {
          o[k] = v;
          n++;
        }
      },
      foto = (id, v) => {
        const q = p(id);
        if (q && v) {
          q.voci.push({ nome: "", foto: v, disegno: "" });
          n++;
        }
      };
    const v1 = (id) => V1?.pagine?.find((q) => q.id == id) || {},
      f = D?.foto || {},
      gol = +D?.gol || v1("numeri").voci?.[3]?.numero;
    if (gol && gol != "?") metti(p("numeri")?.voci?.[3], "numero", String(gol));
    metti(p("luoghi")?.voci?.[0], "foto", f.campetto || v1("luoghi").foto1);
    metti(p("luoghi")?.voci?.[1], "foto", f.parco || v1("luoghi").foto2);
    metti(p("vince"), "foto", f.leva2008 || v1("vince").foto);
    ["portiere", "marcatore", "giocatore"].forEach((k, i) =>
      metti(p("premi")?.voci?.[i], "foto", f[k] || v1("premi").voci?.[i]?.foto),
    );
    foto("fotoleve", f.momento1 || v1("momenti").voci?.[0]?.foto);
    foto("fotoleve", f.pubblico || v1("gente").foto);
    foto("fotounst", f.momento2 || v1("momenti").voci?.[1]?.foto);
    foto("fotounst", f.unstoppaball || v1("vincitori").foto);
    const s = D
      ? (D.sponsor || [])
          .filter(Boolean)
          .map((v) => (/\.(png|jpe?g|webp|svg|gif)$/i.test(v) ? { nome: "", logo: v } : { nome: v, logo: "" }))
      : v1("sponsor").voci || [];
    if (s.length) metti(p("sponsor"), "voci", s);
    return n > 0;
  };
})();
