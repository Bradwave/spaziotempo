# SpazioTempo

Una mappa illustrata da esplorare, con 14 problemi di matematica e fisica sullo spazio e sul tempo.

Online su [bradwave.github.io/spaziotempo](https://bradwave.github.io/spaziotempo/).

- La mappa è viva: si trascina, si ingrandisce, si tocca. Con la clessidra il tempo si può accelerare, fermare e far scorrere all'indietro.
- C'è anche la notte: finestre accese, stelle, fari e lucciole, e sei cose che escono solo con il buio. La prima visita è sempre di giorno.
- Un pulsante mostra il disegno intero, senza niente sopra; un altro mette tutto a schermo intero.
- Mentre si carica, il disegno arriva a puntini, come una stampa.
- Quasi ogni problema ha qualcosa da provare: un cubo da aprire, un bagnino da far tuffare, una costruzione con riga, squadra e compasso. Ogni esperimento si può ingrandire.
- Alcuni esperimenti mostrano di più, e ogni problema ha la sua soluzione: li apre chi insegna, con un codice. I codici sono scritti in `js/soluzioni.js`: servono in classe, non sono un segreto.
- Le risposte date restano sul dispositivo; con il codice delle soluzioni si leggono nel taccuino.
- Nel taccuino ci sono 16 cose nascoste da trovare nel disegno, più le 6 della notte.

## File

- `js/retino.js`: le immagini che arrivano a puntini
- `js/dita.js`: i cursori sotto le dita
- `js/scena.js`: la mappa e tutto quello che si muove (WebGL 2 e canvas, nessuna libreria)
- `js/problemi.js`: testi e risposte dei problemi, cose da trovare
- `js/soluzioni.js`: soluzioni e codici per chi insegna
- `js/giochi.js`: gli esperimenti dentro i problemi
- `js/clessidra.js`: la clessidra che regola il tempo della mappa
- `js/pagina.js`: segnavia, schede, taccuino, pulsanti e tasti

Non serve compilare: basta servire la cartella, per esempio con `python3 -m http.server`.
