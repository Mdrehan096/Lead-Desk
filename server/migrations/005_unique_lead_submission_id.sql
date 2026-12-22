-- Prevent the same form submission from creating multiple leads.
-- NULL submission IDs are allowed for older clients.
CREATE UNIQUE INDEX idx_leads_submission_id
ON leads(submission_id)
WHERE submission_id IS NOT NULL;