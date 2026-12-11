-- Order Documents (Advanced Order Documents feature): letters, certificates, notices and agreements made from
-- the built-in template library. `fields` holds the form values (JSON); `body` is the user's edited text ('' = from template).
CREATE TABLE IF NOT EXISTS order_documents (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    template_id  TEXT NOT NULL,
    category     TEXT NOT NULL DEFAULT '',
    title        TEXT NOT NULL DEFAULT '',
    recipient    TEXT NOT NULL DEFAULT '',
    ref_no       TEXT NOT NULL DEFAULT '',
    letter_date  TEXT NOT NULL DEFAULT '',
    fields       TEXT NOT NULL DEFAULT '{}',
    subject      TEXT NOT NULL DEFAULT '',
    body         TEXT NOT NULL DEFAULT '',
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    deleted_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_order_documents_date ON order_documents(deleted_at, letter_date);
