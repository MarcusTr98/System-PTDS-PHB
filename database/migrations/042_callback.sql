ALTER TABLE citizen_status_reports ADD COLUMN callback_phone varchar(16)
 CHECK (callback_phone ~ '^(0[1-9][0-9]{8,9}|[+]84[1-9][0-9]{8,9})$');
