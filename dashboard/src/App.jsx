import { useEffect, useState, useRef, useCallback } from "react"
import axios from "axios"

const API = "http://localhost:3000"

// ─── OCR Parser ──────────────────────────────────────────────────────────────

function parseComprovante(text) {
    if (!text) return {}
    const t = text.replace(/\r/g, "")

    // SISBB – Banco do Brasil (transferencia entre cuentas)
    if (/SISBB|BANCO DO BRASIL/i.test(t)) {
        const val     = (t.match(/VALOR[:\s]+([\d.,]+)/i) || [])[1]
        const data    = (t.match(/DATA[:\s]*([\d/]+)/i) || [])[1]
        const oriNome = (t.match(/(?:^|\n)CLIENTE:\s*(.+)/i) || [])[1]?.trim()
        const agCtaO  = t.match(/AGÊNCIA[:\s]+([\d-]+)\s+CONTA[:\s]+([\S]+)/i)

        const favIdx = t.search(/FAVORECIDO/i)
        let destNome = null, destDoc = null
        if (favIdx !== -1) {
            const blk  = t.slice(favIdx)
            destNome   = (blk.match(/CLIENTE:\s*(.+)/i) || [])[1]?.trim() || null
            const agCt = blk.match(/AGÊNCIA[:\s]+([\d-]+)\s+CONTA[:\s]+([\S]+)/i)
            destDoc    = agCt ? `Ag ${agCt[1]} Ct ${agCt[2]}` : null
        }

        return {
            tipo:      "Transf. BB",
            valor:     val ? `R$ ${val}` : "—",
            dataPago:  data || "—",
            status:    "—",
            oriNome:   oriNome || "—",
            oriDoc:    agCtaO ? `Ag ${agCtaO[1]} Ct ${agCtaO[2]}` : "—",
            destNome:  destNome || "—",
            destDoc:   destDoc || "—",
            autent:    "—",
        }
    }

    // Pix / Comprovante
    if (/PIX|LIQUIDA[ÇC][AÃ]O|COMPROVANTE/i.test(t)) {
        const lines = t.split("\n").map(l => l.trim()).filter(Boolean)
        const after = (key) => {
            const i = lines.findIndex(l => l.toUpperCase() === key.toUpperCase())
            return i !== -1 && lines[i + 1] ? lines[i + 1] : null
        }

        const nomes = [], cnpjs = []
        lines.forEach((l, i) => {
            if (/^NOME$/i.test(l) && lines[i + 1])            nomes.push(lines[i + 1])
            if (/^CPF\s*[/\\]\s*CNPJ$/i.test(l) && lines[i + 1]) cnpjs.push(lines[i + 1])
        })

        let dataPago = after("LIQUIDAÇÃO")
        if (!dataPago) {
            const m = t.match(/Liquida[çc][aã]o\s*[-–]\s*([\d/,: ]+)/i)
            if (m) dataPago = m[1].trim()
        }

        const rawAutent = after("AUTENTICAÇÃO") || ""

        return {
            tipo:     after("TIPO") || "Pix",
            valor:    after("VALOR") || "—",
            dataPago: dataPago || "—",
            status:   after("STATUS") || "—",
            oriNome:  nomes[0] || "—",
            oriDoc:   cnpjs[0] || "—",
            destNome: nomes[1] || "—",
            destDoc:  cnpjs[1] || "—",
            autent:   rawAutent.length > 22 ? rawAutent.slice(0, 22) + "…" : rawAutent || "—",
        }
    }

    return { tipo: "—", valor: "—", dataPago: "—", status: "—", oriNome: "—", oriDoc: "—", destNome: "—", destDoc: "—", autent: "—" }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtPhone(phone) {
    return (phone || "").replace(/@s\.whatsapp\.net|@g\.us/g, "")
}

function fmtDate(ts) {
    if (!ts) return "—"
    return new Date(ts).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
}

function estadoInfo(doc) {
    if (doc.is_duplicate) return { label: "Duplicado", color: "#e65100", bg: "#fff3e0", icon: "⚠️" }
    if (doc.validation_status === "suspicious") {
        const issues = (() => { try { return JSON.parse(doc.validation_issues || "[]") } catch { return [] } })()
        return { label: "Adulterado", color: "#b71c1c", bg: "#fce8e6", icon: "🚨", title: issues.join(" | ") }
    }
    if (doc.validation_status === "unreadable") return { label: "No legible", color: "#555", bg: "#f0f0f0", icon: "📄" }
    if (doc.validation_status === "unknown")    return { label: "Desconocido", color: "#5d4037", bg: "#efebe9", icon: "❓" }
    return { label: "OK", color: "#1e7e34", bg: "#e6f4ea", icon: "✅" }
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
    root:       { fontFamily: "Segoe UI, sans-serif", background: "#f0f2f5", minHeight: "100vh", padding: "24px" },
    header:     { display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" },
    logo:       { fontSize: "32px" },
    title:      { margin: 0, fontSize: "22px", color: "#111" },
    grid:       { display: "grid", gridTemplateColumns: "300px 1fr", gap: "20px", alignItems: "start" },
    card:       { background: "#fff", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" },
    cardTitle:  { margin: "0 0 16px", fontSize: "15px", fontWeight: 600, color: "#333" },
    badge: (c) => ({
        display: "inline-flex", alignItems: "center", gap: "6px",
        padding: "4px 10px", borderRadius: "20px", fontSize: "13px", fontWeight: 500,
        background: c === "green" ? "#e6f4ea" : c === "yellow" ? "#fff8e1" : "#fce8e6",
        color:      c === "green" ? "#1e7e34" : c === "yellow" ? "#b45309" : "#c0392b",
    }),
    dot: (c) => ({
        width: "8px", height: "8px", borderRadius: "50%",
        background: c === "green" ? "#1e7e34" : c === "yellow" ? "#f59e0b" : "#c0392b",
    }),
    btn: (v) => ({
        width: "100%", padding: "10px", borderRadius: "8px",
        cursor: "pointer", fontWeight: 600, fontSize: "14px", marginTop: "12px",
        background: v === "primary" ? "#25d366" : "#fff",
        color:      v === "primary" ? "#fff" : "#555",
        border:     v === "secondary" ? "1px solid #ddd" : "none",
    }),
    qrWrap:  { textAlign: "center", marginTop: "16px" },
    qrImg:   { width: "200px", height: "200px", borderRadius: "8px", border: "1px solid #eee" },
    qrHint:  { fontSize: "12px", color: "#888", marginTop: "8px" },
    whRow:   { display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", padding: "10px", background: "#f8f9fa", borderRadius: "8px", fontSize: "13px", color: "#555" },
    tableWrap: { overflowX: "auto" },
    table:   { width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "1100px" },
    th:      { textAlign: "left", padding: "9px 10px", fontSize: "11px", fontWeight: 700, color: "#888", borderBottom: "2px solid #eee", textTransform: "uppercase", whiteSpace: "nowrap" },
    td:      { padding: "10px 10px", color: "#333", borderBottom: "1px solid #f5f5f5", whiteSpace: "nowrap", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis" },
    empty:   { textAlign: "center", padding: "40px", color: "#aaa", fontSize: "14px" },
    btnDl:   { padding: "4px 10px", borderRadius: "6px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: "12px", color: "#333", fontWeight: 500 },
}

// ─── Components ───────────────────────────────────────────────────────────────

function EstadoBadge({ doc }) {
    const { label, color, bg, icon, title } = estadoInfo(doc)
    return (
        <span title={title || label} style={{
            display: "inline-block", padding: "3px 8px", borderRadius: "12px",
            fontSize: "11px", fontWeight: 700, background: bg, color, whiteSpace: "nowrap", cursor: title ? "help" : "default",
        }}>
            {icon} {label}
        </span>
    )
}

function statusColor(state) {
    if (state === "open") return "green"
    if (state === "connecting") return "yellow"
    return "red"
}
function statusLabel(state) {
    if (state === "open") return "Conectado"
    if (state === "connecting") return "Conectando..."
    return "Desconectado"
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
    const [docs, setDocs]           = useState([])
    const [status, setStatus]       = useState("unknown")
    const [qr, setQr]               = useState(null)
    const [loading, setLoading]     = useState(false)
    const [webhookSet, setWebhookSet] = useState(false)
    const pollRef = useRef(null)

    const loadDocs = useCallback(() => {
        axios.get(`${API}/documents`).then(r => setDocs(r.data)).catch(() => {})
    }, [])

    const configureWebhook = useCallback(async () => {
        try { await axios.post(`${API}/whatsapp/webhook`); setWebhookSet(true) } catch (_) {}
    }, [])

    const checkStatus = useCallback(async () => {
        try {
            const r = await axios.get(`${API}/whatsapp/status`)
            const state = r.data?.instance?.state ?? r.data?.state ?? "close"
            setStatus(state)
            if (state === "open") {
                setQr(null)
                clearInterval(pollRef.current)
                await configureWebhook()
                loadDocs()
            }
        } catch (_) {}
    }, [configureWebhook, loadDocs])

    const handleConnect = async () => {
        setLoading(true); setQr(null)
        try {
            const r = await axios.post(`${API}/whatsapp/connect`)
            const b64 = r.data?.base64 ?? r.data?.qrcode?.base64 ?? r.data?.qr
            if (b64) setQr(b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`)
            setStatus("connecting")
            clearInterval(pollRef.current)
            pollRef.current = setInterval(checkStatus, 3000)
        } catch (e) {
            alert("Error al conectar: " + (e.response?.data?.error ?? e.message))
        }
        setLoading(false)
    }

    const handleDownload = (doc) => {
        window.open(`${API}/documents/${doc.id}/download`, "_blank")
    }

    useEffect(() => {
        checkStatus()
        loadDocs()
        const interval = setInterval(loadDocs, 10000)
        return () => { clearInterval(pollRef.current); clearInterval(interval) }
    }, [checkStatus, loadDocs])

    const color = statusColor(status)

    return (
        <div style={S.root}>
            <div style={S.header}>
                <span style={S.logo}>📄</span>
                <h1 style={S.title}>WhatsApp Document Bot</h1>
            </div>

            <div style={S.grid}>

                {/* Panel WhatsApp */}
                <div style={S.card}>
                    <p style={S.cardTitle}>Conexión WhatsApp</p>
                    <div style={S.badge(color)}>
                        <span style={S.dot(color)} />
                        {statusLabel(status)}
                    </div>

                    {status !== "open"
                        ? <button style={S.btn("primary")} onClick={handleConnect} disabled={loading}>
                            {loading ? "Generando QR..." : "📱 Conectar WhatsApp"}
                          </button>
                        : <button style={S.btn("secondary")} onClick={handleConnect} disabled={loading}>
                            🔄 Reconectar
                          </button>
                    }

                    {qr && (
                        <div style={S.qrWrap}>
                            <img src={qr} alt="QR Code" style={S.qrImg} />
                            <p style={S.qrHint}>Escaneá con WhatsApp → Dispositivos vinculados</p>
                        </div>
                    )}

                    {webhookSet && <div style={S.whRow}>✅ Webhook configurado</div>}
                </div>

                {/* Panel documentos */}
                <div style={S.card}>
                    <p style={S.cardTitle}>Comprobantes recibidos ({docs.length})</p>

                    <div style={S.tableWrap}>
                        <table style={S.table}>
                            <thead>
                                <tr>
                                    <th style={S.th}>Estado</th>
                                    <th style={S.th}>Enviado por</th>
                                    <th style={S.th}>Recibido</th>
                                    <th style={S.th}>Tipo</th>
                                    <th style={S.th}>Valor</th>
                                    <th style={S.th}>Fecha pago</th>
                                    <th style={S.th}>Status pago</th>
                                    <th style={S.th}>Origen</th>
                                    <th style={S.th}>Destino</th>
                                    <th style={S.th}>Doc destino</th>
                                    <th style={S.th}>Autenticación</th>
                                    <th style={S.th}>Archivo</th>
                                    <th style={S.th}>Descargar</th>
                                </tr>
                            </thead>
                            <tbody>
                                {docs.length === 0 ? (
                                    <tr>
                                        <td colSpan={13} style={S.empty}>No hay documentos aún</td>
                                    </tr>
                                ) : docs.map(d => {
                                    const p = parseComprovante(d.text_content)
                                    return (
                                        <tr key={d.id}>
                                            <td style={S.td}><EstadoBadge doc={d} /></td>
                                            <td style={S.td}>{fmtPhone(d.phone)}</td>
                                            <td style={S.td}>{fmtDate(d.created_at)}</td>
                                            <td style={S.td}>{p.tipo || "—"}</td>
                                            <td style={{ ...S.td, fontWeight: 600 }}>{p.valor || "—"}</td>
                                            <td style={S.td}>{p.dataPago || "—"}</td>
                                            <td style={S.td}>{p.status || "—"}</td>
                                            <td style={S.td} title={p.oriNome}>{p.oriNome || "—"}</td>
                                            <td style={S.td} title={p.destNome}>{p.destNome || "—"}</td>
                                            <td style={S.td} title={p.destDoc}>{p.destDoc || "—"}</td>
                                            <td style={S.td} title={p.autent}>{p.autent || "—"}</td>
                                            <td style={S.td} title={d.filename}>{d.filename}</td>
                                            <td style={S.td}>
                                                <button style={S.btnDl} onClick={() => handleDownload(d)}>
                                                    ↓ Bajar
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    )
}
