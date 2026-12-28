CREATE TABLE invoice_data (owner TEXT NOT NULL, id TEXT NOT NULL, number TEXT COLLATE NOCASE NOT NULL, body TEXT NOT NULL, updated TEXT NOT NULL, synced INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(owner,id), UNIQUE(owner,number));
--> statement-breakpoint
CREATE TABLE registers (owner TEXT PRIMARY KEY, file TEXT, sheet INTEGER, busy INTEGER NOT NULL DEFAULT 0);
