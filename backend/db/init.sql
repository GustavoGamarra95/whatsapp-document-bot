CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    phone TEXT NOT NULL,
    filename TEXT NOT NULL,
    filepath TEXT,
    hash TEXT,
    text_content TEXT,
    is_duplicate BOOLEAN DEFAULT FALSE,
    validation_status TEXT DEFAULT 'ok',
    validation_issues TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
