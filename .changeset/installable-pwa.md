---
"@kixvault/web": minor
---

Make the web app installable as a Progressive Web App. A service worker caches the app shell, and a toast asks the user to reload when a new version is deployed. nginx now sets cache headers, so a new deploy is seen at once.
