# Outreach between companies (migration 086)

1. **Reach out** — on an opportunity, an employee opens *Reach out*. The
   message starts as a plain draft; *Write with AI* replaces it with a
   tailored one (OpenAI, at most 20 drafts per company per day, logged in
   `interest_ai_requests` as `outreach_ai`; without a key the plain draft
   stays). The employee edits and sends. The opportunity moves to
   **Contacted**.
2. **Request** — the matched company's owner and admins get a notification
   and see it under *Messages → Requests to answer*. They see the sender's
   company and message only — never the interest, its score or why it
   matched.
3. **Accept / Decline** — accepting opens the conversation and moves the
   sender's opportunity to **Interested**. Declining closes it; the same
   company can't send another request for 30 days.
4. **Conversation** — both sides write messages, can **share their own
   contact details** (name, confirmed email and phone) and **propose a
   meeting** (date, time in Addis, place). A meeting moves the opportunity to
   **Meeting**. Statuses only move forward automatically; people can still
   set any status by hand.
5. **Safety** — 10 new conversations per company per day; one open
   conversation per pair of companies; the receiver can **block** the sender;
   either side can **report** (Pivotroom admins are notified).

Who can see a conversation: on the sending side the person who sent it,
the company's owner/admins, and colleagues who can see the interest; on the
receiving side the owner and admins. All reads go through database
functions (`my_outreach_threads`, `outreach_thread`,
`outreach_thread_messages`); the tables themselves aren't readable.

Notifications: new request, accepted/declined, and new messages (at most one
per person per conversation every 30 minutes).
