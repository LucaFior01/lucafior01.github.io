import { formatShare, type Language } from "../website/shared/words";
import { arrived, type Facts } from "./stories";

const BACI = '<a href="https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37">BACI</a>';
const ETALAB = '<a href="https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf">Etalab 2.0</a>';
const LIST = "https://www.gov.uk/government/publications/russia-sanctions-common-high-priority-items-list/russia-sanctions-common-high-priority-items-list";
const OGL = '<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence 3.0</a>';
const PAPER = "https://users.ox.ac.uk/~econ0247/Roundabout.pdf";

/** Countries whose arrivals are in the table, in this order. */
const NAMES: Record<string, Record<Language, string>> = {
  KGZ: { en: "Kyrgyzstan", it: "Kirghizistan" },
  ARM: { en: "Armenia", it: "Armenia" },
  KAZ: { en: "Kazakhstan", it: "Kazakistan" },
  TUR: { en: "Turkey", it: "Turchia" },
  UZB: { en: "Uzbekistan", it: "Uzbekistan" },
  GEO: { en: "Georgia", it: "Georgia" },
};

function table(lang: Language, facts: Facts): string {
  const { years } = facts.arrivals;
  const cell = (place: string, year: number): string => {
    const share = arrived(facts, place, year);
    return `<td>${share === null ? "–" : formatShare(lang, share)}</td>`;
  };
  const rows = Object.entries(NAMES).map(([place, name]) => `<tr><td>${name[lang]}</td>${years.map((year) => cell(place, year)).join("")}</tr>`);
  return `<table><thead><tr><th></th>${years.map((year) => `<th>${year}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

export const about = (lang: Language, facts: Facts): string =>
  lang === "it"
    ? `
  <p>La mappa segue 48 tipi di merci che UE, Stati Uniti, Regno Unito e Giappone considerano più utili alle armi russe: la <a href="${LIST}">lista comune ad alta priorità</a>. Per ogni paese confronta due flussi con la loro media del 2019-2021: ciò che ha comprato dai paesi che sanzionano e ciò che ha venduto alla Russia.</p>
  <h3>Che cosa è un fatto e che cosa no</h3>
  <ul>
    <li><b>Registrato:</b> i due flussi. Sulla mappa e nei grafici sono linee continue.</li>
    <li><b>Possibile:</b> che le stesse merci siano entrate e uscite. È la linea tratteggiata. Prodotto per prodotto prende il più piccolo dei due aumenti, quindi è un tetto e non una stima.</li>
    <li><b>Mai affermato:</b> che un paese o un'azienda abbia violato la legge. Un aumento del commercio non lo prova.</li>
  </ul>
  <h3>I colori</h3>
  <p>Le vendite alla Russia sono cresciute se sono almeno raddoppiate, con almeno 5 milioni di dollari in più. Gli acquisti sono cresciuti se sono saliti almeno di un quarto. Il colore più forte richiede tutte e due le cose, e vendite alla Russia pari ad almeno un decimo degli acquisti. Con soglie diverse, nel 2023 Kazakistan, Kirghizistan e Armenia restano sempre nel gruppo più forte.</p>
  <h3>Che cosa non si vede</h3>
  <ul>
    <li><b>La Russia</b> non pubblica più i dati doganali dal 2022. Vediamo solo ciò che comunicano gli altri. La Bielorussia, forse una strada importante, è invisibile dal 2022.</li>
    <li><b>Chi non comunica</b> è tratteggiato in grigio, non a zero. Lo riconosciamo dagli zeri tra paesi silenziosi, non da un elenco ufficiale. Per il 2024 mancano anche Emirati e Vietnam.</li>
    <li><b>La Cina</b> produce gran parte di queste merci. Non si distingue un prodotto cinese da uno occidentale rivenduto, quindi resta fuori dal tetto.</li>
    <li>Contrabbando, etichette false e merci fuori dalla lista.</li>
  </ul>
  <h3>Le merci sono arrivate?</h3>
  <p>Quota di ciò che l'UE dice di aver venduto che il paese ha registrato come acquisto dall'UE. Non è mai esattamente 100%, perché i due conti usano prezzi e origini diverse. Conta il confronto di ogni paese con sé stesso.</p>
  ${table(lang, facts)}
  <h3>Quanto è affidabile</h3>
  <p>Lo stesso calcolo del tetto, fatto su due anni tranquilli prima della guerra, dà circa 0,3 miliardi di dollari. Quindi una parte del tetto è solo rumore. Uno <a href="${PAPER}">studio di Chupilkin, Javorcik e Plekhanov</a> trova la stessa direzione per Armenia, Kazakistan e Kirghizistan nel 2022.</p>
  <h3>Fonti</h3>
  <ul>
    <li>Commercio annuale: CEPII, ${BACI}, versione 202601, licenza ${ETALAB}. Gaulier e Zignago (2010). Valori sommati per gruppi di paesi.</li>
    <li>Esportazioni UE per mese: Eurostat, <a href="https://ec.europa.eu/eurostat/databrowser/view/ds-045409/default/table">DS-045409</a>, scaricato il 25 dicembre 2026, sommate per gruppi di merci. Eurostat non risponde di questi calcoli.</li>
    <li>Confronto degli arrivi: calcoli su dati UN Comtrade.</li>
    <li>Lista delle merci: governo britannico, ${OGL}.</li>
    <li>Confini: Natural Earth, pubblico dominio.</li>
  </ul>
  <p>*I dati ONU non nominano Taiwan. Usiamo la voce "Altra Asia, non specificata altrove", che secondo il CEPII è quasi tutta Taiwan.</p>`
    : `
  <p>The map follows 48 kinds of goods that the EU, the US, the UK and Japan consider most useful to Russia's weapons: the <a href="${LIST}">Common High Priority List</a>. For each country it compares two flows with their average in 2019 to 2021: what it bought from sanctioning countries, and what it sold to Russia.</p>
  <h3>What is a fact and what isn't</h3>
  <ul>
    <li><b>Recorded:</b> the two flows. They are solid lines, on the map and in the charts.</li>
    <li><b>Possible:</b> that the same goods went in and out. This is the dashed line. Product by product, it takes the smaller of the two rises, so it is a ceiling and not an estimate.</li>
    <li><b>Never claimed:</b> that a country or a company broke the law. A rise in trade doesn't prove it.</li>
  </ul>
  <h3>The colours</h3>
  <p>Sales to Russia count as risen if they at least doubled and grew by at least $5 million. Purchases count as risen if they grew by at least a quarter. The strongest colour needs both, and sales to Russia worth at least a tenth of purchases. With other cut-offs, Kazakhstan, Kyrgyzstan and Armenia always stay in the strongest group for 2023.</p>
  <h3>What it can't show</h3>
  <ul>
    <li><b>Russia</b> stopped publishing its customs data in 2022. We see only what others report. Belarus, perhaps an important route, is invisible from 2022.</li>
    <li><b>Countries that don't report</b> are hatched in grey, not shown as zero. We recognise them by the zeros between silent countries, not from an official list. For 2024 the Emirates and Vietnam are missing too.</li>
    <li><b>China</b> makes most of these goods. A Chinese product can't be told from a Western one sold on, so China is left out of the ceiling.</li>
    <li>Smuggling, false labels and goods outside the list.</li>
  </ul>
  <h3>Did the goods arrive?</h3>
  <p>The share of what the EU says it sold that the country recorded as bought from the EU. It is never exactly 100%, because the two sides count prices and origins differently. What matters is how each country compares with itself.</p>
  ${table(lang, facts)}
  <h3>How far to trust it</h3>
  <p>The same ceiling, worked out for two calm years before the war, comes to about $0.3 billion. So part of the ceiling is only noise. A <a href="${PAPER}">study by Chupilkin, Javorcik and Plekhanov</a> finds the same direction for Armenia, Kazakhstan and Kyrgyzstan in 2022.</p>
  <h3>Sources</h3>
  <ul>
    <li>Yearly trade: CEPII, ${BACI}, version 202601, licence ${ETALAB}. Gaulier and Zignago (2010). Values added up over groups of countries.</li>
    <li>EU exports by month: Eurostat, <a href="https://ec.europa.eu/eurostat/databrowser/view/ds-045409/default/table">DS-045409</a>, downloaded on 25 December 2026, added up over groups of goods. Eurostat is not responsible for these sums.</li>
    <li>Comparison of arrivals: calculations on data from UN Comtrade.</li>
    <li>List of goods: UK government, ${OGL}.</li>
    <li>Borders: Natural Earth, public domain.</li>
  </ul>
  <p>*UN data doesn't name Taiwan. We use its category "Other Asia, not elsewhere specified", which CEPII says is almost all Taiwan.</p>`;
