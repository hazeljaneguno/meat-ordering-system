# Email verification update
Copy the project files into your existing repository, preserving your own .env files and .git directory. No new npm packages or environment variables are needed. Existing RESEND_API_KEY, EMAIL_FROM and JWT_SECRET are required. The sending domain must be verified in Resend for arbitrary recipients.

New customers receive a code after registration when sending succeeds. Sign in to enter the code or request another one. Existing customers can verify from the banner after signing in. Verification is optional for shopping but required for order notification emails. Codes expire after ten minutes, have five attempts and a sixty-second resend cooldown. Codes are HMAC-protected and never logged. Google login and admin/rider login remain separate.

Late rider assignment is allowed once at Arrived; the rider can then accept and complete delivery. Delivered orders remain locked.

Run npm ci in server and client, npm run dev in server, npm run build and npm run dev in client. Test registration, wrong/expired codes, resend, existing users, Google login, rider assignment and proof of delivery. Backend syntax checked; live MongoDB/Resend and frontend build not verified.
