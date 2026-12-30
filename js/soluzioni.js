// For whoever teaches. The two codes are only a curtain: anyone who opens this file can read them.
//   aiuti      opens the experiments that show more
//   soluzioni  opens everything: experiments, solutions, and the answers given, in the notebook
// Typed in a problem they open that problem, typed in the notebook they open all of them, until the page is closed.
const CODICI = { aiuti: 'bussola', soluzioni: 'vetta' };

const SOLUZIONI = (({ math, n, o, u, fraz, rad, alla }) => {
    const x = o('·'), eq = o('='), ca = o('≈'), plus = o('+');
    return {
        cubo: `<p>Si apre il cubo: due facce vicine formano un rettangolo di 20&nbsp;cm per 10&nbsp;cm, e la strada più corta è la sua diagonale.</p>
            <p class="formula">${math(`<msqrt>${alla(20, 2)}${plus}${alla(10, 2)}</msqrt>`, eq, n(10), rad(5), ca, n('22,4'), u('cm'))}</p>`,
        liguria: `<p>Savona–Genova: 40 minuti a 75&nbsp;km/h, cioè 50&nbsp;km. Genova–Rapallo: 20 minuti a 60&nbsp;km/h, cioè 20&nbsp;km. In tutto 70&nbsp;km in un’ora: <b>70&nbsp;km/h</b>.</p>
            <p>La media delle due velocità, 67,5&nbsp;km/h, non va bene: i due tratti non durano lo stesso tempo.</p>`,
        soccorso: `<p>Se Nando si tuffa in (<var>x</var>,&nbsp;0) impiega</p>
            <p class="formula">${math('<mi>t</mi>', eq, fraz(`<msqrt><msup><mrow>${o('(')}${n(100)}<mo>−</mo><mi>x</mi>${o(')')}</mrow><mn>2</mn></msup>${plus}${alla(40, 2)}</msqrt>`, n(4)), plus, fraz(`<msqrt><msup><mi>x</mi><mn>2</mn></msup>${plus}${alla(40, 2)}</msqrt>`, n(2)))}</p>
            <p>Il valore più piccolo, circa 44,7&nbsp;s, è per <var>x</var>&nbsp;=&nbsp;20: il punto è <b>(20,&nbsp;0)</b>. Andare dritto non conviene: a nuoto è più lento, quindi allunga la corsa. La luce fa lo stesso quando passa dall’aria all’acqua.</p>`,
        cappelli: `<p>Chi vede <var>n</var> cappelli rossi fa un passo avanti al fischio <var>n</var>&nbsp;+&nbsp;1, se nessuno si è mosso prima.</p>
            <p>Con un solo cappello rosso, chi lo porta ne vede zero: sa che è il suo e parte al primo fischio. Se al primo nessuno si muove, i rossi sono almeno due: chi ne vede uno solo capisce di avere l’altro, e così via. Con <var>R</var> cappelli rossi si vince al fischio <var>R</var>: entro 2 minuti se sono al massimo 4.</p>`,
        scacchi: `<p>Il cavallo arriva in due mosse sulle caselle colorate a sinistra. La regina arriva ovunque in due mosse: la sua circonferenza è formata da tutte le caselle che non raggiunge con una sola.</p>`,
        mucche: `<p>Le mucche saltano dopo 1, 2 e 3 secondi. L’immagine di ogni salto deve però tornare al contadino, che le vede dopo 2, 4 e 6 secondi: <b>gialla, rossa, blu</b>.</p>
            <p>Verso Albert le immagini viaggiano insieme all’impulso: arrivano tutte dopo 4 secondi, e lui le vede saltare <b>tutte insieme</b>.</p>`,
        tempo: `<p>Dopo 3&nbsp;s Hermione è a 3 passi dall’inizio. La sua copia ha camminato 10&nbsp;s in avanti nel tempo e 7&nbsp;s all’indietro: è a 17 passi. Le separano <b>14 passi</b>.</p>`,
        fascia: `<p>Se il raggio cresce di <var>h</var>, la circonferenza cresce di 2π<var>h</var>, qualunque sia il raggio.</p>
            <p class="formula">${math('<mi>h</mi>', eq, fraz(n(1) + u('m'), n(2) + '<mi>π</mi>'), ca, n(16), u('cm'))}</p>
            <p>Passano la <b>pulce</b>, il <b>topolino</b> e il <b>gattino</b>. La capra no.</p>`,
        bosco: `<p>Ogni giorno ciascun segmento diventa 4 segmenti lunghi un terzo: la strada si moltiplica per 4/3. Dal primo al quarto giorno succede tre volte.</p>
            <p class="formula">${math(n(100), x, `<msup><mrow>${o('(')}${fraz(n(4), n(3))}${o(')')}</mrow><mn>3</mn></msup>`, eq, fraz(n(6400), n(27)), ca, n(237), u('m'))}</p>`,
        orso: `<p>Il giro si chiude se <var>P</var> è il polo Nord: l’orso è <b>bianco</b>. Si chiude anche vicino al polo Sud, dove il chilometro verso est fa un giro completo intorno al polo, ma lì di orsi non ce ne sono.</p>`,
        radice: `<p>Due circonferenze di raggio 1, centrate negli estremi del segmento. I punti in cui si incontrano distano ${math(rad(3))}: ognuno forma con il segmento un triangolo equilatero, alto ${math(fraz(rad(3), n(2)))}.</p>`,
        strade: `<p>Bisogna fare 8&nbsp;−&nbsp;2&nbsp;=&nbsp;6 isolati in orizzontale e 4&nbsp;−&nbsp;2&nbsp;=&nbsp;2 in verticale, in qualsiasi ordine: 8 isolati, <b>800&nbsp;m</b>.</p>`,
        alfabeto: `<p>Conta quasi solo la prima lettera: V&nbsp;=&nbsp;22, A&nbsp;=&nbsp;1, T&nbsp;=&nbsp;20, F&nbsp;=&nbsp;6.</p>
            <p>ACQUA dista circa 21,08, FUOCO circa 16,62, <b>TERRA</b> circa 2,01.</p>`,
        triangolo: `<p>Ne bastano sette. Da un vertice ottuso deve partire almeno un segmento, che non può arrivare fino al lato opposto: lì formerebbe un altro angolo non acuto. Si ferma allora in un punto interno, da cui ne partono almeno cinque.</p>`
    };
})(MAT);
