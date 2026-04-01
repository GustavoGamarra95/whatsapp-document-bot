import express from "express"
import fs from "fs"
import axios from "axios"

import { fileHash } from "../services/duplicateService.js"
import { readText } from "../services/ocrService.js"
import { sendMessage } from "../services/whatsappService.js"
import { validateComprovante } from "../services/validationService.js"
import { db } from "../db/db.js"

const router = express.Router()

const EVOLUTION_URL = process.env.EVOLUTION_URL || "http://evolution:8080"
const API_KEY = process.env.EVOLUTION_API_KEY || "supersecret"
const INSTANCE = process.env.WHATSAPP_INSTANCE || "test"

async function downloadMedia(msgData) {
    const res = await axios.post(
        `${EVOLUTION_URL}/chat/getBase64FromMediaMessage/${INSTANCE}`,
        {
            message: {
                key: msgData.key,
                message: msgData.message
            },
            convertToMp4: false
        },
        { headers: { apikey: API_KEY } }
    )
    return res.data.base64
}

function saveBase64(base64, filepath) {
    const buffer = Buffer.from(base64, "base64")
    fs.writeFileSync(filepath, buffer)
}

router.post("/", async (req, res) => {
    res.sendStatus(200)

    try {
        const msg = req.body

        const doc = msg?.data?.message?.documentMessage
        const img = msg?.data?.message?.imageMessage

        if (!doc && !img) return

        const sender = msg.data.key.remoteJid
        const filename = doc?.fileName || `${Date.now()}.${img ? "jpg" : "pdf"}`
        const file = `uploads/${Date.now()}_${filename}`

        const base64 = await downloadMedia(msg.data)
        saveBase64(base64, file)

        const hash = fileHash(file)

        const check = await db.query(
            "SELECT id FROM documents WHERE hash=$1",
            [hash]
        )

        const adminPhone = process.env.ADMIN_PHONE

        if (check.rows.length > 0) {

            // Guardar duplicado en la BD para trazabilidad
            await db.query(
                "INSERT INTO documents(phone, filename, filepath, hash, is_duplicate, validation_status) VALUES($1,$2,$3,$4,TRUE,'ok')",
                [sender, filename, file, null]
            )

            await sendMessage(sender, "⚠️ Documento duplicado, ya fue enviado anteriormente.")

        } else {

            const text = await readText(file)
            const { status, issues } = validateComprovante(text)

            await db.query(
                "INSERT INTO documents(phone, filename, filepath, hash, text_content, is_duplicate, validation_status, validation_issues) VALUES($1,$2,$3,$4,$5,FALSE,$6,$7)",
                [sender, filename, file, hash, text, status, JSON.stringify(issues)]
            )

            if (status === "suspicious") {
                await sendMessage(sender, `⚠️ Documento recibido pero presenta inconsistencias:\n${issues.join("\n")}`)
            } else {
                await sendMessage(sender, "✅ Documento recibido correctamente.")
            }

            if (adminPhone && adminPhone !== sender) {
                const alert = status === "suspicious" ? `🚨 Posible adulteración` : `📄 Nuevo documento`
                await sendMessage(
                    adminPhone,
                    `${alert}\n👤 De: ${sender}\n📁 Archivo: ${filename}${status === "suspicious" ? `\n⚠️ ${issues.join(", ")}` : ""}`
                )
            }
        }

    } catch (e) {
        console.error("Webhook error:", e.message)
    }
})

export default router
