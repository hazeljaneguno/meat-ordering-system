# Fresh Meat Shop
React + Express + MongoDB Atlas. Sunday deliveries. Start with an empty product catalog and add actual stock as admin.

## Local setup (Windows PowerShell)
Create an Atlas cluster, database user and network access rule for your IP. Atlas replica set is required for stock transactions.
In server: `npm install`, `Copy-Item .env.example .env`, edit .env with actual Atlas URI, unique JWT secret and admin credentials, then `npm start`.
In another terminal, client: `npm install`, `Copy-Item .env.example .env`, `npm run dev`. Open http://localhost:5173.
Admin account is created on first server startup. Register customer accounts in the website. Do not register the admin email as a customer. Change the initial admin password directly through a controlled database maintenance process if necessary.

## Push
In server run `npx web-push generate-vapid-keys`, put both keys and a real contact mailto in server .env. Keep private key secret. Restart. Customer signs in and clicks Enable phone notifications. HTTPS required except localhost. iOS requires Home Screen installation and supported OS. Browser/device support varies. In-app updates poll every 10 seconds. Sign out unregisters the browser subscription.

## Render
Push repository to GitHub without .env. Create Node Web Service with root server, build npm install, start npm start. Set variables from server/.env.example in Render dashboard (PORT is provided by Render). Create Static Site with root client, build npm install && npm run build, publish dist. Set VITE_API_URL to backend HTTPS URL. Set backend CLIENT_URL to exact frontend origin and redeploy. Allow Render outbound IPs in Atlas network access. Blueprint render.yaml is also provided; review plans and URLs before deploying.

## Defaults and limitations
Cash on delivery only; no delivery fee. Sunday orders go to the following Sunday, other days to the next Sunday, Manila time. Stock reserved immediately at checkout. No cancellation/restock workflow yet. No GPS, payment gateway, image upload, password reset, or dedicated sales reports. Delivery statuses advance sequentially. Push is best effort; notification persistence and status update are not transactional together. No offline ordering. Browser session stored locally; use trusted devices. Product and schedule changes are persisted in MongoDB. Test with your own Atlas and push credentials before production. No live deployment or end-to-end testing performed here.

## Modular layout
Frontend pages are in src/admin, src/customer and src/auth; shared order display and navigation in components; API and push in services; CSS in styles. Backend models, route modules (including handlers), middleware, services and database initialization are separate. App.jsx owns shared state; main.jsx only mounts React.

## Delivery tracking
- Checkout: edit saved delivery address, tap the map or use GPS, then save. Existing orders without pins remain valid.
- Admin: advance to Out for delivery and enter estimated minutes. Open Delivery map / GPS, start sharing on the delivery phone, and keep the page open. Stop sharing before leaving. Customers open Track delivery; updates poll every five seconds. GPS older than 30 seconds is hidden. Arrived/Delivered stops tracking on the server.
- ETA countdown is based on the admin estimate. Optional road route and route estimate: set `VITE_ROUTING_URL` to an HTTPS OSRM-compatible service you control or are authorized to use. Without it, distance is straight-line and no road route is drawn. Map tiles use OpenStreetMap with attribution; use an appropriate tile provider for production traffic. Routing sends coordinates to the configured provider; disclose this to customers. HTTPS and GPS permission are required.
- Deploy backend before frontend. Keep existing environment variables. No new npm dependencies. Browser GPS does not reliably run in background. Admin accounts can share location; no separate rider role is added.

## Delivery rider accounts
Admin > Riders creates a separate email/password account (minimum 12 characters). Admin > Orders > Assign delivery rider assigns an eligible order. Rider signs in using the same login page, accepts the assignment, and can advance delivery stages from Preparing onward, set ETA, open GPS sharing, navigate to a saved pin, call the customer, and confirm payment on delivery. Admin retains credit approval. Reassignment clears acceptance and tracking. Disable a rider to reject subsequent authenticated requests. Map tab selects one assigned destination at a time; no route optimization. Existing orders remain unassigned until assigned by admin. Keep GPS page open. Deploy backend before frontend. Keep existing private environment files; none are included. Test role isolation, payment and GPS on staging before production.
