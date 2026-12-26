import type { Language } from "../website/shared/words";

const LINKS = {
  baci: "https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37",
  gravity: "https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=8",
  licence: "https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf",
  survey: "https://www.cepii.fr/PDF_PUB/wp/2013/wp2013-27.pdf",
  earth: "https://www.naturalearthdata.com/",
  code: "https://github.com/LucaFior01/lucafior01.github.io/tree/main/trade-distance",
};
const a = (key: keyof typeof LINKS, words: string): string => `<a href="${LINKS[key]}" target="_blank" rel="noopener">${words}</a>`;

export function about(lang: Language): string {
  return lang === "it"
    ? `
    <p>I paesi commerciano di più con chi è grande e vicino. Questa mappa toglie questi due effetti e mostra ciò che resta: legami, liti, sanzioni, gasdotti.</p>
    <h3>Come si calcola il commercio atteso</h3>
    <p>Con un modello gravitazionale, lo strumento abituale degli economisti per questa domanda, stimato anno per anno. Conta quanto il venditore esporta in tutto, quanto il compratore importa in tutto, e la distanza tra i due. Nel 2023, con il 10% di distanza in più il commercio atteso cala di circa l'8%.</p>
    <p>I totali di ogni paese sono quelli veri. Perciò la mappa dice <strong>con chi</strong> un paese commercia più del previsto, non se commercia tanto o poco nel complesso.</p>
    <p>Confini, lingua, passato coloniale e accordi commerciali sono lasciati fuori apposta: sono spiegazioni, quindi devono vedersi sulla mappa.</p>
    <h3>Come leggerla</h3>
    <ul>
      <li><strong>Scostarsi è normale.</strong> Tra le coppie con oltre un miliardo di dollari di commercio atteso, metà si scosta di almeno 1,65 volte, in più o in meno. Le differenze piccole non significano molto.</li>
      <li><strong>Se un partner cala, gli altri salgono in parte per aritmetica,</strong> perché il totale del paese è dato. Guarda anche i dollari.</li>
      <li><strong>Le merci di passaggio contano.</strong> Porti e centri logistici, come Hong Kong, Singapore o i Paesi Bassi, sembrano partner migliori di quanto siano.</li>
      <li><strong>Un dato può mancare.</strong> Basta che uno dei due paesi comunichi i dati. Se non lo fa nessuno dei due, la fonte mostra zero. Qui questi casi sono riconosciuti con una regola e segnati come "nessun dato": per esempio Russia e Bielorussia dal 2022.</li>
      <li>La mappa mostra uno scarto, non la sua causa. Le spiegazioni nelle storie vengono da altre fonti.</li>
    </ul>
    <h3>Che cosa non c'è</h3>
    <p>I servizi, il commercio dentro i paesi, oro e gioielli (l'oro va da un caveau all'altro), i paesi con meno di 2 miliardi di dollari di commercio in un anno, e il 2024, per cui mancano ancora dei dati.</p>
    <h3>Fonti</h3>
    <ul>
      <li>Commercio: ${a("baci", "CEPII, BACI")}, versione 202601, dai dati delle Nazioni Unite (Comtrade). ${a("licence", "Licenza Etalab 2.0")}. Elaborato.</li>
      <li>Distanze: ${a("gravity", "CEPII, Gravity")}, versione 202211, pesate per dove vive la popolazione. Licenza Etalab 2.0.</li>
      <li>Contorni: ${a("earth", "Natural Earth")}, pubblico dominio. Confini di oggi per tutti gli anni.</li>
      <li>Confronto: l'effetto della distanza qui è -0,82 nel 2023; in ${a("survey", "159 studi raccolti da Head e Mayer")} il valore centrale è -0,89, o -1,14 con i metodi più simili a questo.</li>
      <li>${a("code", "Codice e metodo")}</li>
    </ul>`
    : `
    <p>Countries trade more with partners that are big and near. This map takes those two effects away and shows what is left: ties, quarrels, sanctions, pipelines.</p>
    <h3>How expected trade is worked out</h3>
    <p>With a gravity model, the tool economists usually take to this question, fitted separately for each year. It counts how much the seller exports in all, how much the buyer imports in all, and the distance between them. In 2023, 10% more distance means about 8% less expected trade.</p>
    <p>Every country's totals are the real ones. So the map says <strong>with whom</strong> a country trades more than expected, not whether it trades a lot or a little overall.</p>
    <p>Borders, language, colonial past and trade deals are left out on purpose. They are explanations, so they should show up on the map.</p>
    <h3>How to read it</h3>
    <ul>
      <li><strong>Being off is normal.</strong> Of the pairs with over $1 billion of expected trade, half are off by 1.65 times or more, up or down. Small gaps don't mean much.</li>
      <li><strong>If one partner falls, the others rise partly by arithmetic,</strong> because the country's total is given. Look at the dollars too.</li>
      <li><strong>Goods passing through count.</strong> Ports and logistics hubs, such as Hong Kong, Singapore or the Netherlands, look like better partners than they are.</li>
      <li><strong>A figure can be missing.</strong> One report is enough, from either country. When neither reports, the source shows zero. Here a rule spots those cases and marks them "no data": Russia and Belarus since 2022, for example.</li>
      <li>The map shows a gap, not its cause. The explanations in the stories come from other sources.</li>
    </ul>
    <h3>What is not here</h3>
    <p>Services, trade inside countries, gold and jewellery (gold moves from vault to vault), countries with under $2 billion of trade in a year, and 2024, for which some reports are still missing.</p>
    <h3>Sources</h3>
    <ul>
      <li>Trade: ${a("baci", "CEPII, BACI")}, version 202601, from United Nations data (Comtrade). ${a("licence", "Etalab 2.0 licence")}. Processed.</li>
      <li>Distances: ${a("gravity", "CEPII, Gravity")}, version 202211, weighted by where people live. Etalab 2.0 licence.</li>
      <li>Outlines: ${a("earth", "Natural Earth")}, public domain. Today's borders for every year.</li>
      <li>A comparison: the effect of distance here is -0.82 in 2023. In ${a("survey", "159 papers surveyed by Head and Mayer")} the middle value is -0.89, or -1.14 with the methods closest to this one.</li>
      <li>${a("code", "Code and method")}</li>
    </ul>`;
}
