// The "About" dialog.

import type { Language } from "../website/shared/words";
import { escapeHtml, formatNumber } from "../website/shared/words";
import type { Data } from "./data";

const ARCHIVE = "https://www.cciss.it/nap/mmtis/public/en/catalog/Dataset/1077621";
const TRENITALIA = "https://github.com/deryclem/trenitalia-gtfs";
const ITALO = "https://github.com/deryclem/italo-gtfs";
const TRENORD = "https://www.dati.lombardia.it/d/3z4k-mxz9";
const EMILIA = "https://www.trenitalia.com/content/dam/trenitalia/allegati/info/orario-digitale/orari-regionali/Regionale_Emilia.pdf";
const ARST = "https://mobilitydatabase.org/";
const TRAINLINE = "https://github.com/trainline-eu/stations";
const ISTAT = "https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2022/Limiti01012022_g.zip";
const RESIDENTS = "https://esploradati.istat.it/databrowser/";
const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
const ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";
const CODE = "https://github.com/LucaFior01/lucafior01.github.io/tree/main/train-time";
const link = (url: string, text: string): string => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export function about(lang: Language, data: Data): string {
  const trains = formatNumber(lang, data.trains);
  const buses = formatNumber(lang, data.buses);
  const stations = formatNumber(lang, data.stations.length);
  const day = new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-GB", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${data.day}T00:00:00Z`));
  const lines = data.lines.map((line) => `<li>${escapeHtml(line[lang])}</li>`).join("");
  if (lang === "it") {
    return `
      <p>La mappa mostra quanto dura il viaggio in treno più veloce della giornata tra ${stations} stazioni italiane. Vale per ${day}: ${trains} treni e ${buses} autobus sostitutivi.</p>
      <h3>Il metodo</h3>
      <p>Un programma legge tutti i treni in ordine di partenza e trova, per ogni minuto utile, l'arrivo più rapido in ogni stazione. Conta il viaggio più veloce che parte tra le 5 e le 23 e arriva entro 24 ore. Per cambiare treno servono almeno ${data.change} minuti. Tra stazioni distanti fino a 1,2 km si va a piedi. Metropolitane, tram e altri autobus non contano.</p>
      <p>Un comune usa la sua stazione principale. Se non ne ha una, usa la più vicina entro 10 km in linea d'aria. Nella mappa deformata un'ora corrisponde a 100 km, e l'area dei cerchi è proporzionale agli abitanti, tranne per i comuni più piccoli.</p>
      <p>Trenta viaggi presi a caso sono stati confrontati con il sito di Trenitalia: 18 coincidono, con al più un minuto di differenza. Gli altri 12 si spiegano soprattutto con i treni Italo, le navi per la Sicilia e i tempi di cambio.</p>
      <h3>I limiti</h3>
      <ul>
        <li>Il viaggio più veloce può esserci una volta sola al giorno. L'attesa prima di partire non è contata.</li>
        <li>È l'orario previsto, non la puntualità reale, e non dice nulla sui prezzi.</li>
        <li>Non è contato il tempo per arrivare in stazione.</li>
        <li>Le navi non contano, neanche quelle sullo Stretto di Messina. Con l'aliscafo alcuni viaggi da e per la Sicilia durano circa un'ora in meno.</li>
        <li>È un giorno solo. I lavori sulle linee cambiano i tempi da un mese all'altro.</li>
        <li>Gli orari regionali dell'Emilia-Romagna vengono da un PDF letto da un programma, quindi qualche errore è possibile. Mancano undici piccole fermate.</li>
        <li>Per queste linee non è stato trovato un file aggiornato, e i loro treni mancano:<ul>${lines}</ul></li>
      </ul>
      <h3>Fonti</h3>
      <p>La mappa pubblica solo tempi calcolati, non gli orari. Orari di Trenitalia e Italo: ${link(ARCHIVE, "archivio nazionale dei dati sui trasporti")} («No licence, no contract»), nelle conversioni settimanali di deryclem (${link(TRENITALIA, "Trenitalia")}, ${link(ITALO, "Italo")}), ${link(CC_BY, "CC BY 4.0")}. Trenord: ${link(TRENORD, "Regione Lombardia")}, CC BY 4.0. EAV, Ferrotramviaria, Ferrovie del Gargano e Ferrovie Appulo Lucane: archivio nazionale. ARST: ${link(ARST, "Mobility Database")}, nessuna licenza indicata. Treni regionali dell'Emilia-Romagna: ${link(EMILIA, "orario di Trenitalia in PDF")}, nessuna licenza indicata.</p>
      <p>Le posizioni di alcune stazioni vengono dall'${link(TRAINLINE, "elenco di Trainline")}, ${link(ODBL, "ODbL")}. Confini: ${link(ISTAT, "ISTAT")}, 1° gennaio 2022, semplificati, CC BY 4.0. Abitanti: ${link(RESIDENTS, "ISTAT")}, 31 dicembre 2021, CC BY 4.0. Elaborazione propria, non approvata da nessuna delle fonti. ${link(CODE, "Codice e dati")}.</p>`;
  }
  return `
    <p>The map shows how long the fastest train journey of the day takes between ${stations} Italian stations. It holds for ${day}: ${trains} trains and ${buses} buses that replace trains.</p>
    <h3>Method</h3>
    <p>A program reads every train in order of departure and finds, for each minute worth leaving at, the earliest arrival at every station. What counts is the fastest journey that leaves between 5 am and 11 pm and arrives within 24 hours. Changing trains takes at least ${data.change} minutes. Stations up to 1.2 km apart are joined on foot. Metros, trams and other buses don't count.</p>
    <p>A town uses its own main station. Without one, it uses the nearest within 10 km in a straight line. On the stretched map, one hour is drawn as 100 km, and a circle's area stands for the town's residents, except for the smallest towns.</p>
    <p>Thirty journeys picked at random were compared with Trenitalia's own planner: 18 agree to within a minute. The other 12 come down mostly to Italo's trains, the boats to Sicily and the time allowed for changes.</p>
    <h3>Limits</h3>
    <ul>
      <li>The fastest journey may exist only once a day. Waiting for it to leave isn't counted.</li>
      <li>This is the timetable, not real punctuality, and it says nothing about prices.</li>
      <li>Getting to the station isn't counted.</li>
      <li>Boats don't count, not even across the Strait of Messina. With the fast boat, some journeys to and from Sicily are about an hour shorter.</li>
      <li>It is one day only. Works on the lines move the figures from month to month.</li>
      <li>The regional trains of Emilia-Romagna come from a PDF read by a program, so a few errors are possible. Eleven small stops are missing.</li>
      <li>No current file was found for these lines, and their trains are missing:<ul>${lines}</ul></li>
    </ul>
    <h3>Sources</h3>
    <p>The map publishes only calculated times, not the timetables. Trenitalia and Italo timetables: ${link(ARCHIVE, "Italy's national archive of transport data")} (“No licence, no contract”), through deryclem's weekly conversions (${link(TRENITALIA, "Trenitalia")}, ${link(ITALO, "Italo")}), ${link(CC_BY, "CC BY 4.0")}. Trenord: ${link(TRENORD, "Region of Lombardy")}, CC BY 4.0. EAV, Ferrotramviaria, Ferrovie del Gargano and Ferrovie Appulo Lucane: the national archive. ARST: ${link(ARST, "Mobility Database")}, no licence stated. Regional trains of Emilia-Romagna: ${link(EMILIA, "Trenitalia's timetable in PDF")}, no licence stated.</p>
    <p>The places of some stations come from ${link(TRAINLINE, "Trainline's list")}, ${link(ODBL, "ODbL")}. Boundaries: ${link(ISTAT, "ISTAT")}, 1 January 2022, simplified, CC BY 4.0. Residents: ${link(RESIDENTS, "ISTAT")}, 31 December 2021, CC BY 4.0. My own processing, not endorsed by any of the sources. ${link(CODE, "Code and data")}.</p>`;
}
