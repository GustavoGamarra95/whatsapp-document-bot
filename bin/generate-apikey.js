#!/usr/bin/env node
import crypto from "crypto"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.join(__dirname, "../evolution/config.env")

const apiKey = crypto.randomBytes(32).toString("hex")

let content = fs.readFileSync(envPath, "utf8")
content = content.replace(/^AUTHENTICATION_API_KEY=.*/m, `AUTHENTICATION_API_KEY=${apiKey}`)
fs.writeFileSync(envPath, content)

console.log(`API Key generada: ${apiKey}`)
console.log(`Guardada en: ${envPath}`)
console.log("")
console.log("Recuerda reiniciar el contenedor para aplicar el cambio:")
console.log("  docker compose restart evolution")
