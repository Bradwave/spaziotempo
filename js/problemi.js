// The fourteen problems. `segno` is where the marker stands on the drawing (4200 × 2100),
// `vista` is the place to look at: centre and size.
// Formulas are MathML: every browser draws it by itself, no library needed
const MAT = {
    math: (...a) => `<math>${a.join('')}</math>`,
    n: v => `<mn>${v}</mn>`,
    o: v => `<mo stretchy="false">${v}</mo>`,
    u: v => `<mtext> ${v}</mtext>`,
    fraz: (a, b) => `<mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac>`,
    rad: v => `<msqrt><mn>${v}</mn></msqrt>`,
    alla: (a, b) => `<msup><mn>${a}</mn><mn>${b}</mn></msup>`,
    // |a − b|
    dist: (a, b) => `<mrow><mo stretchy="false">|</mo><mn>${a}</mn><mo>−</mo><mn>${b}</mn><mo stretchy="false">|</mo></mrow>`
};
const PROBLEMI = (({ math, n, o, u, fraz, rad, alla, dist }) => [
    {
        id: 'cubo', titolo: 'Viaggi cubici', segno: [452, 1236], vista: [450, 1470, 700], tocco: 'cubo', gioco: 'cubo', aiuto: true,
        testo: `<p>Due formichine sono su un cubo che ha lo spigolo lungo 10&nbsp;cm. Le due formichine si trovano su due vertici opposti del cubo.</p>
            <img class="di-giorno" src="imgs/quiz/cubo.webp" loading="lazy" width="1200" height="1048" alt="Un cubo con due formiche su vertici opposti"><img class="di-notte" src="imgs/quiz/cubo-notte.webp" loading="lazy" width="1200" height="1048" alt="Un cubo con due formiche su vertici opposti">`,
        domanda: `<p>Qual è la distanza minima che deve percorrere una formichina per raggiungere l'altra?</p>`,
        campo: { unita: 'cm', ok: v => Math.abs(v - Math.sqrt(500)) < 0.1, vicino: v => Math.abs(v - Math.sqrt(300)) < 0.1 ? 'Così attraverserebbe il cubo: le formichine camminano, non scavano.' : Math.abs(v - 10 - Math.sqrt(200)) < 0.1 || v === 30 ? 'Si può fare di meglio.' : '' }
    },
    {
        id: 'liguria', titolo: 'Cinematica ligure', segno: [1470, 1160], vista: [1360, 1190, 900], tocco: 'auto',
        testo: `<p>Aurelia parte alle ore 07:30 da Savona e, mantenendo una velocità media di 75&nbsp;km/h, raggiunge Genova alle ore 08:10. Si dirige poi alla volta di Rapallo alla velocità media di 60&nbsp;km/h e raggiunge la destinazione alle ore 08:30.</p>`,
        domanda: `<p>Qual è la velocità media di Aurelia lungo il tragitto che da Savona conduce fino a Rapallo?</p>`,
        scelte: [['42 km/h'], ['65 km/h'], ['67,5 km/h'], ['70 km/h', true], ['135 km/h']]
    },
    {
        id: 'soccorso', titolo: 'Soccorso in mare', segno: [1890, 1840], vista: [1850, 1800, 720], tocco: 'soccorso', gioco: 'soccorso', aiuto: true,
        testo: `<p>Il bagnino Nando è appostato sulla sua torretta quando avvista con il suo binocolo un bagnante in difficoltà. Rispetto al sistema di riferimento riportato in figura — dove l'asse <var>x</var> giace sulla linea della costa — il bagnante ha coordinate (0,&nbsp;40) e Nando ha coordinate (100,&nbsp;−40). Nando riesce a correre alla velocità di 4&nbsp;m/s e nuotare alla velocità di 2&nbsp;m/s.</p>
            <img class="di-giorno" src="imgs/quiz/soccorso.webp" loading="lazy" width="1200" height="919" alt="Il mare, la spiaggia e gli assi cartesiani: il bagnante è in acqua, Nando sulla torretta"><img class="di-notte" src="imgs/quiz/soccorso-notte.webp" loading="lazy" width="1200" height="919" alt="Il mare, la spiaggia e gli assi cartesiani: il bagnante è in acqua, Nando sulla torretta">`,
        domanda: `<p>In quale punto Nando si deve tuffare in mare per raggiungere il bagnante nel minor tempo possibile?</p>`,
        scelte: [['(0, 0)'], ['(20, 0)', true], ['(40, 0)'], ['(50, 0)'], ['(100, 0)']]
    },
    {
        id: 'cappelli', titolo: 'Indovinello dei cappelli', segno: [3335, 1478], vista: [3345, 1680, 640], tocco: 'cappelli', gioco: 'cappelli', aiuto: true,
        testo: `<p>Immaginate che ciascuna/o di voi abbia un cappello in testa. Ogni cappello può essere rosso o blu e c'è almeno un cappello rosso. Ciascuna/o di voi può vedere i cappelli altrui, ma non il proprio.</p>
            <p>Dopo una fase iniziale, in cui potete accordarvi sulla strategia da seguire, il gioco avrà inizio e non potrete più parlarvi. Ogni 30 secondi dopo il “via”, al suono di un fischietto, ciascuna/o di voi sceglie se fare un passo avanti. Se a farlo sono tutte e sole le persone con il cappello rosso, avete vinto! Se almeno una persona con il cappello blu fa un passo avanti, avete perso. Se almeno una persona con il cappello rosso rimane ferma, il gioco continua.</p>`,
        domanda: `<p>Quale strategia vi permette di vincere entro 2 minuti?</p>`,
        libera: true
    },
    {
        id: 'scacchi', titolo: 'Scacchi matti', segno: [3800, 985], vista: [3780, 1000, 900], gioco: 'scacchi', aiuto: true,
        testo: `<p>Il cavallo si muove sulla scacchiera di due caselle nella direzione di una riga o di una colonna e di una casella in una direzione perpendicolare a quella precedente, disegnando una “L”. La regina si muove su una scacchiera di un numero qualsiasi di caselle nella direzione di una riga, di una colonna o di una diagonale; questo la rende il pezzo più potente.</p>
            <p>Una circonferenza di raggio <var>r</var> attorno a un pezzo sulla scacchiera è formata dalle caselle che esso può raggiungere in <var>r</var> mosse, dove <var>r</var> è un numero naturale.</p>`,
        domanda: `<p>Colorate sulla prima scacchiera la circonferenza di raggio 2 attorno al cavallo che si trova nella casella B2.</p>
            <p>Colorate sulla seconda scacchiera la circonferenza di raggio 2 attorno alla regina che si trova nella casella B2.</p>`
    },
    {
        id: 'mucche', titolo: 'Mucche saltellanti', segno: [2800, 1196], vista: [2800, 1270, 760], tocco: 'mucca1', gioco: 'mucche',
        testo: `<p>Considerate la seguente ipotetica situazione. Tre mucche — una gialla, una rossa e una blu — si trovano in prossimità di un filo di recinzione elettrificato. Ad un'estremità del filo si trova un contadino, mentre dall'altra il giovane Albert. Un impulso elettrico attraversa il filo alla velocità della luce, partendo dal contadino e diretto verso Albert. Quando le mucche sono raggiunte dall'impulso, saltano! Per semplicità, si supponga la velocità della luce pari a 300&nbsp;000&nbsp;km/s e si supponga che il contadino, le tre mucche e Albert siano equispaziati, alla distanza di 300&nbsp;000&nbsp;km l'uno dell'altro, come illustrato in figura.</p>
            <img class="di-giorno" src="imgs/quiz/mucche.webp" loading="lazy" width="1200" height="462" alt="Il contadino, la mucca gialla, la rossa, la blu e Albert, in fila a 300 000 km l'uno dall'altro"><img class="di-notte" src="imgs/quiz/mucche-notte.webp" loading="lazy" width="1200" height="462" alt="Il contadino, la mucca gialla, la rossa, la blu e Albert, in fila a 300 000 km l'uno dall'altro">`,
        domanda: `<p>In quale ordine il contadino vede saltare le tre mucche? In quale ordine le vede saltare il giovane Albert?</p>`,
        // the place of each cow; cows seen together have the same place
        ordine: { chi: [['Il contadino', [1, 2, 3]], ['Albert', [1, 1, 1]]], cosa: ['gialla', 'rossa', 'blu'] }
    },
    {
        id: 'tempo', titolo: 'Magici viaggi nel tempo', segno: [402, 446], vista: [400, 470, 760], tocco: 'tempo', gioco: 'tempo', aiuto: true,
        testo: `<p>Hermione percorre un lungo corridoio rettilineo nel castello di Hogwarts alla velocità costante di 1&nbsp;passo al secondo. Trascorsi 10&nbsp;s dall'inizio della camminata Hermione inverte lo scorrere del tempo tramite una GiraTempo, un particolare congegno magico, e continua a camminare “in avanti” nello spazio ma “all'indietro” nel tempo.</p>`,
        domanda: `<p>A quanti passi di distanza da se stessa la versione di Hermione che procede in avanti nel tempo vede la sua copia, che viaggia invece all'indietro nel tempo, dopo 3&nbsp;s dall'inizio della camminata?</p>`,
        campo: { unita: 'passi', ok: v => v === 14, vicino: v => v === 17 ? 'La copia è lì. Ma la distanza da Hermione?' : '' }
    },
    {
        id: 'fascia', titolo: 'La fascia', segno: [598, 238], vista: [780, 760, 1250], gioco: 'fascia', aiuto: true,
        testo: `<p>Immaginate che la terra sia perfettamente sferica e che intorno all'equatore sia stata disposta una fascia aderente. La fascia viene allungata di un metro e sistemata in modo che ogni suo punto si trovi alla stessa altezza rispetto alla superficie terrestre, come un anello intorno al pianeta.</p>
            <img class="di-giorno" src="imgs/quiz/fascia.webp" loading="lazy" width="1200" height="1149" alt="La Terra con la fascia gialla e gli animali"><img class="di-notte" src="imgs/quiz/fascia-notte.webp" loading="lazy" width="1200" height="1149" alt="La Terra con la fascia gialla e gli animali">`,
        domanda: `<p>Indicate quale/i tra i seguenti animali riescono a passare sotto la fascia. Più di una risposta può essere corretta.</p>`,
        scelte: [['Una pulce', true], ['Un topolino', true], ['Un gattino', true], ['Una capra']], piu: true
    },
    {
        id: 'bosco', titolo: 'Il bosco incantato', segno: [1262, 590], vista: [1250, 700, 780], tocco: 'coniglio', gioco: 'bosco', aiuto: true,
        testo: `<p>Un sentiero del bosco incantato cambia ogni giorno. Il primo giorno è un segmento lungo 100&nbsp;m, il secondo giorno si divide in tre parti uguali il segmento e si sostituisce la parte centrale con due segmenti uguali (come due lati di un triangolo equilatero). Il giorno successivo si ripete questa procedura su tutti i segmenti, e così via…</p>
            <img class="di-giorno" src="imgs/quiz/bosco.webp" loading="lazy" width="1200" height="919" alt="Il sentiero nei primi tre giorni"><img class="di-notte" src="imgs/quiz/bosco-notte.webp" loading="lazy" width="1200" height="919" alt="Il sentiero nei primi tre giorni">`,
        domanda: `<p>Un topolino percorre tutti i giorni il sentiero per andare a scuola. Se oggi è il primo giorno, e quindi percorre 100&nbsp;m, quanta strada percorrerà il quarto giorno?</p>`,
        campo: { unita: 'm', ok: v => Math.abs(v - 6400 / 27) < 0.6, vicino: v => Math.abs(v - 1600 / 9) < 0.6 ? 'Questo è il terzo giorno.' : Math.abs(v - 25600 / 81) < 0.6 ? 'Questo è il quinto giorno.' : '' }
    },
    {
        id: 'orso', titolo: "L'orso", segno: [1748, 470], vista: [1660, 480, 620], tocco: 'orso', gioco: 'orso', aiuto: true,
        testo: `<p>Un orso, partendo dal punto <var>P</var>, cammina per un chilometro verso sud. Poi cambia direzione e cammina per un chilometro verso est. Poi gira di nuovo a sinistra e cammina per un chilometro verso nord, e arriva esattamente al punto <var>P</var> da cui è partito.</p>`,
        domanda: `<p>Di che colore è l'orso?</p>`,
        campo: { parola: true, ok: v => /^(bianc[oa]|white)$/i.test(v), vicino: v => /ros/i.test(v) ? 'Quello del disegno, sì. Ma quello che torna in P?' : '' }
    },
    {
        id: 'radice', titolo: 'Radice di 3', segno: [2560, 520], vista: [2480, 380, 780], gioco: 'radice',
        testo: `<p>Sul foglio qui sotto è rappresentato un segmento di lunghezza 1.</p>`,
        domanda: `<p>Disegna due punti che distano ${math(rad(3))}, utilizzando squadra e compasso.</p>`
    },
    {
        id: 'strade', titolo: 'Geometria a Geometropoli', segno: [2665, 655], vista: [3050, 700, 1000], tocco: 'blu', gioco: 'strade', aiuto: true,
        testo: `<p>A Geometropoli le strade sono tutte perpendicolari tra loro e suddividono la città in isolati quadrati, tutti identici tra loro, di lato 100&nbsp;m. Gli incroci sono identificati da un sistema di coordinate cartesiane, orientato come in figura.</p>
            <p>Gli abitanti di Geometropoli misurano la distanza tra due incroci non in linea d'aria ma come lo spazio che bisogna percorrere per dirigersi da un incrocio all'altro spostandosi lungo il reticolo di strade della città.</p>
            <p>I Geometropolitani, amanti della precisione e delle regole, hanno installato in città due semafori intelligenti, che multano automaticamente i veicoli che transitano con il rosso. I due semafori sono locati presso due distinti incroci, di coordinate (2,&nbsp;2) e (8,&nbsp;4) rispettivamente, e sono rappresentati in figura.</p>`,
        domanda: `<p>Quanto distano i due semafori secondo i Geometropolitani?</p>`,
        scelte: [[math(rad(800), u('m'))], ['600 m'], [math(n(20), rad(10), u('m'))], ['700 m'], ['800 m', true]]
    },
    {
        id: 'alfabeto', titolo: 'Distanza letterale', segno: [3140, 285], vista: [3200, 330, 900], gioco: 'alfabeto', aiuto: true,
        testo: `<p>Associamo un numero naturale a ogni lettera dell'alfabeto, in questo modo:</p>
            <p class="formula">A = 1, B = 2, C = 3, …, Z = 26.</p>
            <p>La distanza tra due parole con lo stesso numero di lettere si ottiene sommando:</p>
            <ul class="passi">
                <li data-n="0.">il valore assoluto della differenza tra le prime lettere di ciascuna parola;</li>
                <li data-n="1.">il valore assoluto della differenza tra le seconde lettere di ciascuna parola, diviso per 26;</li>
                <li data-n="2.">il valore assoluto della differenza tra le terze lettere di ciascuna parola, diviso per 26<sup>2</sup>;</li>
                <li data-n="…"></li>
                <li data-n="n.">il valore assoluto della differenza tra le n-esime lettere di ciascuna parola, diviso per 26<sup>n</sup>.</li>
            </ul>
            <p>Per esempio, la distanza tra <em>LUOGO</em> e <em>TEMPO</em> è (circa):</p>
            <p class="formula">${math(dist(12, 20), o('+'), fraz(dist(21, 5), n(26)), o('+'), fraz(dist(15, 13), alla(26, 2)), o('+'), fraz(dist(7, 16), alla(26, 3)), o('+'), n(0), o('='))}<br>
            ${math(o('='), n(8), o('+'), fraz(n(16), n(26)), o('+'), fraz(n(2), n(676)), o('+'), fraz(n(9), n(17576)), o('='), n('8,62'))}</p>`,
        domanda: `<p>Qual è la parola più vicina a <em>VENTO</em> tra <em>ACQUA</em>, <em>TERRA</em> e <em>FUOCO</em>?</p>`,
        scelte: [['ACQUA'], ['TERRA', true], ['FUOCO']]
    },
    {
        id: 'triangolo', titolo: "Un'acuta divisione", segno: [3990, 470], vista: [3900, 420, 760], gioco: 'triangolo',
        testo: `<p>Sul foglio qui sotto è rappresentato un triangolo ottusangolo.</p>`,
        domanda: `<p>Dividete con dei segmenti il triangolo in triangoli acutangoli.</p>`
    }
])(MAT);

// Details hidden in the drawing: name, clue, what they say once found, place, radius
const TESORI = [
    { id: 'squalo', nome: 'Lo squalo', indizio: 'Nelle acque più scure qualcosa affiora, ma non è uno scoglio.', at: [112, 1763], r: 45 },
    { id: 'gatto', nome: 'Il gatto astronauta', indizio: 'Fa le fusa dove nessuno può sentirle.', at: [2728, 140], r: 50 },
    { id: 'trex', nome: 'Il T. rex', indizio: 'È in ritardo di 66 milioni di anni e si nasconde tra gli alberi.', at: [1779, 287], r: 40 },
    { id: 'coniglio', nome: 'Il coniglio bianco', indizio: 'Nel bosco incantato, chi arriva sempre in ritardo?', at: [992, 632], r: 60 },
    { id: 'pianta', nome: 'La pianta carnivora', indizio: 'Un tubo verde ce l’ha già. Lei aspetta poco più in là, dietro la collina.', at: [2176, 228], r: 36 },
    { id: 'treccia', nome: 'La treccia di Raperonzolo', indizio: 'Una torre degli scacchi con un modo insolito per salire.', at: [3562, 985], r: 45 },
    { id: 'greco', nome: 'Il greco che scende', indizio: 'Temete i doni: da dentro questo sta uscendo qualcuno.', at: [4030, 1250], r: 40 },
    { id: 'pi', nome: 'Pi greco', indizio: 'Un numero che non finisce mai, sospeso nel cielo.', at: [1737, 187], r: 45 },
    { id: 'paracadute', nome: 'Il paracadutista', indizio: 'Scende piano tra le montagne: merito dell’aria.', at: [516, 138], r: 60 },
    { id: 'rapito', nome: 'Il rapito', indizio: 'Per lui la gravità ha cambiato verso.', at: [2303, 167], r: 36 },
    { id: 'castello', nome: 'Il castello di sabbia', indizio: 'Una fortezza che durerà fino alla prossima marea.', at: [2116, 1805], r: 42 },
    { id: 'nido', nome: 'Chi abita sugli alberi', indizio: 'Ha scelto l’attico, con vista sulla spiaggia.', at: [2925, 1904], r: 42 },
    { id: 'farfalla', nome: 'La farfalla azzurra', indizio: 'Un battito d’ali vicino al bosco incantato. Chissà dove scoppierà un uragano.', at: [925, 512], r: 36 },
    { id: 'asino', nome: 'L’asino', indizio: 'Guarda le mucche saltare, da lontano, e non si scompone.', at: [2600, 1010], r: 55 },
    { id: 'escursionista', nome: 'L’escursionista', indizio: 'Ha seguito i segni bianchi e rossi fin lassù.', at: [4095, 1532], r: 65 },
    { id: 'pozzo', nome: 'Il pozzo', indizio: 'Tra le torri e il deserto: qui un sasso misura la profondità cadendo.', at: [4128, 862], r: 42 },
    // These come out only at night
    { id: 'tenda', nome: 'Il bivacco', indizio: 'C’è chi dorme in quota, sotto le stelle. La luce è ancora accesa.', at: [885, 128], r: 45, notte: true },
    { id: 'gufo', nome: 'Il gufo', indizio: 'Due occhi gialli tra i rami più scuri. Di giorno sono chiusi.', at: [856, 226], r: 32, notte: true },
    { id: 'fantasma', nome: 'Il fantasma del castello', indizio: 'Passa attraverso i muri, ma preferisce i tetti della scuola di magia.', at: [128, 448], r: 50, notte: true },
    { id: 'medusa', nome: 'La medusa', indizio: 'Dove l’acqua è più profonda, qualcuno la luce se la fa da sé.', at: [172, 1990], r: 48, notte: true },
    { id: 'orsa', nome: 'L’Orsa Maggiore', indizio: 'Sette stelle sopra le cime. L’orso rosa la guarda spesso.', at: [1262, 44], r: 70, notte: true },
    { id: 'lanterna', nome: 'Il topolino con la lanterna', indizio: 'Va a scuola anche quando è buio, lungo il sentiero che cambia ogni giorno.', at: [1196, 662], r: 55, notte: true }
];
