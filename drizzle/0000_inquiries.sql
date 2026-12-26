CREATE TABLE inquiries (
 id TEXT PRIMARY KEY NOT NULL,
 created_at INTEGER NOT NULL,
 name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 category TEXT NOT NULL,
 customization TEXT NOT NULL,
 quantity TEXT NOT NULL,
 message TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX inquiries_created ON inquiries(created_at DESC);
