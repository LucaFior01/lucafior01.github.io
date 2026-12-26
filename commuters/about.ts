// The "About" dialog.

import type { Language } from "../website/shared/words";
import { formatNumber, formatShare } from "../website/shared/words";
import { at, type Data } from "./data";

const MATRIX = "https://www.istat.it/notizia/matrice-di-pendolarismo-per-lavoro/";
const METHOD = "https://www.istat.it/wp-content/uploads/2025/10/Nota-metodologica-Pendolarismo-per-lavoro-2021_1.pdf";
const AREAS = "https://www.istat.it/comunicato-stampa/la-nuova-geografia-dei-sistemi-locali-del-lavoro-anno-2021/";
const LICENCE = "https://creativecommons.org/licenses/by/4.0/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/commuters";
const link = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export function about(lang: Language, data: Data): string {
  const total = formatNumber(lang, data.commuters.reduce((sum, people) => sum + people, 0));
  const share = (value: number): string => formatShare(lang, value);
  const step = at(data.steps.filter(({ threshold }) => threshold === 0.25), 0);
  const finest = at(data.steps, 0);
  const last = at(data.steps, data.steps.length - 1);
  const areas = (each: typeof step): string => formatNumber(lang, each.main.length);
  const ties = share(step.ties.length / data.commuters.length);
  if (lang === "it") {
    return `
      <p>La mappa raggruppa i 7.904 comuni italiani usando solo gli spostamenti per lavoro, e mette il risultato accanto alle province.</p>
      <h3>Il metodo</h3>
      <p>All'inizio ogni comune è un'area. L'area che manda la quota più alta dei suoi pendolari verso un'altra si unisce a quella, poi si rifanno i conti, e così via. Ci si ferma quando nessuna area manda più della quota scelta con il cursore. Contano solo gli spostamenti: il metodo non sa nulla di province, regioni o distanze.</p>
      <p>Si guarda sempre l'area intera. Se da un paese si va a Pavia e da Pavia a Milano, il paese sta con Pavia. Va con Milano solo se ci va abbastanza gente da tutta l'area di Pavia. Spostando il cursore le aree si uniscono o si separano, ma nessun comune salta da un centro a un altro.</p>
      <p>Un'area con meno di 5.000 pendolari non conta come centro: si unisce a quella che ne attira di più, qualunque sia la quota. Le piccole isole fanno eccezione.</p>
      <p>I colori più tenui indicano i comuni quasi in parità: un'altra area attira almeno l'80% dei pendolari che escono verso la propria. Al 25% sono ${ties} dei comuni.</p>
      <h3>Che cosa si vede</h3>
      <p>Al 25% ci sono ${areas(step)} aree, e ${share(step.inside)} dei pendolari lavora in quella in cui vive. Con le 107 province è ${share(data.allProvincesInside)}. Al 15% le aree sono ${areas(last)}, più del doppio delle province, e ne trattengono ${share(last.inside)}: i confini seguono i pendolari meglio di quelli provinciali. In cambio le aree sono molto diverse per dimensione.</p>
      <h3>I limiti</h3>
      <ul>
        <li>I flussi sono stimati, non contati. L'ISTAT stima prima quelli tra province e poi li divide tra i comuni, il che può avvicinare queste aree alle province.</li>
        <li>Mancano gli spostamenti verso l'estero: i comuni vicini alla Svizzera sembrano più legati all'Italia di quanto siano.</li>
        <li>Conta chi va al lavoro almeno tre giorni a settimana e torna a casa ogni giorno, al 31 dicembre 2021. Mancano gli studenti.</li>
        <li>La quota è una scelta, non un risultato. Lo sono anche i 5.000 pendolari: con 2.000 o 10.000 il numero di aree cambia molto, i grandi centri quasi no.</li>
        <li>I grandi centri crescono: ogni comune che si unisce ne aumenta l'attrazione. Sotto il 15% circa Milano assorbe anche Novara e Vercelli.</li>
        <li>Qualche comune è staccato dal resto della sua area.</li>
        <li>Ripetendo il calcolo 100 volte con flussi alterati a caso, ${share(step.unsteady)} dei comuni lascia il suo centro in più di una prova su cinque. Le prove misurano solo il caso, non gli errori di stima dell'ISTAT.</li>
        <li>La mappa descrive dove si va a lavorare. Non dice come dovrebbero essere le province.</li>
      </ul>
      <h3>Le aree dell'ISTAT</h3>
      <p>L'ISTAT pubblica già aree di questo tipo, i ${link(AREAS, "sistemi locali del lavoro")}: 515 nel 2021, con regole fisse su dimensione e autocontenimento. Al 35% questa mappa ha un numero simile di aree, ${areas(finest)}, e ${share(finest.likeIstat)} dei pendolari vive dove le due coincidono. In più ci sono il cursore, i comuni quasi in parità e il confronto con le province.</p>
      <h3>Fonti</h3>
      <p>ISTAT, ${link(MATRIX, "Matrice di pendolarismo per lavoro 2021")} (${total} persone, ${link(METHOD, "nota metodologica")}), sistemi locali del lavoro 2021 e confini al 1° gennaio 2022, semplificati. Licenza ${link(LICENCE, "CC BY 4.0")}. Elaborazione propria, non approvata dall'ISTAT. ${link(CODE, "Codice e dati")}.</p>`;
  }
  return `
    <p>The map groups Italy's 7,904 towns using only trips to work, and sets the result beside the provinces.</p>
    <h3>Method</h3>
    <p>At first every town is an area. The area sending the largest share of its commuters to one other area joins it, the shares are worked out again, and so on. It stops when no area sends more than the share set with the slider. Only trips count: the method knows nothing about provinces, regions or distance.</p>
    <p>Shares are always those of the whole area. If people from a village go to Pavia, and people from Pavia go to Milan, the village is with Pavia. It goes with Milan only if enough people from all of Pavia's area do. Moving the slider joins or splits areas, but no town ever jumps from one centre to another.</p>
    <p>An area with fewer than 5,000 commuters is not a centre: it joins the one that draws most of them, whatever the share. Small islands are the exception.</p>
    <p>Fainter colours mark near-ties: another area draws at least 80% as many of the people leaving the town as its own area does. At 25% they are ${ties} of towns.</p>
    <h3>What it shows</h3>
    <p>At 25% there are ${areas(step)} areas, and ${share(step.inside)} of commuters work in the one where they live. For the 107 provinces it is ${share(data.allProvincesInside)}. At 15% there are ${areas(last)} areas, more than twice as many as provinces, and they still hold ${share(last.inside)}: these borders follow commuters better than the provinces' do. The price is areas of very different sizes.</p>
    <h3>Limits</h3>
    <ul>
      <li>The flows are estimated, not counted. ISTAT first estimates flows between provinces and then splits them among towns, which may pull these areas towards the provinces.</li>
      <li>Work abroad is missing: towns near Switzerland look more tied to Italy than they are.</li>
      <li>It counts people who go to work at least three days a week and return home daily, on 31 December 2021. Students are not included.</li>
      <li>The share is a choice, not a finding. So are the 5,000 commuters: at 2,000 or 10,000 the number of areas changes a lot, the large centres hardly do.</li>
      <li>Large centres grow: every town that joins adds to their pull. Somewhere below 15%, Milan takes in Novara and Vercelli too.</li>
      <li>A few towns are cut off from the rest of their area.</li>
      <li>In 100 runs with the flows altered at random, ${share(step.unsteady)} of towns leave their centre in more than one run in five. The runs measure chance only, not ISTAT's own estimation errors.</li>
      <li>The map describes where people go to work. It does not say what the provinces should be.</li>
    </ul>
    <h3>ISTAT's own areas</h3>
    <p>ISTAT already publishes areas of this kind, the ${link(AREAS, "sistemi locali del lavoro")}: 515 in 2021, with set rules on size and on how many people must live and work inside. At 35% this map has a similar number, ${areas(finest)}, and ${share(finest.likeIstat)} of commuters live where the two match. What it adds is the slider, the near-ties and the comparison with provinces.</p>
    <h3>Sources</h3>
    <p>ISTAT, ${link(MATRIX, "commuting matrix for work, 2021")} (${total} people, ${link(METHOD, "method note")}), sistemi locali del lavoro 2021, and boundaries of 1 January 2022, simplified. Licence ${link(LICENCE, "CC BY 4.0")}. My own processing, not endorsed by ISTAT. ${link(CODE, "Code and data")}.</p>`;
}
