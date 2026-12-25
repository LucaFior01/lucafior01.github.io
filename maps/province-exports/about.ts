// The "About" dialog.

import type { Language } from "../../shared/words";

const DATA = "https://esploradati.istat.it/coeweb/databrowser/";
const DISTRICTS = "https://www.istat.it/comunicato-stampa/i-distretti-industriali-anno-2011/";
const LICENCE = "https://creativecommons.org/licenses/by/4.0/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/maps/province-exports";
const link = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export function about(lang: Language): string {
  if (lang === "it") {
    return `
      <p>La mappa mostra che cosa vende all'estero ognuna delle 107 province italiane, anno per anno dal 1995 al 2025.</p>
      <h3>Come si legge</h3>
      <ul>
        <li><strong>Primo prodotto:</strong> il gruppo di prodotti con la quota più alta dell'export della provincia.</li>
        <li><strong>Che cosa la distingue:</strong> il prodotto con il valore più alto di quota × logaritmo (quota ÷ quota dell'Italia). Deve essere insolito e insieme importante. Un semplice rapporto premierebbe prodotti minuscoli.</li>
        <li><strong>Un prodotto:</strong> la quota di ogni provincia nell'export italiano di quel prodotto.</li>
      </ul>
      <p>I prodotti sono i circa 120 gruppi della classificazione CPA, il massimo dettaglio che l'ISTAT pubblica per provincia. I nomi sono semplificati. Alcuni gruppi mescolano cose diverse: gli occhiali stanno con gli articoli medici, l'oro con l'alluminio e il rame.</p>
      <h3>I limiti</h3>
      <ul>
        <li>La provincia è quella in cui la merce è stata prodotta o lavorata. Se non si sa, è quella da cui è stata spedita o venduta.</li>
        <li>Conta il valore, non il lavoro. L'oro raffinato vale molto anche se dà poca occupazione, e segue il suo prezzo.</li>
        <li>Tra un anno e l'altro il primo prodotto può cambiare per poco. La scheda mostra i primi cinque.</li>
        <li>Una parte dell'export non è attribuita a nessuna provincia: il 2,6% nel 2025.</li>
        <li>L'ISTAT nasconde alcuni dati per tutelare singole imprese. Li conta sotto «altri prodotti in metallo» o «motori e pompe» di alcune province. La scheda lo segnala dal 2019, il primo anno in cui succede in questi dati.</li>
        <li>I confini sono quelli del 2022. Dove una provincia non esisteva ancora, la mappa lo dice. Le quattro province sarde soppresse sono state riunite a Sassari, Nuoro e Cagliari.</li>
        <li>Solo merci: mancano turismo, servizi e vendite al resto d'Italia. I valori sono a prezzi correnti.</li>
      </ul>
      <h3>I distretti industriali</h3>
      <p>I contorni sono i 141 distretti riconosciuti dall'ISTAT nel 2011, l'ultimo elenco trovato. L'export per distretto non è tra i dati pubblicati, quindi i contorni non portano cifre. Una scheda elenca un distretto se la provincia ha il suo centro principale o almeno un quarto dei suoi abitanti.</p>
      <h3>Fonti</h3>
      <p>ISTAT: ${link(DATA, "Statistiche del commercio estero")}, ${link(DISTRICTS, "distretti industriali 2011")}, sistemi locali del lavoro 2011 e confini al 1° gennaio 2022, semplificati. Licenza ${link(LICENCE, "CC BY 4.0")}. Elaborazione propria, non approvata dall'ISTAT. ${link(CODE, "Codice e dati")}.</p>`;
  }
  return `
    <p>The map shows what each of Italy's 107 provinces sells abroad, year by year from 1995 to 2025.</p>
    <h3>How to read it</h3>
    <ul>
      <li><strong>Biggest export:</strong> the product group with the largest share of the province's exports.</li>
      <li><strong>What sets it apart:</strong> the product with the highest value of share × logarithm of (share ÷ Italy's share). It has to be both unusual and large. A plain ratio would reward tiny products.</li>
      <li><strong>One product:</strong> each province's share of Italy's exports of that product.</li>
    </ul>
    <p>Products are the roughly 120 groups of the CPA classification, the finest detail ISTAT publishes by province. Their names are simplified. Some groups mix different things: glasses sit with medical supplies, gold with aluminium and copper.</p>
    <h3>Limits</h3>
    <ul>
      <li>The province is the one where goods were made or processed. If that isn't known, it is the one they were shipped or sold from.</li>
      <li>It counts value, not work. Refined gold is worth a lot with few jobs behind it, and follows the gold price.</li>
      <li>From one year to the next the biggest export can change by a hair. The card shows the top five.</li>
      <li>Some exports are assigned to no province: 2.6% in 2025.</li>
      <li>ISTAT hides a few figures to protect single firms. It counts them under “other metal products” or “engines and pumps” of some provinces. The card says so from 2019, the first year it happens in these data.</li>
      <li>Borders are those of 2022. Where a province did not exist yet, the map says so. Sardinia's four abolished provinces are joined back to Sassari, Nuoro and Cagliari.</li>
      <li>Goods only: no tourism, services or sales to the rest of Italy. Values are at current prices.</li>
    </ul>
    <h3>Industrial districts</h3>
    <p>The outlines are the 141 districts ISTAT recognised in 2011, the latest list found. Exports by district are not among the published data, so the outlines carry no figures. A card lists a district if the province has its main town or at least a quarter of its people.</p>
    <h3>Sources</h3>
    <p>ISTAT: ${link(DATA, "External trade statistics")}, ${link(DISTRICTS, "industrial districts 2011")}, local labour market areas 2011 and boundaries of 1 January 2022, simplified. Licence ${link(LICENCE, "CC BY 4.0")}. The processing is mine and not endorsed by ISTAT. ${link(CODE, "Code and data")}.</p>`;
}
