# Meat shop backend
Render Web Service: root server, build npm ci, start npm start. Node 24 recommended.
Set MONGODB_URI (Atlas replica set required for transactions), JWT_SECRET (32+ characters), CLIENT_URL (Vercel origin), ADMIN_EMAIL and ADMIN_PASSWORD (12-72 bytes). Optional VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
Admin is created once in MongoDB users; existing admin passwords are not reset on startup. An existing customer email is rejected, not promoted. For password changes use a separate secure administrative process.
Default delivery schedules are seeded only when the collection is empty. Existing orders retain schedule snapshots. Sunday orders are scheduled for the following Sunday.
GET /health checks HTTP service availability. Existing frontend routes are unchanged. Push delivery is best effort; notifications are stored in MongoDB.
Do not commit .env or node_modules. Existing duplicate schedule names must be resolved before the unique index can be created.
