import express from "express"
import axios from "axios"

const router = express.Router()

const EVOLUTION_URL = process.env.EVOLUTION_URL || "http://evolution:8080"
const API_KEY = process.env.EVOLUTION_API_KEY || "supersecret"
const INSTANCE = process.env.WHATSAPP_INSTANCE || "test"
const WEBHOOK_URL = process.env.WEBHOOK_URL || "http://backend:3000/webhook"

const headers = { apikey: API_KEY }

// Crear instancia y obtener QR
router.post("/connect", async (req, res) => {
    try {
        // Intentar crear instancia (puede ya existir)
        try {
            await axios.post(
                `${EVOLUTION_URL}/instance/create`,
                { instanceName: INSTANCE, qrcode: true, integration: "WHATSAPP-BAILEYS" },
                { headers }
            )
        } catch (_) {}

        const r = await axios.get(
            `${EVOLUTION_URL}/instance/connect/${INSTANCE}`,
            { headers }
        )
        res.json(r.data)
    } catch (e) {
        res.status(500).json({ error: e.message })
    }
})

// Estado de conexión
router.get("/status", async (req, res) => {
    try {
        const r = await axios.get(
            `${EVOLUTION_URL}/instance/connectionState/${INSTANCE}`,
            { headers }
        )
        res.json(r.data)
    } catch (e) {
        res.status(500).json({ error: e.message })
    }
})

// Configurar webhook
router.post("/webhook", async (req, res) => {
    try {
        const r = await axios.post(
            `${EVOLUTION_URL}/webhook/set/${INSTANCE}`,
            {
                webhook: {
                    enabled: true,
                    url: WEBHOOK_URL,
                    webhook_by_events: false,
                    events: ["MESSAGES_UPSERT"]
                }
            },
            { headers }
        )
        res.json(r.data)
    } catch (e) {
        res.status(500).json({ error: e.message })
    }
})

export default router
