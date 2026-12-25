// The "About" text: what the map shows, how, its limits and its sources.

import type { Language } from "../../shared/words";

const OMI = "https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni/omi/banche-dati/quotazioni-immobiliari";
const MEF = "https://www1.finanze.gov.it/finanze/analisi_stat/public/index.php?opendata=yes";
const ISTAT = "https://www.istat.it/notizia/confini-delle-unita-amministrative-a-fini-statistici-al-1-gennaio-2018-2/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/maps/house-prices";

export function about(lang: Language, prices: string, incomes: number): string {
  const [year, half] = prices.split("/");
  return lang === "it"
    ? `
<p>Quanti anni di reddito servono per comprare una casa di 80 m² in ogni comune italiano? E quanta parte del reddito se ne va in affitto?</p>
<h3>Metodo</h3>
<p>L'Osservatorio del Mercato Immobiliare (OMI) divide ogni comune in zone e per ognuna indica un prezzo minimo e uno massimo. Per ogni zona prendiamo il punto medio per le abitazioni civili, o per quelle economiche dove non ce ne sono, nello stato di conservazione più comune. Il prezzo del comune è la media semplice delle sue zone, senza quelle rurali, a meno che non ci sia altro. Lo dividiamo per il reddito medio dichiarato per contribuente.</p>
<p>In alcune province gli affitti sono per metro quadro netto, in altre per metro quadro lordo. Quelli netti sono moltiplicati per 0,85 per renderli confrontabili: è una nostra ipotesi.</p>
<h3>Limiti</h3>
<ul>
<li>Il reddito è per contribuente, non per famiglia. A una coppia con due redditi serve circa la metà degli anni.</li>
<li>Il reddito dichiarato non comprende il lavoro nero né i redditi tassati all'estero. Può spiegare i redditi molto bassi di alcuni paesi al confine con la Svizzera.</li>
<li>In una media semplice una zona piccola conta quanto una grande. A Roma e Milano il centro costa molto più della media.</li>
<li>I prezzi OMI sono intervalli per case ordinarie, non vendite reali né una stima del valore di una casa.</li>
<li>Alcuni comuni colpiti dai terremoti del 2009 e del 2016 non hanno quotazioni.</li>
</ul>
<h3>Fonti</h3>
<ul>
<li>Prezzi e affitti, ${half}° semestre ${year}: nostre elaborazioni su dati <a href="${OMI}">Agenzia delle Entrate – OMI</a>.</li>
<li>Redditi, anno d'imposta ${incomes}: <a href="${MEF}">Ministero dell'Economia e delle Finanze</a>, CC BY 3.0 IT.</li>
<li>Confini: <a href="${ISTAT}">ISTAT</a>, CC BY 4.0, semplificati e aggiornati al 1° gennaio 2025.</li>
</ul>
<p><a href="${CODE}">Codice e dati</a></p>`
    : `
<p>How many years of income does an 80 m² home cost in each Italian town? And how much of an income goes on rent?</p>
<h3>Method</h3>
<p>Italy's property market observatory (OMI) divides each town into zones and gives a lowest and a highest price for each. For every zone we take the middle of the range for ordinary homes, or economic ones where there are none, in the most common condition. A town's price is the plain average of its zones, leaving out rural ones unless there is nothing else. We divide it by the average declared income per taxpayer.</p>
<p>Some provinces quote rents per net square metre and others per gross one. Net rents are multiplied by 0.85 to compare them, which is our assumption.</p>
<h3>Limits</h3>
<ul>
<li>Income is per taxpayer, not per household. A couple with two incomes needs about half the years.</li>
<li>Declared income misses undeclared work and income taxed abroad. This may explain the very low incomes of some villages on the Swiss border.</li>
<li>In a plain average a small zone counts as much as a large one. In Rome and Milan the centre costs far more than the average.</li>
<li>OMI's prices are ranges for ordinary homes, not actual sales, and not a valuation of any home.</li>
<li>Some towns hit by the 2009 and 2016 earthquakes have no prices.</li>
</ul>
<h3>Sources</h3>
<ul>
<li>Prices and rents, ${half === "1" ? "first" : "second"} half of ${year}: our calculations on data from <a href="${OMI}">Agenzia delle Entrate – OMI</a>.</li>
<li>Incomes, tax year ${incomes}: <a href="${MEF}">Ministry of Economy and Finance</a>, CC BY 3.0 IT.</li>
<li>Outlines: <a href="${ISTAT}">ISTAT</a>, CC BY 4.0, simplified and brought to 1 January 2025.</li>
</ul>
<p><a href="${CODE}">Code and data</a></p>`;
}
