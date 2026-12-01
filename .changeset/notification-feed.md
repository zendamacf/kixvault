---
"@kixvault/web": minor
"@kixvault/api": minor
"@kixvault/db": minor
"@kixvault/shared": minor
---

Add an in-app notification feed. A bell in the header shows the unread count and opens a list of notifications. Background jobs create notifications with `createNotification`. New users get a welcome notification. A daily job deletes notifications older than 3 months.
