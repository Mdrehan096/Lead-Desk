# AI Assistance Transcript

This file contains the AI conversations used during the investigation, debugging, testing, and fixing of the reported issues in the Lead Desk application.

The conversations are included without editing, as requested in the assignment.

## Bug 1: Late-night leads missing from daily digest

**AI Tool:** ChatGPT

**Conversation:**  
Why does this fix work?
Previously, JavaScript interpreted the start time using the server's local timezone.

Now, +05:30 explicitly tells JavaScript that the timestamp is in Indian Standard Time.

For 21 December 2026:
Boundary	UTC timestamp
Start	20 Dec, 18:30
End	21 Dec, 18:29:59.999
Our lead was created at 20 Dec, 19:00 UTC, so it falls inside this range.

**Work completed:**
- Investigated the digest timezone calculation.
- Created a regression test to reproduce the issue.
- Fixed the IST timezone handling.
- Verified the fix using automated tests.

## Bug 2: Today's leads counter drops to zero

**AI Tool:** ChatGPT

**Conversation:**  
Old approach
JavaScript variable → starts at 0 → different values across instances
New approach
Stats API → SQLite COUNT(*) → consistent database count

## Bug 3: Leads list is slow

**AI Tool:** ChatGPT

**Conversation:**  
You inserted 3 leads. The existing endpoint ran:
- 3 separate owner queries.
- 3 separate notes-count queries.
Total: 6 unnecessary per-lead queries.

This confirms the N+1 query problem. The test failed before the fix, which is exactly what we wanted.
Before changing the SQL, I want to make sure the optimization preserves your existing team-based access rules.

## Bug 4: Sales manager can see Accounts team's leads

**AI Tool:** ChatGPT

**Conversation:**  
Root cause
This condition currently treats admins and managers identically:
if (user.role === 'admin' || user.role === 'manager')
    return { where: '1 = 1', params: [] };

But the intended access rules are:
Role	Access
Admin	All leads from every team
Manager	All leads belonging to their own team
Member	Their team's leads that are assigned to them or unassigned

## Bug 5: Lead notes are empty after migration

**AI Tool:** ChatGPT

**Conversation:**  

AI conversation: Investigation of the notes migration issue, identification of the incorrect SQL condition in migration 003, creation of migration 004, and regression testing.
## Bug 6: Duplicate thank-you messages and duplicate leads

**AI Tool:** ChatGPT

**Conversation:**  
[Add conversation share link here]