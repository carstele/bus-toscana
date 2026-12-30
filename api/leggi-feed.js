import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const GtfsRealtime = require("gtfs-realtime-bindings");

function leggiCSV(riga) {
  return riga.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)
    .map(campo => campo.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'));
}

export default async function handler(req, res) {
  try {
    const url =
      "https://regionetoscana.smartregion.toscana.it/mobility/artifacts/gtfs-rt/trip-updates";

    const [response, tripsTesto, routesTesto] = await Promise.all([
      fetch(url),
      readFile(new URL("../dati/trips.txt", import.meta.url), "utf8"),
      readFile(new URL("../dati/routes.txt", import.meta.url), "utf8")
    ]);

    if (!response.ok) {
      throw new Error(`Errore feed: ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    const feed =
      GtfsRealtime.transit_realtime.FeedMessage.decode(buffer);

    const trips = new Map();
    const routes = new Map();

    for (const riga of tripsTesto.split(/\r?\n/).slice(1)) {
      if (!riga.trim()) continue;

      const campi = leggiCSV(riga);

      trips.set(campi[2], {
        routeId: campi[0],
        destinazione: campi[3]
      });
    }

    for (const riga of routesTesto.split(/\r?\n/).slice(1)) {
      if (!riga.trim()) continue;

      const campi = leggiCSV(riga);

      routes.set(campi[0], {
        linea: campi[2],
        percorso: campi[3]
      });
    }

    const risultati = [];

    for (const entity of feed.entity) {
      const tripUpdate = entity.tripUpdate;
      if (!tripUpdate) continue;

      const tripId = tripUpdate.trip?.tripId || "";
      const datiCorsa = trips.get(tripId);

      if (!datiCorsa) continue;

      const datiLinea = routes.get(datiCorsa.routeId);

      for (const stop of tripUpdate.stopTimeUpdate || []) {
        if (String(stop.stopId) !== "139578") continue;

        const arrivo = stop.arrival?.time
          ? Number(stop.arrival.time)
          : null;

        const minutiAttesa = arrivo
          ? Math.round((arrivo * 1000 - Date.now()) / 60000)
          : null;

        risultati.push({
          corsa: tripId,
          linea: `${datiLinea?.linea || "Sconosciuta"}${
                       datiCorsa.destinazione?.[1] === "-"
                       ? datiCorsa.destinazione[0]
                       : ""
                  }`,          
          destinazione: datiCorsa.destinazione,
          percorso: datiLinea?.percorso || "",
          arrivo: arrivo
            ? new Date(arrivo * 1000).toLocaleString("it-IT", {
                timeZone: "Europe/Rome"
              })
            : null,
          attesaMinuti: minutiAttesa,
          ritardoSecondi: stop.arrival?.delay ?? null
        });
      }
    }

    risultati.sort((a, b) =>
      (a.attesaMinuti ?? Infinity) - (b.attesaMinuti ?? Infinity)
    );
    const risultatiInArrivo = risultati.filter(
        corsa => corsa.attesaMinuti >= 0
        );
    
    return res.status(200).json({
      stato: "Feed decodificato e collegato ai dati statici",
      fermata: "Scala Santa Maria Novella",
      codiceFermata: "FI2311",
      corrispondenze: risultati.length,
      risultati:risultatiInArrivo
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
