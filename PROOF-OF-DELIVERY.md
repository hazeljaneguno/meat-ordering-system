# Proof of delivery

Replace the changed source files in your existing Git checkout (keep your .git and .env files). Deploy backend and frontend together. No new dependencies or environment variables are required.

At Arrived, select payment, take or choose a photo, enter receiver name and optionally a note, then complete delivery. The server requires proof for new completions by admin or rider. Older delivered orders remain unchanged. Customers, admins and assigned riders can request the proof through the authenticated order endpoint. Photos are compressed JPEGs stored in MongoDB, not Render disk. The image is excluded from ordinary order queries. The server checks size and JPEG markers, not photographic authenticity. Storage usage grows with deliveries; consider private object storage for larger volume.

Test with a rider, customer and admin, including wrong-account access, old orders, payment options and phone camera. Backend syntax checked; frontend build unavailable because dependencies were not cached.
