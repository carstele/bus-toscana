export default async function handler(req, res) {
  try {
    const risposta = await fetch(
      "https://bus-toscana.vercel.app/api/leggi-feed"
    );

    if (!risposta.ok) {
      throw new Error("Errore nel recupero degli autobus");
    }

    const dati = await risposta.json();

    const autobus = dati.risultati || [];

    let testo;

    if (autobus.length === 0) {
      testo = "Al momento non risultano autobus in arrivo alla fermata Scala Santa Maria Novella.";
    } else {
      const elenco = autobus.slice(0, 5).map(bus => {
        const attesa = bus.attesaMinuti <= 0
          ? "sta arrivando"
          : `arriva tra ${bus.attesaMinuti} minuti`;

        return `La linea ${bus.linea} per ${bus.destinazione}, ${attesa}`;
      });

      testo = "Alla fermata Scala Santa Maria Novella: " +
        elenco.join(". ") + ".";
    }

    return res.status(200).json({
      version: "1.0",
      response: {
        outputSpeech: {
          type: "PlainText",
          text: testo
        },
        shouldEndSession: true
      }
    });

  } catch (error) {
    return res.status(200).json({
      version: "1.0",
      response: {
        outputSpeech: {
          type: "PlainText",
          text: "Mi dispiace, al momento non riesco a recuperare gli orari degli autobus."
        },
        shouldEndSession: true
      }
    });
  }
}
