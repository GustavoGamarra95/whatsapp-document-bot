import pkg from "pg"

const { Pool } = pkg

export const db = new Pool({
    user: "bot",
    host: "postgres",
    database: "documents",
    password: "bot",
    port: 5432
})