// Every text of the map, in both languages.

import type { Language, Words } from "../website/shared/words";
import type { Family } from "./data";

export const TITLE: Words = { en: "What each province exports", it: "Che cosa esporta ogni provincia" };
export const INTRO: Words = {
  en: "The biggest export of every Italian province, from 1995 to 2025. The stronger the colour, the more the province depends on it.",
  it: "Il primo prodotto esportato da ogni provincia italiana, dal 1995 al 2025. Più il colore è forte, più la provincia ne dipende.",
};

/** The families, in the order of the legend. */
export const FAMILIES: Record<Exclude<Family, "none">, Words> = {
  fashion: { en: "Fashion and jewellery", it: "Moda e gioielli" },
  vehicles: { en: "Cars, ships and aircraft", it: "Auto, navi e aerei" },
  food: { en: "Food, drink and farming", it: "Alimentari e agricoltura" },
  medicines: { en: "Medicines", it: "Medicinali" },
  machines: { en: "Machines and electronics", it: "Macchine ed elettronica" },
  metals: { en: "Metals", it: "Metalli" },
  raw: { en: "Oil, minerals and chemicals", it: "Petrolio, minerali e chimica" },
  other: { en: "Furniture, glasses, ceramics, other", it: "Mobili, occhiali, ceramiche, altro" },
};

/** ISTAT's main industries of districts, by its own numbers. */
export const KINDS: Record<number, Words> = {
  1: { en: "textiles and clothing", it: "tessile e abbigliamento" },
  2: { en: "leather and shoes", it: "pelli, cuoio e calzature" },
  3: { en: "goods for the home", it: "beni per la casa" },
  4: { en: "jewellery and musical instruments", it: "gioielli e strumenti musicali" },
  5: { en: "food", it: "alimentari" },
  6: { en: "machinery", it: "meccanica" },
  7: { en: "metals", it: "metallurgia" },
  8: { en: "chemicals, rubber and plastics", it: "chimica, gomma e plastica" },
  9: { en: "vehicles", it: "mezzi di trasporto" },
  10: { en: "paper and printing", it: "carta e stampa" },
  11: { en: "other", it: "altro" },
};

export const TEXT = {
  year: { en: "Year", it: "Anno" },
  biggest: { en: "Biggest export", it: "Primo prodotto" },
  apart: { en: "What sets it apart", it: "Che cosa la distingue" },
  one: { en: "Or see where one product comes from", it: "Oppure guarda da dove parte un prodotto" },
  districts: { en: "Industrial districts, 2011", it: "Distretti industriali, 2011" },
  stories: { en: "Or choose a story", it: "Oppure scegli una storia" },
  about_biggest: { en: "Each province's largest product group.", it: "Il gruppo di prodotti più venduto di ogni provincia." },
  about_apart: {
    en: "The product that most separates a province from Italy as a whole: both unusual and large.",
    it: "Il prodotto che più distingue una provincia dall'Italia intera: insolito e insieme importante.",
  },
  about_one: { en: "Each province's share of Italy's exports of this product.", it: "La quota di ogni provincia nell'export italiano di questo prodotto." },
  legend_biggest: { en: "Biggest export in {year}", it: "Primo prodotto esportato nel {year}" },
  legend_apart: { en: "What sets it apart in {year}", it: "Che cosa la distingue nel {year}" },
  legend_one: { en: "{product}: share of Italy's exports, {year}", it: "{product}: quota dell'export italiano, {year}" },
  strength: { en: "Pale: a small share of the province's exports. Strong: half or more.", it: "Chiaro: una piccola quota dell'export della provincia. Forte: metà o più." },
  key_nodata: { en: "Not yet a province of its own", it: "Non ancora provincia a sé" },
  key_district: { en: "Industrial district, 2011 list", it: "Distretto industriale, elenco 2011" },
  hint: { en: "Choose a province to see what it sells and to whom.", it: "Scegli una provincia per vedere che cosa vende e a chi." },
  italy: { en: "Italy", it: "Italia" },
  total: { en: "{value} billion euros in {year}", it: "{value} miliardi di euro nel {year}" },
  total_small: { en: "{value} million euros in {year}", it: "{value} milioni di euro nel {year}" },
  products: { en: "What it sells", it: "Che cosa vende" },
  origins: { en: "Where it comes from", it: "Da dove parte" },
  buyers: { en: "Who buys it", it: "Chi compra" },
  antilles: { en: "Netherlands Antilles", it: "Antille Olandesi" },
  over_time: { en: "{product}, share of exports", it: "{product}, quota dell'export" },
  apart_line: {
    en: "What sets it apart: {product}, {own} of its exports against {usual} of Italy's.",
    it: "Che cosa la distingue: {product}, {own} del suo export contro {usual} di quello italiano.",
  },
  one_line: { en: "{share} of Italy's exports of this product", it: "{share} dell'export italiano di questo prodotto" },
  official: { en: "ISTAT's name for the first: {name} (group {code}).", it: "Il nome ISTAT del primo: {name} (gruppo {code})." },
  districts_here: { en: "Industrial districts here, 2011", it: "Distretti industriali qui, 2011" },
  no_districts: { en: "None in ISTAT's 2011 list.", it: "Nessuno nell'elenco ISTAT del 2011." },
  unassigned: { en: "Not assigned to a province", it: "Non attribuito a una provincia" },
  note_108: {
    en: "Monza e della Brianza has figures of its own from 2010. Before that its exports are counted in Milan's.",
    it: "Monza e della Brianza ha dati propri dal 2010. Prima il suo export è contato in quello di Milano.",
  },
  note_109: {
    en: "Fermo has figures of its own from 2010. Before that its exports are counted in Ascoli Piceno's.",
    it: "Fermo ha dati propri dal 2010. Prima il suo export è contato in quello di Ascoli Piceno.",
  },
  note_110: {
    en: "Barletta-Andria-Trani has figures of its own from 2010. Before that its exports are counted in Bari's and Foggia's.",
    it: "Barletta-Andria-Trani ha dati propri dal 2010. Prima il suo export è contato in quello di Bari e di Foggia.",
  },
  note_111: {
    en: "Sud Sardegna has figures of its own from 2018. Before that most of its exports are counted in Cagliari's.",
    it: "Il Sud Sardegna ha dati propri dal 2018. Prima gran parte del suo export è contata in quello di Cagliari.",
  },
  note_092: {
    en: "Until 2017 this includes most of today's Sud Sardegna.",
    it: "Fino al 2017 comprende gran parte dell'attuale Sud Sardegna.",
  },
  note_hidden_metals: {
    en: "To protect single firms, ISTAT hides this province's metals and counts them under “other metal products”.",
    it: "Per tutelare singole imprese, l'ISTAT nasconde i metalli di questa provincia e li conta tra gli «altri prodotti in metallo».",
  },
  note_hidden_weapons: {
    en: "To protect single firms, ISTAT hides this province's weapons and counts them under “other metal products”.",
    it: "Per tutelare singole imprese, l'ISTAT nasconde le armi di questa provincia e le conta tra gli «altri prodotti in metallo».",
  },
  note_hidden_novara: {
    en: "To protect single firms, ISTAT counts Novara's vehicle bodies, aircraft and optical media in Turin's and Cuneo's engines and pumps.",
    it: "Per tutelare singole imprese, l'ISTAT conta carrozzerie, aerei e supporti ottici di Novara tra motori e pompe di Torino e Cuneo.",
  },
  note_hidden_receiver: {
    en: "To protect single firms, ISTAT counts some of Novara's exports here, under engines and pumps.",
    it: "Per tutelare singole imprese, l'ISTAT conta qui, tra motori e pompe, parte dell'export di Novara.",
  },
  note_moved: {
    en: "Shares add up to a little over 100%. To protect single firms, ISTAT moves hidden goods into this group for some provinces, but not for Italy.",
    it: "Le quote sommano a poco più del 100%. Per tutelare singole imprese, l'ISTAT sposta merci nascoste in questo gruppo per alcune province, ma non per l'Italia.",
  },
  note_supplies: {
    en: "{share} is supplies for ships and planes, returned goods and the like. It is not ranked as a product.",
    it: "{share} sono provviste per navi e aerei, merci di ritorno e simili. Non è in classifica come prodotto.",
  },
  note_gold: {
    en: "This group includes gold, so its value also follows the gold price.",
    it: "Questo gruppo comprende l'oro, quindi il suo valore segue anche il prezzo dell'oro.",
  },
} satisfies Record<string, Words>;

export const say = (lang: Language, key: keyof typeof TEXT, values: Record<string, string> = {}): string =>
  TEXT[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
