process.on("uncaughtException", (err) => {
    console.error("uncaughtException:", err.message)
})
process.on("unhandledRejection", (err) => {
    console.error("unhandledRejection:", err?.message ?? err)
})

import express from "express"
import cors from "cors"
import fs from "fs"
import path from "path"
import webhook from "./routes/webhook.js"
import whatsapp from "./routes/whatsapp.js"
import { db } from "./db/db.js"

const app = express()

app.use(cors())
app.use(express.json())

app.use("/webhook", webhook)
app.use("/whatsapp", whatsapp)

app.get("/documents", async (req, res) => {
    const result = await db.query("SELECT * FROM documents ORDER BY id DESC")
    res.json(result.rows)
})

app.get("/documents/:id/download", async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM documents WHERE id = $1", [req.params.id])
        if (!result.rows.length) return res.status(404).json({ error: "Not found" })

        const doc = result.rows[0]
        if (!doc.filepath) return res.status(404).json({ error: "Archivo no disponible" })

        const filepath = path.resolve(doc.filepath)
        if (!fs.existsSync(filepath)) return res.status(404).json({ error: "Archivo no encontrado en disco" })

        res.download(filepath, doc.filename)
    } catch (e) {
        res.status(500).json({ error: e.message })
    }
})

// Migración de BD para instancias existentes
async function runMigrations() {
    try {
        await db.query(`ALTER TABLE documents ALTER COLUMN hash DROP NOT NULL`)
    } catch (_) {}
    try {
        await db.query(`ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_hash_key`)
    } catch (_) {}
    await db.query(`ALTER TABLE documents ADD COLUMN IF NOT EXISTS filepath TEXT`)
    await db.query(`ALTER TABLE documents ADD COLUMN IF NOT EXISTS is_duplicate BOOLEAN DEFAULT FALSE`)
    await db.query(`ALTER TABLE documents ADD COLUMN IF NOT EXISTS validation_status TEXT DEFAULT 'ok'`)
    await db.query(`ALTER TABLE documents ADD COLUMN IF NOT EXISTS validation_issues TEXT`)
    console.log("Migrations OK")
}

runMigrations().then(() => {
    app.listen(3000, () => console.log("Bot running"))
})
