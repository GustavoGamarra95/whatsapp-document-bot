#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE evolution;
    GRANT ALL PRIVILEGES ON DATABASE evolution TO $POSTGRES_USER;

    CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        phone TEXT NOT NULL,
        filename TEXT NOT NULL,
        hash TEXT UNIQUE NOT NULL,
        text_content TEXT,
        created_at TIMESTAMP DEFAULT NOW()
    );
EOSQL
