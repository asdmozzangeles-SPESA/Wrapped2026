# Mozzangeles Wrapped 2026

Il riepilogo dell'anno di ASD Mozzangeles: 400 palline, quante persone alla finale, formano le scritte e a ogni pagina ne compongono di nuove. È un sito statico: niente da installare, niente server.

Per vederlo sul computer apri `index.html` con un doppio clic.

## Inserire i gol

Apri `dati.js` e scrivi il numero al posto di `null`:

```js
gol: 187,
```

Finché non lo metti, nella schermata dei numeri compare un punto di domanda.

## Aggiungere foto e loghi

1. Copia le foto nella cartella `foto` e i loghi degli sponsor nella cartella `loghi`.
2. In `dati.js` scrivi il percorso accanto alla voce giusta, per esempio `leva2008: "foto/coppa.jpg",`.

Da sapere:

- Usa JPG o PNG. Le foto HEIC dell'iPhone vanno prima convertite.
- Maiuscole e minuscole contano: `Coppa.JPG` e `coppa.jpg` per GitHub sono due file diversi.
- Tieni le foto sotto 1 MB, altrimenti con i dati mobili si aprono lentamente.
- Se una foto non si trova, la pagina resta com'è senza foto.
- Le pagine con i vincitori di Unstoppaball e con lo screenshot delle views compaiono solo se metti quelle foto.

## Metterlo online con GitHub Pages

1. Crea un repository **pubblico**, per esempio `wrapped`.
2. Premi **Add file > Upload files** e trascina **il contenuto** di questa cartella (`index.html` deve stare al primo livello, non dentro un'altra cartella). Poi **Commit changes**.
3. Vai in **Settings > Pages**. In **Source** scegli **Deploy from a branch**, poi `main` e `/ (root)`, e premi **Save**.
4. Dopo un minuto o due il sito è su `https://TUONOME.github.io/wrapped/`. È il link da mettere su Instagram.

Per cambiare qualcosa dopo, modifica `dati.js` su GitHub (icona della matita) e fai commit: il sito si aggiorna da solo.

## I file

| File | A cosa serve |
| --- | --- |
| `dati.js` | Gol, foto e sponsor. L'unico da toccare |
| `index.html` | Le schermate e i testi |
| `stile.css` | Colori, caratteri, impaginazione |
| `app.js` | Palline, passaggi tra le pagine, rigori, calendario, musica |
| `logo-pixel.js` | Il logo, intero e scomposto in palline |
| `img/` | Icona della scheda e licenze dei caratteri |

I caratteri sono League Spartan e Figtree, con licenza SIL Open Font License (i testi sono in `img/`).
