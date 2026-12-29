import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const GtfsRealtime = require("gtfs-realtime-bindings");

export default async function handler(req, res) {
  try {
    const url =
      "https://regionetoscana.smartregion.toscana.it/mobility/artifacts/gtfs-rt/trip-updates";

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Errore feed: ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    const feed =
      GtfsRealtime.transit_realtime.FeedMessage.decode(buffer);

    const risultati = [];
    const fermate = new Set();

    for (const entity of feed.entity) {
      const updates = entity.tripUpdate?.stopTimeUpdate || [];

      for (const stop of updates) {
        const stopId = String(stop.stopId || "");
        fermate.add(stopId);

        if (stopId === "FI2311") {
          risultati.push({
            corsa: entity.tripUpdate.trip?.tripId || "",
            fermata: stopId,
            arrivo: stop.arrival?.time
              ? new Date(Number(stop.arrival.time) * 1000)
                  .toISOString()
              : null,
            ritardoSecondi: stop.arrival?.delay ?? null
          });
        }
      }
    }

    return res.status(200).json({
      stato: "Feed decodificato",
      entita: feed.entity.length,
      fermataCercata: "FI2311",
      corrispondenze: risultati.length,
      risultati,
      esempioCodiciFermata: [...fermate].slice(0, 30)
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
