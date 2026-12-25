// The "About" dialog.

import type { Language } from "../../shared/words";
import { formatNumber } from "../../shared/words";
import { valueOf, type Data } from "./data";

const FELICE = "https://ricerca.unich.it/handle/11564/672160";
const REPLY = "https://mpra.ub.uni-muenchen.de/59101/1/MPRA_paper_59101.pdf";
const GDP = "https://ec.europa.eu/eurostat/databrowser/view/nama_10r_2gdp/default/table";
const PEOPLE = "https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3popgdp/default/table";
const LICENCE = "https://creativecommons.org/licenses/by/4.0/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/maps/north-south";
const link = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export function about(lang: Language, { history, eurostat }: Data): string {
  // The largest disagreement between the two sources, in the last year both have.
  const [name, felice, other] = [lang === "it" ? "il Lazio" : "Lazio", valueOf(history, "12", 2011), formatNumber(lang, valueOf(eurostat, "12", 2011))];
  if (lang === "it") {
    return `
      <p>La mappa mostra il Pil per abitante delle 20 regioni, ai confini di oggi, con la media italiana uguale a 100. Una regione a 80 produce per abitante un quinto in meno della media.</p>
      <h3>Come leggerla</h3>
      <p>Il confronto è sempre con l'Italia dello stesso anno. Una regione può perdere terreno anche mentre si arricchisce, se le altre crescono di più. Il cursore va di dieci anni in dieci anni, con il 1938 al posto del 1941 e il 2024 alla fine.</p>
      <h3>I limiti</h3>
      <ul>
        <li>Fino al 1951 sono stime di uno studioso, Emanuele Felice. Dal 1961 sono dati ufficiali. Le stime del 1871, 1881, 1901, 1921 e 1931 si basano su meno dettagli.</li>
        <li>L'inizio è discusso. Vittorio Daniele e Paolo Malanima ${link(REPLY, "trovano un divario minore")} nell'Ottocento. Sul resto le due ricostruzioni sono vicine.</li>
        <li>Il 2024 viene da un'altra fonte. Per il 2011, ${name} è a ${felice} secondo Felice e a ${other} secondo Eurostat. Per questo il grafico si interrompe e nessuna variazione unisce le due fonti.</li>
        <li>Il Trentino-Alto Adige e parte del Friuli-Venezia Giulia entrarono in Italia dopo la prima guerra mondiale. Prima del 1921 sono tratteggiati.</li>
        <li>Il Pil per abitante misura quanto si produce in una regione, non quanto guadagna chi ci vive. Non tiene conto dei prezzi più bassi al Sud.</li>
        <li>La mappa mostra quando il divario si aprì, non perché.</li>
      </ul>
      <h3>Fonti</h3>
      <p>1871–2011: Emanuele Felice, ${link(FELICE, "The Roots of a Dual Equilibrium")}, Quaderni di Storia Economica 40, Banca d'Italia, 2017, tabella 1. 2000–2024: Eurostat, ${link(GDP, "Pil")} e ${link(PEOPLE, "popolazione")}, elaborazione mia. Confini: ISTAT, semplificati, ${link(LICENCE, "CC BY 4.0")}. ${link(CODE, "Codice e metodo")}.</p>`;
  }
  return `
    <p>The map shows GDP per person in Italy's 20 regions, at today's borders, with the Italian average set to 100. A region at 80 produces a fifth less per person than the average.</p>
    <h3>How to read it</h3>
    <p>The comparison is always with Italy in the same year. A region can lose ground while getting richer, if the others grow faster. The slider moves in steps of ten years, with 1938 in place of 1941 and 2024 at the end.</p>
    <h3>Limits</h3>
    <ul>
      <li>Up to 1951 these are one scholar's estimates, by Emanuele Felice. From 1961 they are official figures. The estimates for 1871, 1881, 1901, 1921 and 1931 rest on less detail.</li>
      <li>The start is disputed. Vittorio Daniele and Paolo Malanima ${link(REPLY, "find a smaller gap")} in the 19th century. For the rest the two reconstructions are close.</li>
      <li>2024 comes from another source. For 2011, ${name} is at ${felice} in Felice and at ${other} in Eurostat. So the chart breaks, and no change is ever counted across the two.</li>
      <li>Trentino-Alto Adige and part of Friuli-Venezia Giulia joined Italy after the First World War. They are hatched before 1921.</li>
      <li>GDP per person is what a region produces, not what its people earn. It is not corrected for lower prices in the South.</li>
      <li>The map shows when the gap opened, not why.</li>
    </ul>
    <h3>Sources</h3>
    <p>1871–2011: Emanuele Felice, ${link(FELICE, "The Roots of a Dual Equilibrium")}, Quaderni di Storia Economica 40, Bank of Italy, 2017, Table 1. 2000–2024: Eurostat, ${link(GDP, "GDP")} and ${link(PEOPLE, "population")}, my own calculation. Boundaries: ISTAT, simplified, ${link(LICENCE, "CC BY 4.0")}. ${link(CODE, "Code and method")}.</p>`;
}
