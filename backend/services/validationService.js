function cleanDigits(s) {
    return (s || "").replace(/\D/g, "")
}

function validateCNPJ(cnpj) {
    const n = cleanDigits(cnpj)
    if (n.length !== 14) return false
    if (/^(.)\1+$/.test(n)) return false

    const d = n.split("").map(Number)
    const mod11 = (sum) => { const r = sum % 11; return r < 2 ? 0 : 11 - r }
    const calc = (digits, weights) => digits.reduce((acc, x, i) => acc + x * weights[i], 0)

    const v1 = mod11(calc(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]))
    const v2 = mod11(calc(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]))

    return d[12] === v1 && d[13] === v2
}

function validateCPF(cpf) {
    const n = cleanDigits(cpf)
    if (n.length !== 11) return false
    if (/^(.)\1+$/.test(n)) return false

    const d = n.split("").map(Number)
    const calc = (size) => {
        const sum = d.slice(0, size).reduce((acc, x, i) => acc + x * (size + 1 - i), 0)
        const r = (sum * 10) % 11
        return r >= 10 ? 0 : r
    }

    return d[9] === calc(9) && d[10] === calc(10)
}

function validatePixCode(code) {
    const clean = (code || "").replace(/\s/g, "")
    return /^E[0-9A-Fa-f]{30,}$/.test(clean)
}

export function validateComprovante(text) {
    if (!text || text.trim().length < 20) {
        return { status: "unreadable", issues: ["No se pudo extraer texto del documento"] }
    }

    const issues = []
    const t = text.replace(/\r/g, "")
    const isSISBB = /SISBB|BANCO DO BRASIL/i.test(t)
    const isPix = /PIX|LIQUIDA[ÇC][AÃ]O|COMPROVANTE/i.test(t)

    if (!isSISBB && !isPix) {
        return { status: "unknown", issues: ["Tipo de comprobante no reconocido"] }
    }

    // Validar CNPJs encontrados
    for (const m of t.matchAll(/\b\d{2}[.\s]\d{3}[.\s]\d{3}[\/\\\s]\d{4}[-.\s]\d{2}\b/g)) {
        if (!validateCNPJ(m[0])) {
            issues.push(`CNPJ inválido: ${m[0].trim()}`)
        }
    }

    // Validar CPFs encontrados
    for (const m of t.matchAll(/\b\d{3}[.\s]\d{3}[.\s]\d{3}[-.\s]\d{2}\b/g)) {
        if (!validateCPF(m[0])) {
            issues.push(`CPF inválido: ${m[0].trim()}`)
        }
    }

    // Pix: validar formato del código de autenticación
    if (isPix) {
        const authMatch = t.match(/AUTENTICAÇÃO\s*\n([^\n]+)/i)
        if (authMatch && !validatePixCode(authMatch[1].trim())) {
            issues.push("Código de autenticación Pix con formato inválido")
        }
    }

    // Validar que la fecha no sea futura
    const dateMatch = t.match(/(?:DATA|LIQUIDA[ÇC][AÃ]O)[:\s\-–]*(\d{2}\/\d{2}\/\d{4})/i)
    if (dateMatch) {
        const [d, mo, y] = dateMatch[1].split("/").map(Number)
        if (new Date(y, mo - 1, d) > new Date()) {
            issues.push("Fecha del comprobante es futura")
        }
    }

    return { status: issues.length ? "suspicious" : "ok", issues }
}
