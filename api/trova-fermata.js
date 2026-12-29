import { unzipSync, strFromU8 } from "fflate";

function parseCSVLine(line) {
  const result = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      result.push(value);
      value = "";
    } else {
      value += char;
    }
  }

  result.push(value);
  return result;
}

export default async function handler(req, res) {
  try {
    const url =
      "https://dati.toscana.it/dataset/8bb8f8fe-fe7d-41d0-90dc-49f2456180d1/resource/20813d08-a8dd-48ad-9fd5-38ca16a2fd79/download/48-urbanoareametropolitanafiorentina.gtfs";

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Download GTFS fallito: " + response.status);
    }

    const buffer = new Uint8Array(await response.arrayBuffer());
    const files = unzipSync(buffer);

    const stopsFile = Object.keys(files).find(
      name => name.toLowerCase().endsWith("stops.txt")
    );

    if (!stopsFile) {
      throw new Error("File stops.txt non trovato nell'archivio");
    }

    const content = strFromU8(files[stopsFile]);
    const lines = content.split(/\r?\n/).filter(Boolean);

    const headers = parseCSVLine(lines[0]);

    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const stop = {};

      headers.forEach((header, index) => {
        stop[header] = values[index] || "";
      });

      if (
        stop.stop_code?.trim().toUpperCase() === "FI2311" ||
        stop.stop_id?.trim().toUpperCase() === "FI2311"
      ) {
        results.push({
          stop_id: stop.stop_id,
          stop_code: stop.stop_code,
          stop_name: stop.stop_name,
          stop_lat: stop.stop_lat,
          stop_lon: stop.stop_lon
        });
      }
    }

    return res.status(200).json({
      stato: "Ricerca completata",
      file: stopsFile,
      fermataCercata: "FI2311",
      corrispondenze: results.length,
      risultati: results
    });

  } catch (error) {
    return res.status(500).json({
      errore: error.message
    });
  }
}
