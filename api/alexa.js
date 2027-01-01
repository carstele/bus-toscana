function alexaResponse(text, endSession = true) {
  return {
    version: "1.0",
    response: {
      outputSpeech: {
        type: "PlainText",
        text
      },
      shouldEndSession: endSession
    }
  };
}

async function leggiAutobus() {
  const risposta = await fetch(
    "https://bus-toscana.vercel.app/api/leggi-feed"
  );

  if (!risposta.ok) {
    throw new Error("Errore nel recupero degli autobus");
  }

  const dati = await risposta.json();
  const autobus = dati.risultati || [];

  if (autobus.length === 0) {
    return "Al momento non risultano autobus in arrivo alla fermata Scala Santa Maria Novella.";
  }

  const elenco = autobus.slice(0, 5).map(bus => {
    const attesa = bus.attesaMinuti <= 0
      ? "sta arrivando"
      : `arriva tra ${bus.attesaMinuti} ${
          bus.attesaMinuti === 1 ? "minuto" : "minuti"
        }`;

     const destinazione = bus.destinazione.replace(/^[A-Z]-/, "");
     return `La linea ${bus.linea} per ${destinazione}, ${attesa}`;    
  });

  return "Alla fermata Scala Santa Maria Novella: " +
    elenco.join(". ") + ".";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Bus Toscana attivo");
  }

  try {
    const body = req.body;

    if (!body || typeof body !== "object") {
      return res.status(400).json(
        alexaResponse("Richiesta non valida.")
      );
    }

    const requestType = body.request?.type;

    // Apertura della skill
    if (requestType === "LaunchRequest") {
      const testo = await leggiAutobus();

      return res.status(200).json(
        alexaResponse(testo)
      );
    }

    // Richieste dell'utente
    if (requestType === "IntentRequest") {
      const intent = body.request.intent;

      if (
        intent.name === "AMAZON.CancelIntent" ||
        intent.name === "AMAZON.StopIntent"
      ) {
        return res.status(200).json(
          alexaResponse("Arrivederci!")
        );
      }

      if (intent.name === "AMAZON.HelpIntent") {
        return res.status(200).json(
          alexaResponse(
            "Puoi chiedermi quali autobus arrivano alla fermata Scala Santa Maria Novella."
          )
        );
      }

      if (intent.name === "ChiediAutobusIntent") {
        const testo = await leggiAutobus();

        return res.status(200).json(
          alexaResponse(testo)
        );
      }
    }

    return res.status(200).json(
      alexaResponse("Non ho capito la richiesta. Puoi riprovare?")
    );

  } catch (error) {
    console.error("Errore Bus Toscana:", error);

    return res.status(200).json(
      alexaResponse(
        "Mi dispiace, al momento non riesco a recuperare gli orari degli autobus. Riprova tra poco."
      )
    );
  }
}
