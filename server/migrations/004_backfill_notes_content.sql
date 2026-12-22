-- Restore existing note content from the old body column.
UPDATE notes
SET content = body
WHERE content IS NULL;