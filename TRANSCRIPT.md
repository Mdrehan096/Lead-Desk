# AI Assistance Documentation – Lead Desk Assignment

ChatGPT Conversation Link:
https://chatgpt.com/c/6b2a6570-3f08-83ee-b344-7d2adcf9f32e

## Introduction

ChatGPT was used as an AI assistance tool during the investigation, debugging, testing, and resolution of issues in the Lead Desk application.

The assistance focused on understanding the existing codebase, identifying root causes, developing fixes, writing regression tests, and verifying the application after each change.

The following sections document the AI assistance provided for each incident.

---

## Incident 1: Late-Night Leads Missing from Daily Summary

**AI assistance used for:**
- Understanding the daily digest date and time calculation.
- Investigating the difference between UTC and IST.
- Identifying the incorrect timezone handling in the digest window.
- Understanding why leads submitted during early IST hours were excluded.
- Developing a regression test for the timezone issue.
- Implementing the fix using an explicit IST timezone offset.

**Resolution:** Updated the digest start boundary to use the IST timezone explicitly and verified the fix with automated tests.

---

## Incident 2: Today's Leads Counter Resets to Zero

**AI assistance used for:**
- Investigating why the counter behaved differently on the local machine and production.
- Understanding the limitations of in-memory variables in AWS Lambda.
- Identifying why separate server instances could maintain different counter values.
- Replacing the in-memory counter response with a database-based count.
- Creating tests to verify the daily count using IST date boundaries.

**Resolution:** Updated the statistics endpoint to calculate today's leads directly from SQLite instead of relying on instance-local memory.

---

## Incident 3: Leads List Takes Several Seconds to Load

**AI assistance used for:**
- Reviewing the leads API endpoint and its database queries.
- Understanding the N+1 query problem.
- Identifying repeated database queries for lead owners and notes counts.
- Optimizing the endpoint using SQL JOINs and aggregation.
- Creating a regression test to verify the returned lead information and prevent repeated queries.

**Resolution:** Replaced repeated per-lead queries with a single optimized SQL query using LEFT JOIN and COUNT.

---

## Incident 4: Sales Manager Can Access Accounts Team Leads

**AI assistance used for:**
- Reviewing the lead access-control logic.
- Understanding the difference between admin, manager, and member permissions.
- Identifying why managers were receiving unrestricted access to leads.
- Updating the access-control logic to restrict managers to their own team.
- Creating a regression test covering Sales and Accounts team leads.

**Resolution:** Updated the lead scope logic so administrators can access all leads, managers can access their own team's leads, and members retain their existing restrictions.

---

## Incident 5: Existing Notes Appear Empty After Migration

**AI assistance used for:**
- Reviewing the existing database migrations.
- Understanding the purpose of the old `body` column and new `content` column.
- Identifying the incorrect condition in migration `003_notes_content.sql`.
- Understanding why existing notes were not copied into the new column.
- Creating a new migration without modifying previously applied migrations.
- Writing a regression test for existing notes with NULL content.

**Resolution:** Added migration `004_backfill_notes_content.sql` to copy existing note data from `body` into `content` wherever the new column is NULL.

---

## Incident 6: Duplicate Lead Submissions and Thank-You Emails

**AI assistance used for:**
- Reviewing the enquiry form and its submission ID generation.
- Investigating how simultaneous requests could create duplicate leads.
- Understanding the role of database unique constraints in preventing duplicate submissions.
- Identifying the importance of inserting the lead before sending the thank-you email.
- Adding a unique partial index through a new database migration.
- Implementing duplicate submission handling in the API.
- Creating a regression test using simultaneous requests with the same submission ID.

**Resolution:** Added migration `005_unique_lead_submission_id.sql`, handled duplicate submissions by returning the existing lead, and ensured only the successful initial submission creates a thank-you email.

---

## Testing and Verification

After implementing the fixes, the automated test suite was executed using:

`npm test`

The final test run completed successfully with **12 tests passed and 0 failures**.

## Conclusion

ChatGPT was used as a development assistant to help understand the codebase, investigate reported incidents, reason about root causes, and develop testable solutions.

All final code changes and test results were reviewed and verified in the local development environment.