VELTHORA TIME MANAGER — SETUP

WHAT IT DOES
- Shared 2-hour countdown.
- Public activity history.
- Opens FreeGameHost for manual Add Time.
- User confirms only after manually completing Add Time.
- Admin PIN can reset the timer.
- Does NOT automate FreeGameHost, bypass Cloudflare, or verify that FreeGameHost actually granted time.

IMPORTANT STORAGE
For a real Render deployment, configure Supabase so the shared timer survives restarts and is shared across visitors.
Without Supabase, the app uses data.json locally. Render free web services have ephemeral storage, so this is DEMO ONLY and data may reset after redeploy/restart.

SUPABASE SETUP
1. Create a Supabase project.
2. Open SQL Editor and run the contents of supabase-setup.sql.
3. In Supabase Project Settings -> API, copy Project URL and service_role key.
4. In Render Environment add:
   SUPABASE_URL = your project URL
   SUPABASE_SERVICE_ROLE_KEY = your service_role key
   ADMIN_PIN = choose a private admin PIN
5. NEVER put the service_role key in public HTML, Discord, or screenshots.

RENDER
1. Upload this folder to a GitHub repository.
2. In Render choose New -> Web Service and connect the repository.
3. Build Command: npm install
4. Start Command: npm start
5. Add the three environment variables above.
6. Deploy. Open the generated .onrender.com URL.

HOW TO USE
1. Enter your Minecraft username.
2. Click OPEN FREEGAMEHOST and manually complete Add Time there.
3. Return to this page and click I ADDED THE TIME.
4. The shared 2-hour countdown begins.
The button is a community confirmation, not proof of a successful hosting action.

ADMIN
Open Admin controls, enter ADMIN_PIN, then Reset shared timer.
Do not share the PIN.

LIMITATIONS
- No anti-abuse/login system in this starter build. Anyone can enter a username, so use it as a community tracker, not a verified audit log.
- Only one shared timer for this deployment.
