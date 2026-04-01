import axios from "axios"

const EVOLUTION_URL = process.env.EVOLUTION_URL || "http://evolution:8080"
const API_KEY = process.env.EVOLUTION_API_KEY || "supersecret"
const INSTANCE = process.env.WHATSAPP_INSTANCE || "test"

export async function sendMessage(number, message) {
    await axios.post(
        `${EVOLUTION_URL}/message/sendText/${INSTANCE}`,
        { number, text: message },
        { headers: { apikey: API_KEY } }
    )
}