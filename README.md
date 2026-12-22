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
