CREATE TABLE sheet_bridge (id INTEGER PRIMARY KEY, invitation TEXT, expires INTEGER, credential TEXT, last_seen INTEGER, problem TEXT);
--> statement-breakpoint
INSERT INTO sheet_bridge(id) VALUES(1);
--> statement-breakpoint
CREATE TRIGGER invoice_one_per_inquiry BEFORE INSERT ON invoice_data
WHEN coalesce(json_extract(NEW.body,'$.inquiry'),'')<>'' AND EXISTS (
 SELECT 1 FROM invoice_data WHERE owner=NEW.owner AND id<>NEW.id AND json_extract(body,'$.inquiry')=json_extract(NEW.body,'$.inquiry'))
BEGIN SELECT RAISE(IGNORE); END;
