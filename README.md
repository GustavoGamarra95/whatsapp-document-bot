<div align="center">

# 📄 WhatsApp Document Bot

**Bot inteligente para recepción, validación y archivo de documentos financieros vía WhatsApp**

![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge)

</div>

---

## ¿Qué hace?

Recibe comprobantes de pago enviados por WhatsApp (PDFs e imágenes), los procesa con OCR, valida su autenticidad y los archiva en una base de datos. Un dashboard en tiempo real permite visualizar y gestionar todos los documentos recibidos.

```
Usuario envía comprobante → WhatsApp → Bot → OCR + Validación → Base de datos
                                                                      ↓
                                                             Dashboard en tiempo real
```

---

## ✨ Características

| Función | Descripción |
|---|---|
| 📥 **Recepción automática** | Descarga PDFs e imágenes enviados por WhatsApp sin intervención manual |
| 🔍 **OCR inteligente** | Extrae texto de imágenes y PDFs multipágina con Tesseract.js |
| ✅ **Validación de documentos** | Verifica CNPJ, CPF, códigos Pix y fechas de transferencia |
| 🔁 **Detección de duplicados** | Hash SHA256 por archivo para detectar comprobantes repetidos |
| 🚨 **Alertas al administrador** | Notificaciones automáticas de documentos sospechosos o duplicados |
| 📊 **Dashboard en tiempo real** | Interfaz visual con estado de conexión, tabla de documentos y descarga de archivos |
| 🐳 **Listo para Docker** | Stack completo orquestado con Docker Compose |

---

## 🛠️ Tecnologías

**Backend**
- [Node.js 20](https://nodejs.org/) + [Express.js](https://expressjs.com/) — API REST (ES Modules)
- [PostgreSQL](https://www.postgresql.org/) — Almacenamiento de documentos y metadatos
- [Redis](https://redis.io/) — Caché (vía Evolution API)
- [Tesseract.js](https://tesseract.projectnaptha.com/) — OCR de imágenes
- [Poppler](https://poppler.freedesktop.org/) (`pdftoppm`) — Conversión PDF a imagen
- [Evolution API](https://doc.evolution-api.com/) — Integración WhatsApp (Baileys)

**Dashboard**
- [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Chart.js](https://www.chartjs.org/) — Gráficos y estadísticas

---

## 🚀 Instalación

### Requisitos previos

- [Docker](https://www.docker.com/) y Docker Compose instalados
- Una instancia de Evolution API (incluida en el compose)

### 1. Clonar el repositorio

```bash
git clone https://github.com/GustavoGamarra95/whatsapp-document-bot.git
cd whatsapp-document-bot
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Editar `.env` con tus valores:

```env
# PostgreSQL
POSTGRES_USER=bot
POSTGRES_PASSWORD=tu_password_segura
POSTGRES_DB=documents
POSTGRES_PORT=5435

# Redis
REDIS_URI=redis://bot_cache:6379

# Evolution API (WhatsApp)
EVOLUTION_API_KEY=tu_api_key
EVOLUTION_PORT=8081
WHATSAPP_INSTANCE=mi_instancia

# Backend
BACKEND_PORT=3000
WEBHOOK_URL=http://backend:3000/webhook
ADMIN_PHONE=549XXXXXXXXXX   # Número del administrador (con código de país)

# Dashboard
DASHBOARD_PORT=5173
```

### 3. Levantar los servicios

```bash
docker compose up -d
```

Servicios disponibles:

| Servicio | URL |
|---|---|
| Backend API | `http://localhost:3000` |
| Dashboard | `http://localhost:5173` |
| Evolution API | `http://localhost:8081` |
| PostgreSQL | `localhost:5435` |

### 4. Conectar WhatsApp

1. Abrir el dashboard en `http://localhost:5173`
2. Hacer clic en **Conectar WhatsApp**
3. Escanear el código QR con tu teléfono
4. ¡Listo! El bot comenzará a recibir documentos

---

## 📁 Estructura del proyecto

```
whatsapp-document-bot/
├── backend/
│   ├── routes/
│   │   ├── webhook.js          # Recepción de mensajes de WhatsApp
│   │   └── whatsapp.js         # Gestión de conexión y estado
│   ├── services/
│   │   ├── whatsappService.js  # Envío de mensajes y notificaciones
│   │   ├── ocrService.js       # Extracción de texto (Tesseract + PDF)
│   │   ├── validationService.js # Validación de documentos financieros
│   │   └── duplicateService.js # Detección de duplicados por hash
│   ├── db/
│   │   ├── db.js               # Pool de conexión PostgreSQL
│   │   └── init.sql            # Esquema de base de datos
│   ├── server.js               # Punto de entrada + migraciones automáticas
│   └── Dockerfile
├── dashboard/
│   ├── src/
│   │   └── App.jsx             # Dashboard principal (React)
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 📋 API Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/webhook` | Recibe eventos de WhatsApp (documentos) |
| `GET` | `/whatsapp/status` | Estado de la conexión WhatsApp |
| `POST` | `/whatsapp/connect` | Inicia conexión y genera QR |
| `POST` | `/whatsapp/webhook` | Configura el webhook en Evolution API |
| `GET` | `/documents` | Lista todos los documentos recibidos |
| `GET` | `/documents/:id/download` | Descarga el archivo original |

---

## 🔒 Seguridad

- El archivo `.env` está excluido del repositorio — **nunca lo subas a git**
- La carpeta `uploads/` con archivos recibidos tampoco se versiona
- Se recomienda usar un reverse proxy (nginx/Traefik) con HTTPS en producción
- Rotar la `EVOLUTION_API_KEY` periódicamente

---

## 📸 Capturas

<div align="center">

> *Dashboard mostrando documentos recibidos, estado de conexión WhatsApp y tabla de validaciones*

</div>

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor abre un issue antes de enviar un pull request para discutir los cambios propuestos.

1. Fork del repositorio
2. Crear rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -m 'feat: descripción del cambio'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abrir Pull Request

---

<div align="center">

Hecho con ☕ y Node.js

</div>
