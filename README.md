# Habs Live Practice Exam

This is a deployable live multi-student practice exam with host and student views.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

For students on other devices on the same Wi-Fi, use the host computer's local network address, e.g. `http://192.168.x.x:3000`.

## Publish as a public website
1. Create a GitHub repository and upload the contents of this folder.
2. Create a free web service on Render and connect that repository.
3. Render detects `package.json`; use build command `npm install` and start command `npm start`.
4. After deployment, copy the public `https://...onrender.com` address and share it with students.
5. Open the public address, choose **Host a test**, create a room and share the six-digit code.

## Important
- This is an independent practice resource, not an official St Albans School examination.
- Room state is held in server memory. If the hosting service restarts, active rooms are lost.
- Use one host per room. Keep the host page open.
- The server enforces the 20-minute deadline from the host's Start command. Students who join after the start are not admitted.
- For a high-stakes or large-scale exam, add persistent storage, authentication and stronger anti-cheating controls before use.
