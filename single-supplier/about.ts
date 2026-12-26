import type { Language } from "../website/shared/words";

const BACI = '<a href="https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37">BACI</a>';
const GEODEP = '<a href="https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=41">GeoDep</a>';
const LICENCE = '<a href="https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf">Etalab 2.0</a>';
const USGS = '<a href="https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf">US Geological Survey</a>';

export const about = (lang: Language): string =>
  lang === "it"
    ? `
  <p>Per nove prodotti, la mappa mostra da chi compra ogni paese. Il colore indica il fornitore più grande, ed è più intenso quando la sua quota delle importazioni è maggiore.</p>
  <p>Se spegni un fornitore, vedi la parte delle importazioni che si fermerebbe il primo giorno. È un conto, non una previsione: non considera scorte, nuovi fornitori o prezzi.</p>
  <h3>Come leggerla</h3>
  <ul>
    <li><b>L'UE conta come un solo acquirente.</b> Se un paese membro compra da un altro, spesso la merce arriva da più lontano. Il pulsante mostra i membri uno per uno. I membri sono i 27 di oggi in tutti gli anni.</li>
    <li><b>Le righe</b> indicano chi vende più di quanto compra. Non vuol dire che sia al sicuro: gli Stati Uniti vendono molti chip, ma non sanno fare a meno di quelli altrui.</li>
    <li><b>Sotto 1 milione di dollari</b> di importazioni all'anno un paese resta grigio, perché basta una spedizione a cambiare tutto.</li>
  </ul>
  <h3>Che cosa non si vede</h3>
  <ul>
    <li>Chi estrae o raffina. Si vede solo chi spedisce, e a volte è un paese che rivende.</li>
    <li>La produzione interna, e ciò che arriva dentro altri prodotti, come i chip nei telefoni.</li>
    <li>Gallio e germanio. I codici doganali li uniscono al niobio e ad altri metalli, quindi il risultato sarebbe falso.</li>
    <li>Il commercio tra due paesi che non lo comunicano. Dal 2022 vale per la Russia, e nel 2023 per circa 30 paesi. Li riconosciamo dagli zeri tra loro, non da un elenco ufficiale, e la scheda del paese lo segnala.</li>
    <li>Una parte delle batterie nel 2012. Il codice delle batterie al litio nacque quell'anno, e circa 50 paesi usavano ancora i codici precedenti. Mancano solo gli scambi tra due di loro, che pesano poco. I valori del 2012 per Taiwan e la Malesia sembrano però troppo alti. Senza quel codice, la mappa non può partire prima.</li>
    <li>Il 2024, perché mancano ancora i dati di alcuni paesi.</li>
  </ul>
  <p>*I dati ONU non nominano Taiwan. Usiamo la voce "Altra Asia, non specificata altrove", che secondo il CEPII è quasi tutta Taiwan.</p>
  <h3>Quanto è affidabile</h3>
  <p>L'indice di concentrazione calcolato con lo stesso metodo coincide con quello di ${GEODEP}, del CEPII, su 6.616 coppie di paese e prodotto. Tutti e due partono dagli stessi dati, quindi la prova riguarda i calcoli e non i dati. Il ${USGS} attribuisce alla Cina il 71% delle importazioni americane di terre rare tra il 2021 e il 2024. Con questi dati risulta il 63%.</p>
  <h3>Fonti</h3>
  <ul>
    <li>Commercio: CEPII, ${BACI}, versione 202601, licenza ${LICENCE}. Gaulier e Zignago (2010). Valori sommati per prodotto.</li>
    <li>Confini: Natural Earth, pubblico dominio.</li>
  </ul>`
    : `
  <p>For nine products, the map shows who each country buys from. The colour is its biggest supplier, and it is stronger when that supplier's share of imports is larger.</p>
  <p>Switch a supplier off to see the share of imports that would stop on the first day. This is arithmetic, not a forecast: it knows nothing of stocks, new suppliers or prices.</p>
  <h3>How to read it</h3>
  <ul>
    <li><b>The EU counts as one buyer.</b> When one member buys from another, the goods often come from further away. The button shows the members one by one. They are today's 27 in every year.</li>
    <li><b>Lines over a colour</b> mark a country that sells more than it buys. That doesn't make it safe: the United States sells many chips, but still needs those of others.</li>
    <li><b>Under $1 million</b> of imports a year, a country stays grey, because a single shipment could change the result.</li>
  </ul>
  <h3>What it can't show</h3>
  <ul>
    <li>Who mines or refines. It shows who ships, and that is sometimes a country that resells.</li>
    <li>Production at home, and what arrives inside other products, such as chips in phones.</li>
    <li>Gallium and germanium. Customs codes mix them with niobium and other metals, so the result would be false.</li>
    <li>Trade between two countries that both don't report it. That includes Russia since 2022, and about 30 countries in 2023. We recognise them by the zeros between them, not from an official list, and the country's card says so.</li>
    <li>Some of the batteries in 2012. Lithium-ion batteries got their own customs code that year, and about 50 countries still used the older codes. Only trade between two of them is missing, which is little, but the 2012 figures for Taiwan and Malaysia look too high. Without that code, the map can't start earlier.</li>
    <li>2024, because some countries' figures are still missing.</li>
  </ul>
  <p>*UN data doesn't name Taiwan. We use its category "Other Asia, not elsewhere specified", which CEPII says is almost all Taiwan.</p>
  <h3>How far to trust it</h3>
  <p>The concentration index worked out in the same way matches CEPII's ${GEODEP} on 6,616 pairs of country and product. Both start from the same data, so this checks the sums and not the data. The ${USGS} puts China at 71% of American rare-earth imports for 2021 to 2024. This data gives 63%.</p>
  <h3>Sources</h3>
  <ul>
    <li>Trade: CEPII, ${BACI}, version 202601, licence ${LICENCE}. Gaulier and Zignago (2010). Values added up by product.</li>
    <li>Borders: Natural Earth, public domain.</li>
  </ul>`;
