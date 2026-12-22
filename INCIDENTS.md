 Incident 1: Late-night leads missing from the daily digest

 1. How I found the issue
While testing the daily digest, I noticed that leads submitted shortly after midnight IST were missing from the summary. I reproduced the issue using a test in `test/digest.test.js`, which initially failed (expected 1 lead but received 0).

 2. Root Cause
The digest start time in `server/lib/digest.js` did not specify a timezone. JavaScript used the server's local timezone instead of IST, causing some early-morning leads to be excluded.

 3. Fix
I added the IST offset (`+05:30`) to the start time so both digest boundaries use the correct timezone.

 4. Testing
Ran `node --test test/digest.test.js`.

- Before fix: Test failed.
- After fix: Test passed.

 5. Impact
Ensures all leads submitted during the IST day are included in the correct daily digest, preventing missed enquiries.

**Status: Fixed and verified.**

# Incident 2: Today's leads counter drops to zero

## 1. How I found the issue
While testing the dashboard statistics, I noticed that the today's leads counter could show zero even when leads already existed in the database. I reproduced this issue using a test in `test/stats.test.js`.

## 2. Root Cause
The counter was stored in an in-memory variable (`leadsToday`). Since multiple server instances can run independently in AWS Lambda, each instance maintained its own counter. A newly started instance therefore showed zero instead of the actual number of leads.

## 3. Fix
I removed the in-memory counter and changed the `/api/stats` endpoint to calculate today's lead count directly from SQLite. The query uses IST date boundaries converted to UTC, ensuring that only leads submitted during the current IST day are counted.

## 4. Testing
Ran `node --test test/stats.test.js`.

- Before fix: The test failed because the counter returned 0 instead of 1.
- After fix: Both tests passed.
- Verified existing leads are counted and the count increases after a new lead is submitted.

## 5. Impact
The dashboard now gets a consistent count from the database, even when a new server instance starts.

**Status: Fixed and verified.**


## Incident 3: Leads list takes several seconds to load

**Problem:** The leads list took several seconds to load, even when the database contained only a few hundred leads.

**Root Cause:** The `/api/leads` endpoint used an N+1 query pattern. It first fetched all leads, then executed two additional SQL queries for every lead: one to retrieve the owner's name and another to count its notes. For 400 leads, this could result in 801 database queries.

**How it was found:** Inspected the `/api/leads` endpoint and identified the database queries inside the `leads.map()` loop. Added a regression test in `test/api.test.js` to count these extra queries. The test initially failed because it detected six additional queries for three leads.

**Fix:** Replaced the per-lead queries with SQL `LEFT JOIN` operations on the `users` and `notes` tables. Used `COUNT(notes.id)` and `GROUP BY leads.id` to retrieve the owner name and notes count in a single database query.

**Verification:** The regression test now confirms that the endpoint returns the correct owner name and notes count without executing separate per-lead queries. All 9 tests pass with `npm test`.


## Incident 4: Sales managers can see Accounts team leads

**Problem:** Sales managers could view leads belonging to the Accounts team, even though managers should only access leads from their own team.

**Root Cause:** The `leadScope()` function in `server/lib/access.js` treated admins and managers identically. Both roles received the condition `1 = 1`, which always evaluates to true and allowed access to every lead.

**How it was found:** Inspected the access-control logic and added a regression test in `test/api.test.js`. The test created one Sales lead and one Accounts lead, then requested the leads list as a Sales manager. Before the fix, the API returned both leads instead of only the Sales lead.

**Fix:** Separated admin and manager role checks. Admins retain access to all leads, while managers are restricted using `leads.team = ?` with their own team as the parameter. Member-level restrictions remain unchanged.

**Verification:** The regression test now confirms that a Sales manager can see Sales leads but cannot see Accounts leads. All 10 tests pass with `npm test`.

## Incident 5: Existing notes appear empty after migration

**Problem:** Notes created before the latest database migration appeared empty in the application.

**Root Cause:** Migration `003_notes_content.sql` added a new `content` column but used the incorrect condition `WHERE content IS NOT NULL` when copying data from the existing `body` column. Since newly added columns contain NULL for existing rows, the old note content was never copied.

**How it was found:** Inspected the database migrations and notes API. The GET endpoint reads from `notes.content`, while older notes stored their text in `notes.body`. Added a regression test that reproduced the missing content.

**Fix:** Created a new migration, `004_backfill_notes_content.sql`, which copies existing note text using `UPDATE notes SET content = body WHERE content IS NULL`. Existing migrations were left unchanged.

**Verification:** The regression test executes the actual migration file and confirms that old notes are returned with their original text. All 11 tests pass with `npm test`.


## Incident 6: Duplicate lead submissions and thank-you emails

**Problem:** Some users received the thank-you email twice, and the same enquiry appeared multiple times in the leads list.

**Root cause:** The frontend sends a `submission_id` with each enquiry, but the database did not enforce its uniqueness. When users double-clicked the Send button or submitted the same request concurrently, multiple requests could create duplicate leads and emails. The backend sent the email before inserting the lead, making the race condition worse.

**Investigation:** Inspected `EnquiryForm.jsx`, the `/api/leads` endpoint, the email outbox implementation, and the database schema. Added a regression test that sends two simultaneous requests with the same `submission_id`. The test initially failed because two leads were created.

**Fix:**
- Added migration `005_unique_lead_submission_id.sql` with a partial unique index on `submission_id`.
- Changed the API to insert the lead before sending the thank-you email.
- Added duplicate-constraint handling to return the existing lead when the same submission ID is received again.
- Only the request that successfully inserts the lead sends the thank-you email.

**Verification:** The duplicate-submission regression test passes. It verifies that two simultaneous requests create exactly one lead and one outbox email. All 12 tests pass using `npm test`.
