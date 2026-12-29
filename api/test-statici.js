import { readFile } from "node:fs/promises";

export default async function handler(req, res) {
  try {
    const trips = await readFile(
      new URL("../dati/trips.txt", import.meta.url),
      "utf8"
    );

    const routes = await readFile(
      new URL("../dati/routes.txt", import.meta.url),
      "utf8"
    );

    return res.status(200).json({
      stato: "Dati statici letti correttamente",
      dimensioneTrips: trips.length,
      dimensioneRoutes: routes.length
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
