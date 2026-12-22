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