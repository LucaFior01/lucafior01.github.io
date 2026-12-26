// The "About" dialog.

import { formatNumber, formatShare, type Language } from "../website/shared/words";
import comparison from "./data/comparison.json";
import { KNOTS } from "./model";
import { PASSAGES } from "./words";

function table(lang: Language): string {
  const head = lang === "it" ? ["Passaggio", "Questa mappa", "Lo studio", "Correlazione"] : ["Passage", "This map", "The study", "Correlation"];
  const rows = Object.entries(comparison).map(([id, { map, study, correlation }]) => {
    const cells = [formatShare(lang, map, { digits: 1 }), formatShare(lang, study, { digits: 1 }), formatNumber(lang, correlation, { digits: 2 })];
    return `<tr><th scope="row">${PASSAGES[id]?.[lang] ?? id}</th>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;
  });
  return `<table><thead><tr>${head.map((word) => `<th scope="col">${word}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

const link = (url: string, name: string): string => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
const BACI = link("https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37", "CEPII BACI");
const STUDY = link("https://doi.org/10.1038/s41467-025-65403-w", "Verschuur, Lumma, Hall (2025)");
const STUDY_DATA = link("https://zenodo.org/records/19663059", "Zenodo");
const PORTS = link("https://zenodo.org/records/4146993", "Verschuur (2020)");
const LANES = link("https://pypi.org/project/searoute/", "searoute");
const CERDI = link("https://zenodo.org/records/240493", "CERDI-seadistance");

export function about(lang: Language): string {
  return lang === "it" ? italian() : english();
}

function english(): string {
  return `
    <p>If ships cannot use a passage, whose trade takes the long way round, and whose has no way out at all?</p>
    <h3>How it works</h3>
    <p>Ships take the shortest open route over a network of sea lanes. Closing a passage removes it, and your browser finds every route again. Each pair of countries counts by the value of its trade by sea in 2024. A country with several coasts splits its trade between them: more to large ports, and more to the coast nearer the other country. The split stays the same when a passage closes. Days assume ${KNOTS} knots.</p>
    <h3>What it does not say</h3>
    <ul>
      <li>It measures distance, not money: no prices, freight rates, shortages or queues.</li>
      <li>Nobody changes supplier or port, and no goods switch to trains, trucks or pipelines.</li>
      <li>The part of each country's trade that goes by sea is known. For each pair of countries it is our estimate.</li>
      <li>Countries without a coast are given the ports of one neighbour, chosen by us.</li>
      <li>Arctic routes are left out. The Kiel Canal is not in the lanes, so closing the Danish straits closes the Baltic completely.</li>
      <li>It shows trade in 2024, before Hormuz was mostly shut on 28 February 2026.</li>
    </ul>
    <h3>How far to trust it</h3>
    <p>${STUDY} modelled how much trade needs each strait, with ports, roads and shipping costs. The table shows the share of the world's sea trade that needs each passage, and how closely the countries' shares agree (1 is perfect). The map counts too much trade through Panama, Suez and Gibraltar, and too little through the Turkish straits. The comparison is not fully independent: the sea shares come from the same authors. We also added the preference for nearer coasts after a first comparison put twice the study's trade through Panama.</p>
    ${table("en")}
    <p>The lengths of the routes were checked against ${CERDI}: over 16,000 pairs of countries, half our routes are shorter and half longer, and 88% are within 10%.</p>
    <h3>Sources</h3>
    <ul>
      <li>Trade between countries, 2024: ${BACI}, January 2026 edition, Etalab 2.0 licence.</li>
      <li>Part of trade that goes by sea, 2022: Verschuur and Hall, ${STUDY_DATA}, CC BY 4.0.</li>
      <li>Trade of each port, 2019: ${PORTS}, CC BY 4.0. Places of the ports: World Port Index, US National Geospatial-Intelligence Agency.</li>
      <li>Sea lanes: Oak Ridge National Laboratory (2000), extended by Eurostat and by the ${LANES} package. No licence is stated for the lines themselves.</li>
      <li>Outlines of countries: Natural Earth, public domain.</li>
    </ul>`;
}

function italian(): string {
  return `
    <p>Se le navi non possono usare un passaggio, chi deve fare il giro lungo, e chi resta del tutto senza via d'uscita?</p>
    <h3>Come funziona</h3>
    <p>Le navi seguono la rotta aperta più breve su una rete di rotte marittime. Chiudere un passaggio lo toglie dalla rete, e il browser ricalcola ogni rotta. Ogni coppia di paesi pesa per il valore del suo commercio via mare nel 2024. Un paese con più coste divide il commercio tra di esse: di più ai porti grandi, e di più alla costa più vicina all'altro paese. La divisione non cambia quando un passaggio chiude. I giorni sono calcolati a ${KNOTS} nodi.</p>
    <h3>Che cosa non dice</h3>
    <ul>
      <li>Misura distanze, non denaro: niente prezzi, noli, carenze o code.</li>
      <li>Nessuno cambia fornitore o porto, e nessuna merce passa a treni, camion o condotte.</li>
      <li>La parte del commercio di ogni paese che va via mare è nota. Per ogni coppia di paesi è una nostra stima.</li>
      <li>Ai paesi senza coste sono assegnati i porti di un vicino, scelto da noi.</li>
      <li>Le rotte artiche sono escluse. Il canale di Kiel manca dalla rete, quindi chiudere gli stretti danesi chiude del tutto il Baltico.</li>
      <li>Mostra il commercio del 2024, prima che Hormuz fosse quasi del tutto chiuso il 28 febbraio 2026.</li>
    </ul>
    <h3>Quanto fidarsi</h3>
    <p>${STUDY} hanno stimato quanto commercio ha bisogno di ogni stretto, con porti, strade e costi di trasporto. La tabella mostra la quota del commercio mondiale via mare che ha bisogno di ogni passaggio, e quanto concordano le quote dei paesi (1 è perfetto). La mappa conta troppo commercio attraverso Panama, Suez e Gibilterra, e troppo poco attraverso gli stretti turchi. Il confronto non è del tutto indipendente: le quote via mare vengono dagli stessi autori. Inoltre abbiamo aggiunto la preferenza per la costa più vicina dopo che un primo confronto dava a Panama il doppio del commercio dello studio.</p>
    ${table("it")}
    <p>La lunghezza delle rotte è stata confrontata con ${CERDI}: su 16.000 coppie di paesi, metà delle nostre rotte è più corta e metà più lunga, e l'88% differisce meno del 10%.</p>
    <h3>Fonti</h3>
    <ul>
      <li>Commercio tra paesi, 2024: ${BACI}, edizione di gennaio 2026, licenza Etalab 2.0.</li>
      <li>Parte del commercio che va via mare, 2022: Verschuur e Hall, ${STUDY_DATA}, CC BY 4.0.</li>
      <li>Commercio di ogni porto, 2019: ${PORTS}, CC BY 4.0. Posizione dei porti: World Port Index, National Geospatial-Intelligence Agency degli Stati Uniti.</li>
      <li>Rotte marittime: Oak Ridge National Laboratory (2000), estese da Eurostat e dal pacchetto ${LANES}. Per le linee non è indicata alcuna licenza.</li>
      <li>Confini dei paesi: Natural Earth, pubblico dominio.</li>
    </ul>`;
}
