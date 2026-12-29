export default async function handler(req, res) {
  return res.status(200).json({
    servizio: "Bus Toscana",
    stato: "attivo",
    messaggio: "Backend pronto per il test dei feed regionali"
  });
}
