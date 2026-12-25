// Make data/towns.topo.json: the outlines of Italian municipalities at 1 January 2025.
//
//   node pipeline/outlines.mjs raw/Com01012022_g_WGS84.shp        (from maps/house-prices/)
//
// ISTAT's site refuses downloads by programs, so the start is its 2022 file, fetched
// by hand. Since then the list of towns has changed only by the mergers below.
import { execFileSync } from "node:child_process";

const MERGERS = [
  ["005122", "Moransengo-Tonengo", ["005079", "005110"]],
  ["012144", "Bardello con Malgesso e Bregano", ["012009", "012018", "012095"]],
  ["013256", "Uggiate con Ronago", ["013199", "013228"]],
  ["018026", "Campospinoso Albaredo", ["018002", "018026"]],
  ["024128", "Sovizzo", ["024044", "024103"]],
  ["025075", "Setteville", ["025002", "025070"]],
  ["028108", "Santa Caterina d'Este", ["028022", "028098"]],
];

const into = Object.fromEntries(MERGERS.flatMap(([code, , parts]) => parts.map((part) => [part, code])));
const names = Object.fromEntries(MERGERS.map(([code, name]) => [code, name]));
const rename = `into = ${JSON.stringify(into)}, names = ${JSON.stringify(names)},
  code = into[PRO_COM_T] || PRO_COM_T, name = names[code] || COMUNE`;

execFileSync(
  "npx",
  ["--yes", "mapshaper@0.6.102", process.argv[2], "encoding=utf8", "-each", rename, "-dissolve", "code", "copy-fields=name",
    "-simplify", "weighted", "12%", "keep-shapes", "-clean", "-proj", "wgs84", "-rename-layers", "units",
    "-o", "data/towns.topo.json", "format=topojson", "quantization=60000"],
  { stdio: "inherit" },
);
