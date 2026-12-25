// The "About" dialog.

import type { Language } from "../../shared/words";
import { formatNumber, formatShare } from "../../shared/words";
import { at, type Data } from "./data";

const MATRIX = "https://www.istat.it/notizia/matrice-di-pendolarismo-per-lavoro/";
const METHOD = "https://www.istat.it/wp-content/uploads/2025/10/Nota-metodologica-Pendolarismo-per-lavoro-2021_1.pdf";
const AREAS = "https://www.istat.it/comunicato-stampa/la-nuova-geografia-dei-sistemi-locali-del-lavoro-anno-2021/";
const LICENCE = "https://creativecommons.org/licenses/by/4.0/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/maps/commuters";
const link = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export function about(lang: Language, data: Data): string {
  const total = formatNumber(lang, data.commuters.reduce((sum, people) => sum + people, 0));
  const share = (value: number): string => formatShare(lang, value);
  const step = at(data.steps.filter(({ count }) => count === 107), 0);
  const finest = at(data.steps, data.steps.length - 1);
  const uncertain = share(step.uncertain.length / data.commuters.length);
  if (lang === "it") {
    return `
      <p>La mappa raggruppa i 7.904 comuni italiani usando solo gli spostamenti per lavoro, e mette il risultato accanto alle province.</p>
      <h3>Il metodo</h3>
      <p>L'algoritmo di Leiden cerca gruppi di comuni con molti più spostamenti al loro interno di quanti ne farebbe prevedere la sola dimensione. Non sa nulla di province, regioni o distanze. Quante aree cercare è una scelta, non un risultato: per questo c'è un cursore.</p>
      <p>Per ogni passo sono stati fatti 100 calcoli con flussi leggermente alterati a caso. Il tratteggio indica i comuni che in più di uno su cinque hanno lasciato il centro principale della loro area: a 107 aree sono ${uncertain} dei comuni. Le prove misurano solo il caso, non gli errori di stima dell'ISTAT.</p>
      <h3>Che cosa si vede</h3>
      <p>Con 107 aree, ${share(step.inside)} dei pendolari lavora nell'area in cui vive. Con le 107 province è ${share(data.allProvincesInside)}: le province trattengono i pendolari altrettanto bene. ${share(at(step.moved, 0))} dei comuni finisce però con un'altra provincia.</p>
      <h3>I limiti</h3>
      <ul>
        <li>I flussi sono stimati, non contati. L'ISTAT stima prima quelli tra province e poi li divide tra i comuni, il che può avvicinare queste aree alle province.</li>
        <li>Mancano gli spostamenti verso l'estero: i comuni vicini alla Svizzera sembrano più legati all'Italia di quanto siano.</li>
        <li>Conta chi va al lavoro almeno tre giorni a settimana e torna a casa ogni giorno, al 31 dicembre 2021. Mancano gli studenti.</li>
        <li>Il metodo preferisce aree di peso simile. Vicini piccoli si uniscono anche con legami deboli, e le grandi città perdono i bordi.</li>
        <li>Le piccole isole con pochi pendolari restano da sole e non sono contate nel numero di aree.</li>
        <li>La mappa descrive dove si va a lavorare. Non dice come dovrebbero essere le province.</li>
      </ul>
      <h3>Le aree dell'ISTAT</h3>
      <p>L'ISTAT pubblica già aree di questo tipo, i ${link(AREAS, "sistemi locali del lavoro")}: 515 nel 2021, con regole fisse su dimensione e autocontenimento. A 515 aree, ${share(finest.likeIstat)} dei pendolari vive dove le due mappe coincidono.</p>
      <h3>Fonti</h3>
      <p>ISTAT, ${link(MATRIX, "Matrice di pendolarismo per lavoro 2021")} (${total} persone, ${link(METHOD, "nota metodologica")}), sistemi locali del lavoro 2021 e confini al 1° gennaio 2022, semplificati. Licenza ${link(LICENCE, "CC BY 4.0")}. Elaborazione propria, non approvata dall'ISTAT. ${link(CODE, "Codice e dati")}.</p>`;
  }
  return `
    <p>The map groups Italy's 7,904 towns using only trips to work, and sets the result beside the provinces.</p>
    <h3>Method</h3>
    <p>The Leiden algorithm looks for groups of towns with many more trips inside them than their size alone would predict. It knows nothing about provinces, regions or distance. How many areas to look for is a choice, not a finding, which is why there is a slider.</p>
    <p>Each step was calculated 100 more times with the flows altered a little at random. Hatching marks towns that left the main town of their area in more than one run in five: ${uncertain} of towns at 107 areas. The runs measure chance only, not ISTAT's own estimation errors.</p>
    <h3>What it shows</h3>
    <p>With 107 areas, ${share(step.inside)} of commuters work in the area where they live. With the 107 provinces it is ${share(data.allProvincesInside)}, so the provinces hold commuters about as well. Yet ${share(at(step.moved, 0))} of towns end up with another province.</p>
    <h3>Limits</h3>
    <ul>
      <li>The flows are estimated, not counted. ISTAT first estimates flows between provinces and then splits them among towns, which may pull these areas towards the provinces.</li>
      <li>Work abroad is missing: towns near Switzerland look more tied to Italy than they are.</li>
      <li>It counts people who go to work at least three days a week and return home daily, on 31 December 2021. Students are not included.</li>
      <li>The method prefers areas of similar weight. Small neighbours merge even on weak ties, and big cities lose their edges.</li>
      <li>Small islands with few commuters stay alone and are not counted in the number of areas.</li>
      <li>The map describes where people go to work. It does not say what the provinces should be.</li>
    </ul>
    <h3>ISTAT's own areas</h3>
    <p>ISTAT already publishes areas of this kind, the ${link(AREAS, "sistemi locali del lavoro")}: 515 in 2021, with set rules on size and on how many people must live and work inside. At 515 areas, ${share(finest.likeIstat)} of commuters live where the two maps match.</p>
    <h3>Sources</h3>
    <p>ISTAT, ${link(MATRIX, "commuting matrix for work, 2021")} (${total} people, ${link(METHOD, "method note")}), sistemi locali del lavoro 2021, and boundaries of 1 January 2022, simplified. Licence ${link(LICENCE, "CC BY 4.0")}. My own processing, not endorsed by ISTAT. ${link(CODE, "Code and data")}.</p>`;
}
