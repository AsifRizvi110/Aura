CREATE TABLE partner_locks (
 email TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL, secret TEXT NOT NULL,
 password_hash TEXT, last_step INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0,
 blocked_until INTEGER DEFAULT 0, ticket TEXT, expires INTEGER DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE partner_events (
 email TEXT NOT NULL, occurred INTEGER NOT NULL, event TEXT NOT NULL
);
