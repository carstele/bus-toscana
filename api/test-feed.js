export default async function handler(req, res) {
  try {
    const url =
      "https://regionetoscana.smartregion.toscana.it/mobility/artifacts/gtfs-rt/trip-updates";

    const response = await fetch(url);

    if (!response.ok) {
      return res.status(502).json({
        errore: "Feed regionale non raggiungibile",
        stato: response.status
      });
    }

    const data = await response.arrayBuffer();

    return res.status(200).json({
      servizio: "Bus Toscana",
      feed: "TripUpdates",
      stato: "letto correttamente",
      dimensioneByte: data.byteLength,
      contentType: response.headers.get("content-type")
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
