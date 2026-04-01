import { execSync } from "child_process"
import fs from "fs"
import path from "path"
import Tesseract from "tesseract.js"

const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".gif"]

async function tesseractRead(file) {
    const result = await Tesseract.recognize(file, "spa")
    return result.data.text.trim()
}

export async function readText(file) {
    try {
        const ext = path.extname(file).toLowerCase()

        if (IMAGE_EXTS.includes(ext)) {
            return await tesseractRead(file)
        }

        // PDF — convertir páginas a imágenes
        const pagesDir = `${file}_pages`
        fs.mkdirSync(pagesDir, { recursive: true })

        try {
            execSync(`pdftoppm -r 150 -png "${file}" "${pagesDir}/page"`)

            const pages = fs.readdirSync(pagesDir)
                .filter(f => f.endsWith(".png"))
                .sort()

            let text = ""
            for (const page of pages) {
                try {
                    const result = await Tesseract.recognize(`${pagesDir}/${page}`, "spa")
                    text += result.data.text + "\n"
                } catch (_) {}
            }

            return text.trim()

        } finally {
            fs.rmSync(pagesDir, { recursive: true, force: true })
        }

    } catch (e) {
        console.error("OCR error:", e.message)
        return ""
    }
}
