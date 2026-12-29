import { Unzip, UnzipInflate, strFromU8 } from "fflate";

export default async function handler(req, res) {
  try {
    const url =
        "https://regionetoscana.smartregion.toscana.it/mobility/artifacts/gtfs";    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Download GTFS fallito: " + response.status);
    }

    let risultati = [];
    let header = [];
    let contenuto = "";
    let trovato = false;

    const unzip = new Unzip((file) => {
      if (!file.name.toLowerCase().endsWith("stops.txt")) return;

      trovato = true;

      file.ondata = (errore, dati, finale) => {
        if (errore) throw errore;

        contenuto += strFromU8(dati);

        if (finale) {
          const righe = contenuto.split(/\r?\n/);
          header = righe[0].split(",");

          const indiceId = header.indexOf("stop_id");
          const indiceCode = header.indexOf("stop_code");
          const indiceName = header.indexOf("stop_name");

          for (const riga of righe.slice(1)) {
            if (!riga) continue;

            const colonne = riga.split(",");

            if (
              colonne[indiceCode]?.replaceAll('"', "").trim() === "FI2311" ||
              colonne[indiceId]?.replaceAll('"', "").trim() === "FI2311"
            ) {
              risultati.push({
                stop_id: colonne[indiceId],
                stop_code: colonne[indiceCode],
                stop_name: colonne[indiceName]
              });
            }
          }
        }
      };

      file.start();
    });

    unzip.register(UnzipInflate);

    const reader = response.body.getReader();

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      unzip.push(value);
    }

    unzip.push(new Uint8Array(0), true);

    return res.status(200).json({
      stato: "Ricerca completata",
      fileTrovato: trovato,
      fermataCercata: "FI2311",
      corrispondenze: risultati.length,
      risultati
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
