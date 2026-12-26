ALTER TABLE inquiries ADD COLUMN status TEXT NOT NULL DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN notes TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN order_product TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN units INTEGER;
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN deadline TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN tracking TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN updated_at INTEGER;
--> statement-breakpoint
CREATE INDEX inquiries_status_created ON inquiries(status, created_at DESC);
--> statement-breakpoint
ALTER TABLE inquiries ADD COLUMN alerts TEXT NOT NULL DEFAULT '';
