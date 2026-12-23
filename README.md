# Mozzangeles Wrapped

Il sito è `index.html`. Per cambiarlo si usa `editor.html`: non serve toccare il codice.

## Metterlo online

1. Su GitHub apri il tuo repository e premi **Add file**, poi **Upload files**.
2. Trascina dentro **tutto quello che c'è in questa cartella** (i file, non la cartella). I file nuovi sostituiscono quelli vecchi. Le cartelle `foto` e `loghi` e il file `dati.js`, se li hai, lasciali dove sono: foto, gol e sponsor vengono ripresi da soli.
3. Premi **Commit changes**.
4. Se il sito non è ancora attivo: **Settings**, **Pages**, Source **Deploy from a branch**, branch **main**, cartella **/ (root)**, **Save**.

Dopo qualche minuto:

- il Wrapped è su `https://TUONOME.github.io/NOMEREPO/`
- l'editor è su `https://TUONOME.github.io/NOMEREPO/editor.html`

## Cambiare i contenuti

1. Apri l'editor, meglio da computer. Funziona anche dalla cartella sul computer, con doppio clic su `editor.html`.
2. Scegli una pagina a sinistra, cambia quello che vuoi al centro, guarda il risultato a destra.
3. Premi **Pubblica**, poi **Scarica contenuti.js**.
4. Carica quel solo file su GitHub, al posto di quello che c'è, e premi **Commit changes**.

Il file deve chiamarsi esattamente `contenuti.js`.

Mentre lavori la bozza resta nel browser che stai usando. Per continuare da un altro computer scarica `contenuti.js` e aprilo lì con **Apri un file salvato**.

## Se avevi già messo foto o loghi con la versione di prima

Prima di caricare questi file scarica il tuo `contenuti.js` (dall'editor: **Pubblica**, **Scarica contenuti.js**). Poi nell'editor nuovo premi **Apri un file salvato** e sceglilo: foto, loghi e numeri tornano al loro posto. I testi invece sono quelli nuovi.

## Cose da sapere

- Le foto scelte dall'editor vengono rimpicciolite e salvate dentro `contenuti.js`: non c'è altro da caricare.
- Le pagine "Quella sera" e "Per chi non c'era" compaiono solo quando ci metti almeno una foto.
- Nelle statistiche un numero lasciato vuoto non compare. È così adesso per i gol totali.
- Nella pagina dei bandi non scrivere il segreto vero, nemmeno sotto le parole coperte: chi guarda il codice della pagina lo trova.
- Di ogni pagina puoi scegliere anche il **passaggio alla pagina dopo**.
- L'indirizzo dell'editor è pubblico, ma chi lo apre non può cambiare il sito: per farlo bisogna entrare nel tuo GitHub.
- Il titolo e la frase che compaiono quando si condivide il link sono in alto in `index.html` (`og:title` e `og:description`).

## I file

| File | A cosa serve |
| --- | --- |
| `contenuti.js` | tutti i tuoi contenuti: è l'unico che cambia |
| `index.html`, `app.js`, `stile.css`, `caratteri.css` | il sito |
| `editor.html`, `editor.js`, `editor.css` | l'editor |
| `modelli.js` | i tipi di pagina disponibili |
| `img/` | icona e licenze dei caratteri (Anybody e Archivo, SIL Open Font License) |
