// What the page says, in English and Italian.

import { formatNumber, type Language, type Words } from "../website/shared/words";

export const UI = {
  title: { en: "The detour around sanctions", it: "La strada che aggira le sanzioni" },
  intro: {
    en: "The West stopped selling Russia chips, bearings and machine tools in 2022. Which countries started selling them to Russia instead?",
    it: "Dal 2022 l'Occidente non vende più alla Russia chip, cuscinetti e macchine utensili. Quali paesi hanno cominciato a venderli al suo posto?",
  },
  stories: { en: "Stories", it: "Storie" },
  goods: { en: "Goods", it: "Merci" },
  all_goods: { en: "All of them", it: "Tutte" },
  year: { en: "Year", it: "Anno" },
  provisional: { en: "{year}, incomplete", it: "{year}, incompleto" },
  legend: { en: "These goods, against 2019 to 2021", it: "Queste merci, rispetto al 2019-2021" },
  both: { en: "Bought more from the West, sold much more to Russia", it: "Compra di più dall'Occidente, vende molto di più alla Russia" },
  large: { en: "The same, but it buys so much that the two may be unrelated", it: "Lo stesso, ma compra così tanto che i due fatti possono non essere legati" },
  sales: { en: "Only sales to Russia rose", it: "Solo le vendite alla Russia sono cresciute" },
  none: { en: "Sales to Russia didn't rise much", it: "Le vendite alla Russia non sono cresciute molto" },
  china: { en: "China: makes these goods itself, can't tell", it: "Cina: produce queste merci, non si può dire" },
  sanctioning: { en: "Sanctions Russia", it: "Sanziona la Russia" },
  russia: { en: "Russia", it: "Russia" },
  unseen: { en: "Nobody reported its trade with Russia", it: "Nessuno ha comunicato il suo commercio con la Russia" },
  choose: { en: "Choose a country to see what it bought and what it sold to Russia.", it: "Scegli un paese per vedere che cosa ha comprato e che cosa ha venduto alla Russia." },
  sold_to_russia: { en: "sold to Russia in {year}", it: "venduti alla Russia nel {year}" },
  usual: { en: "It was {money} a year in 2019 to 2021.", it: "Erano {money} all'anno nel 2019-2021." },
  sold_title: { en: "Sold to Russia", it: "Venduto alla Russia" },
  bought_title: { en: "Bought from sanctioning countries", it: "Comprato dai paesi che sanzionano" },
  western_title: { en: "Sold to Russia by sanctioning countries", it: "Venduto alla Russia dai paesi che sanzionano" },
  recorded: { en: "Recorded", it: "Registrato" },
  possible: { en: "Possible detour, at most", it: "Possibile giro, al massimo" },
  possible_now: { en: "At most {money} in {year} could be the same goods passing through. The figures can't show whether they were.", it: "Al massimo {money} nel {year} potrebbero essere le stesse merci di passaggio. I dati non dicono se lo erano." },
  growth: { en: "Its purchases from sanctioning countries: these goods ×{these}, everyday goods ×{others}.", it: "I suoi acquisti dai paesi che sanzionano: queste merci ×{these}, merci comuni ×{others}." },
  rose_most: { en: "What rose most", it: "Che cosa è cresciuto di più" },
  col_sold: { en: "Sold to Russia", it: "Venduto alla Russia" },
  col_bought: { en: "Bought from the West", it: "Comprato dall'Occidente" },
  monthly_title: { en: "EU exports there, by month", it: "Esportazioni UE verso il paese, per mese" },
  monthly_russia: { en: "EU exports to Russia, by month", it: "Esportazioni UE verso la Russia, per mese" },
  monthly_text: { en: "Highest: {money} in {month}. Last month shown: {last}.", it: "Massimo: {money} a {month}. Ultimo mese: {last}." },
  arrived: {
    en: "Did they arrive? In {year} the country recorded buying {share} of what the EU says it sold there. In {before} it was {usual}.",
    it: "Sono arrivate? Nel {year} il paese ha registrato acquisti pari al {share} di ciò che l'UE dice di avergli venduto. Nel {before} era il {usual}.",
  },
  sanctioning_card: { en: "It restricts sales of these goods to Russia. This is what it still sold directly.", it: "Limita la vendita di queste merci alla Russia. Questo è ciò che ha ancora venduto direttamente." },
  russia_card: { en: "Russia stopped publishing its customs data in 2022. These are the sales its partners reported.", it: "La Russia non pubblica più i dati doganali dal 2022. Queste sono le vendite comunicate dai suoi partner." },
  unseen_card: {
    en: "Nobody reported its trade with Russia in {year}: not this country, and not Russia. It may be large or nothing.",
    it: "Nel {year} nessuno ha comunicato il suo commercio con la Russia: né questo paese né la Russia. Può essere molto o niente.",
  },
  note_large: {
    en: "Its sales to Russia are only {share} of what it buys from sanctioning countries. Purchases could have risen for its own reasons.",
    it: "Le sue vendite alla Russia sono solo il {share} di ciò che compra dai paesi che sanzionano. Gli acquisti possono essere cresciuti per ragioni sue.",
  },
  note_china: {
    en: "China makes most of these goods. Trade figures can't tell a Chinese product from a Western one sold on.",
    it: "La Cina produce gran parte di queste merci. I dati non distinguono un prodotto cinese da uno occidentale rivenduto.",
  },
  note_sales: {
    en: "Its recorded purchases from sanctioning countries didn't rise with its sales. The goods may be its own, or from China, or older stock.",
    it: "I suoi acquisti registrati dai paesi che sanzionano non sono cresciuti insieme alle vendite. Le merci possono essere sue, cinesi o vecchie scorte.",
  },
  note_home: {
    en: "It sold Russia {sold} of {good}, but bought only {bought} from sanctioning countries. The rest is home-made or came from elsewhere.",
    it: "Ha venduto alla Russia {sold} di {good}, ma ne ha comprati solo {bought} dai paesi che sanzionano. Il resto è prodotto in casa o viene da altrove.",
  },
  note_armenia: {
    en: "The jump in EU exports in July 2026 is mostly computers. The likely reason is a large AI data centre being built in Armenia with American approval.",
    it: "Il salto delle esportazioni UE a luglio 2026 riguarda soprattutto computer. La ragione probabile è un grande centro dati per l'intelligenza artificiale, costruito in Armenia con il permesso americano.",
  },
  note_provisional: { en: "Some countries' reports for 2024 are still missing.", it: "Per il 2024 mancano ancora i dati di alcuni paesi." },
  note_taiwan: { en: '* UN data doesn\'t name Taiwan. This is its category "Other Asia", which is almost all Taiwan.', it: "* I dati ONU non nominano Taiwan. Questa è la voce \"Altra Asia\", che è quasi tutta Taiwan." },
  taiwan: { en: "Taiwan*", it: "Taiwan*" },
} satisfies Record<string, Words>;

/** A text of the page, with {placeholders} filled in. */
export function say(lang: Language, key: keyof typeof UI, values: Record<string, string | number> = {}): string {
  return UI[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}

export const GROUPS: Record<string, { name: Words; about: Words }> = {
  "1": { name: { en: "Chips", it: "Chip" }, about: { en: "Processors, memories, amplifiers and other integrated circuits.", it: "Processori, memorie, amplificatori e altri circuiti integrati." } },
  "2": { name: { en: "Radio and network", it: "Radio e reti" }, about: { en: "Network equipment, satellite navigation and the capacitors inside them.", it: "Apparecchi di rete, navigazione satellitare e i condensatori al loro interno." } },
  "3A": { name: { en: "Electronics", it: "Elettronica" }, about: { en: "Servers, power supplies, cameras, antennas, connectors and transistors.", it: "Server, alimentatori, telecamere, antenne, connettori e transistor." } },
  "3B": { name: { en: "Bearings and aircraft parts", it: "Cuscinetti e parti di aerei" }, about: { en: "Bearings, aircraft parts, telescopic sights and navigation instruments.", it: "Cuscinetti, parti di aerei, mirini telescopici e strumenti di navigazione." } },
  "4A": { name: { en: "Chipmaking and testing", it: "Macchine per chip e misura" }, about: { en: "Machines that make chips, circuit boards and measuring instruments.", it: "Macchine per fare chip, circuiti stampati e strumenti di misura." } },
  "4B": { name: { en: "Machine tools", it: "Macchine utensili" }, about: { en: "Computer-controlled machines that cut metal, and their parts.", it: "Macchine a controllo numerico che lavorano il metallo, e i loro pezzi." } },
};
export const ALL_ABOUT: Words = {
  en: "48 kinds of goods that the EU, the US, the UK and Japan consider most useful to Russia's weapons.",
  it: "48 tipi di merci che UE, Stati Uniti, Regno Unito e Giappone considerano più utili alle armi russe.",
};

export const GOODS: Record<string, Words> = {
  "845710": { en: "Machining centres", it: "Centri di lavoro" },
  "845811": { en: "Horizontal CNC lathes", it: "Torni CNC orizzontali" },
  "845891": { en: "Other CNC lathes", it: "Altri torni CNC" },
  "845961": { en: "CNC milling machines", it: "Fresatrici CNC" },
  "846693": { en: "Machine tool parts", it: "Pezzi di macchine utensili" },
  "847150": { en: "Computers and servers", it: "Computer e server" },
  "847180": { en: "Computer units", it: "Unità per computer" },
  "848210": { en: "Ball bearings", it: "Cuscinetti a sfere" },
  "848220": { en: "Tapered roller bearings", it: "Cuscinetti a rulli conici" },
  "848230": { en: "Spherical roller bearings", it: "Cuscinetti a rulli a botte" },
  "848250": { en: "Cylindrical roller bearings", it: "Cuscinetti a rulli cilindrici" },
  "848610": { en: "Machines for silicon wafers", it: "Macchine per dischi di silicio" },
  "848620": { en: "Chipmaking machines", it: "Macchine per fare chip" },
  "848640": { en: "Chip assembly machines", it: "Macchine per montare chip" },
  "850440": { en: "Power supplies", it: "Alimentatori" },
  "851762": { en: "Network equipment", it: "Apparecchi di rete" },
  "851769": { en: "Other communication devices", it: "Altri apparecchi di comunicazione" },
  "852580": { en: "Cameras", it: "Telecamere e fotocamere" },
  "852691": { en: "Radio navigation", it: "Radionavigazione" },
  "852910": { en: "Antennas", it: "Antenne" },
  "852990": { en: "Radio and screen parts", it: "Pezzi per radio e schermi" },
  "853221": { en: "Tantalum capacitors", it: "Condensatori al tantalio" },
  "853224": { en: "Ceramic capacitors", it: "Condensatori ceramici" },
  "853400": { en: "Printed circuits", it: "Circuiti stampati" },
  "853669": { en: "Plugs and sockets", it: "Spine e prese" },
  "853690": { en: "Connectors", it: "Connettori" },
  "854110": { en: "Diodes", it: "Diodi" },
  "854121": { en: "Small transistors", it: "Transistor piccoli" },
  "854129": { en: "Power transistors", it: "Transistor di potenza" },
  "854130": { en: "Thyristors", it: "Tiristori" },
  "854150": { en: "Other semiconductors", it: "Altri semiconduttori" },
  "854160": { en: "Quartz crystals", it: "Cristalli di quarzo" },
  "854231": { en: "Processors", it: "Processori" },
  "854232": { en: "Memory chips", it: "Memorie" },
  "854233": { en: "Amplifier chips", it: "Amplificatori integrati" },
  "854239": { en: "Other chips", it: "Altri chip" },
  "854320": { en: "Signal generators", it: "Generatori di segnale" },
  "854890": { en: "Other electrical parts", it: "Altre parti elettriche" },
  "880330": { en: "Aircraft parts", it: "Parti di aerei" },
  "901310": { en: "Telescopic sights", it: "Mirini telescopici" },
  "901380": { en: "Other optical devices", it: "Altri dispositivi ottici" },
  "901420": { en: "Aircraft navigation", it: "Navigazione aerea" },
  "901480": { en: "Other navigation", it: "Altra navigazione" },
  "902750": { en: "Light-based instruments", it: "Strumenti ottici di analisi" },
  "903020": { en: "Oscilloscopes", it: "Oscilloscopi" },
  "903032": { en: "Recording multimeters", it: "Multimetri con registratore" },
  "903039": { en: "Other recording meters", it: "Altri misuratori con registratore" },
  "903082": { en: "Chip testers", it: "Strumenti per provare chip" },
};

/** Thousands of a currency, as "$1.2 billion". */
export function money(lang: Language, thousands: number, currency: "$" | "€" = "$"): string {
  if (thousands > 0 && thousands < 50) return lang === "it" ? `meno di 0,1 milioni di ${currency}` : `under ${currency}0.1 million`;
  const big = thousands >= 999_500;
  const value = thousands / (big ? 1e6 : 1e3);
  const number = formatNumber(lang, value, { digits: value < 9.95 ? 1 : 0 });
  if (lang === "it") return `${number} ${big ? "miliardi" : "milioni"} di ${currency}`;
  return `${currency}${number} ${big ? "billion" : "million"}`;
}

/** "2026-07" as "July 2026". */
export function monthName(lang: Language, month: string): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(year, number - 1));
}
