SETUP.md — Install & Run Guide (Windows host PC)
ENT Clinic Silchar — Patient Management System (on-premise)
This is the step-by-step runbook to install everything on the doctor's PC (the "host"/server) and let the other clinic computers use it over the local network.

For	The person setting it up (you / the developer) — not the doctor
Result	A secure, auto-starting system at https://clinic.local on the clinic LAN
Time	~1–2 hours
Architecture	See ARCHITECTURE.md · Requirements: see PREREQUISITES.md
Before you start, you need: Windows 10/11 (64-bit) with administrator rights, an SSD + 8 GB RAM, a backup drive, router admin access, and the ENT Clinic project code (from your developer/repo). Internet is needed only to download the installers below.

Throughout, replace placeholders like YOUR_DB_PASSWORD with your own values, and adjust the PostgreSQL version number (16) to whatever you installed.

Phase 0 — Plan your drives & names (2 min)
Decide these once and keep them consistent everywhere:

Thing	Example	Notes
App folder	C:\ent-clinic	The project code lives here
Files folder	D:\ENTClinicFiles	Patient files — ideally a second/external drive
Backup folder	E:\ENTBackups	A different drive from the files
Hostname	clinic.local	The address staff type. If it won't resolve on some PCs, use clinic.lan — just keep it identical in the hosts file, Caddyfile, and AUTH_URL.
DB name / user	entclinic / entapp	A dedicated, non-superuser DB account
Phase 1 — Install Node.js (5 min)
Download Node.js LTS from https://nodejs.org → run the .msi → accept defaults.
Open PowerShell and check:
node -v
npm -v
✅ Check: both print a version number.

Phase 2 — Install PostgreSQL & create the database (15 min)
Download the PostgreSQL installer from https://www.postgresql.org/download/windows/ → run it.
During setup:
Set and save a password for the postgres superuser.
Keep the default port 5432.
Install includes pgAdmin and SQL Shell (psql).
Open SQL Shell (psql) (Start menu) → press Enter for defaults → enter the postgres password.
Create the database and a dedicated app user:
CREATE DATABASE entclinic;
CREATE USER entapp WITH PASSWORD 'YOUR_DB_PASSWORD';
GRANT ALL PRIVILEGES ON DATABASE entclinic TO entapp;
✅ Check: \l lists entclinic.

Phase 3 — Load the database schema (10 min)
Put the SQL files somewhere, e.g. C:\ent-clinic\db\01_schema.sql and 02_functions.sql.
In PowerShell, add psql to your path for this session and run the files as the postgres superuser (needed to create extensions):
$env:Path += ";C:\Program Files\PostgreSQL\16\bin"
psql -U postgres -d entclinic -f C:\ent-clinic\db\01_schema.sql
psql -U postgres -d entclinic -f C:\ent-clinic\db\02_functions.sql
Grant the app user access to the new tables (run in SQL Shell, connected to entclinic):
\c entclinic
GRANT ALL ON ALL TABLES IN SCHEMA public TO entapp;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO entapp;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO entapp;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO entapp;
✅ Check: \dt lists patients, visits, staff, etc.

Phase 4 — Get the app & install dependencies (10 min)
Copy the project into C:\ent-clinic (or git clone it there).
Create the patient files folder:
New-Item -ItemType Directory -Force -Path "D:\ENTClinicFiles"
Install dependencies:
cd C:\ent-clinic
npm install
✅ Check: a node_modules folder appears with no fatal errors.

Phase 5 — Configure environment variables (5 min)
Generate a strong session secret:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
Copy the long string it prints.

Create C:\ent-clinic\.env.local with this content (use forward slashes in the path to avoid escaping issues):
AUTH_SECRET=paste-the-long-random-string-here
AUTH_URL=https://clinic.local
DATABASE_URL=postgresql://entapp:YOUR_DB_PASSWORD@localhost:5432/entclinic
FILE_STORAGE_DIR=D:/ENTClinicFiles
⚠️ Never share or commit this file — it holds your DB password and session secret.

✅ Check: the file exists and values are correct.

Phase 6 — Create the first admin (5 min)
Run the bundled admin-creation script (it hashes the password with argon2id and inserts an admin row):

cd C:\ent-clinic
npm run create-admin
Enter the owner's name, email, and a password when prompted.

✅ Check: the script reports the admin was created. (This is the only account that exists at first; all others are added in-app later.)

Phase 7 — Build & test-run the app (10 min)
Build the production version (this is what makes it fast — never run dev mode in the clinic):
npm run build
Start it:
npm run start
On the host PC, open a browser to http://localhost:3000, sign in with the admin email/password, and register a test patient.
✅ Check: you can log in and register/search a patient. Then press Ctrl+C in PowerShell to stop it — we'll make it run automatically next.

Phase 8 — Give the PC a fixed address on the network (10 min)
The address must never change, or the bookmarks break.

Find the PC's current IP and physical (MAC) address:
ipconfig /all
Note the IPv4 Address (e.g. 192.168.1.50) and Physical Address.

Recommended: log into your router and add a DHCP reservation that always gives this PC the same IP (by its MAC address). (Alternatively, set a Static IP in Windows → Network adapter → IPv4 properties.)
✅ Check: after a reboot, ipconfig still shows the same IPv4 address.

Phase 9 — Point the name "clinic.local" at the PC (10 min)
Do this on the host and every clinic PC that will use the system.

Open Notepad as Administrator.
Open the file: C:\Windows\System32\drivers\etc\hosts
Add this line at the bottom (use your reserved IP):
192.168.1.50    clinic.local
Save.
✅ Check: on that PC, ping clinic.local replies from 192.168.1.50.

Tip: if your router supports Local DNS, you can add the clinic.local → 192.168.1.50 mapping there once instead of editing every PC.

Phase 10 — Set up HTTPS with Caddy (15 min)
HTTPS protects passwords as they travel across the network.

Download Caddy for Windows from https://caddyserver.com/download (a single caddy.exe). Put it in C:\ent-clinic\caddy\caddy.exe.
Create C:\ent-clinic\caddy\Caddyfile with:
clinic.local {
    reverse_proxy localhost:3000
    tls internal
}
Make Windows trust Caddy's local certificate (run PowerShell as admin from the caddy folder):
cd C:\ent-clinic\caddy
.\caddy.exe trust
On each other clinic PC, trust the certificate too: copy Caddy's root cert
C:\Windows\System32\config\systemprofile\AppData\Roaming\Caddy\pki\authorities\local\root.crt
to that PC, double-click it → Install Certificate → Local Machine → Place in "Trusted Root Certification Authorities."
✅ Check: later (after Phase 11), https://clinic.local loads with a padlock and no warning.

Phase 11 — Run the app & Caddy automatically as services (15 min)
So everything starts on its own when the PC powers on — nobody runs commands daily.

Download NSSM from https://nssm.cc/download → put nssm.exe in C:\ent-clinic\nssm\.
Install the app as a service (PowerShell as admin):
cd C:\ent-clinic\nssm
.\nssm.exe install ENTClinicApp "C:\Program Files\nodejs\node.exe" "node_modules\next\dist\bin\next start -p 3000"
.\nssm.exe set ENTClinicApp AppDirectory "C:\ent-clinic"
.\nssm.exe set ENTClinicApp Start SERVICE_AUTO_START
.\nssm.exe start ENTClinicApp
Install Caddy as a service:
.\nssm.exe install ENTClinicCaddy "C:\ent-clinic\caddy\caddy.exe" "run --config C:\ent-clinic\caddy\Caddyfile"
.\nssm.exe set ENTClinicCaddy Start SERVICE_AUTO_START
.\nssm.exe start ENTClinicCaddy
✅ Check: open Services (services.msc) — both ENTClinicApp and ENTClinicCaddy are Running and set to Automatic.

Phase 12 — Open the firewall for the LAN (5 min)
Allow HTTPS in, but only on the private (clinic) network:

New-NetFirewallRule -DisplayName "ENT Clinic HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -Profile Private
The app port 3000 stays localhost-only (not exposed) — staff reach it through Caddy on 443. Do not port-forward anything to the internet.

✅ Check: from a reception PC, open https://clinic.local — the login screen appears.

Phase 13 — Put a shortcut on every PC (5 min)
On each clinic computer: right-click Desktop → New → Shortcut → location https://clinic.local → name it "ENT Clinic." (Optional: set a clinic icon.)

✅ Check: double-clicking the icon opens the login screen.

Phase 14 — Set up automatic nightly backups (15 min)
This is not optional — one drive failure could wipe every record.

Create the backup folder on a different drive from the files:
New-Item -ItemType Directory -Force -Path "E:\ENTBackups\files"
> [!CAUTION]
> **Security Warning: Plaintext Password Exposure**
> Storing the database password in plaintext inside `backup.ps1` is a security risk. To secure this backup script, apply the following mitigations:
> 1. **Use a `.pgpass` file (Recommended)**: Create a PostgreSQL connection configuration file at `%APPDATA%\postgresql\pgpass.conf` (for Windows) containing:
>    `localhost:5432:entclinic:entapp:YOUR_DB_PASSWORD`
>    Set permissions so only the owner can read/write it. Once configured, you can delete the `$env:PGPASSWORD` line entirely from the script.
> 2. **Restrict File Permissions**: Apply NTFS Access Control Lists (ACLs) to `backup.ps1` to ensure only the local `Administrator` and `SYSTEM` accounts have read access.
> 3. **Full Disk Encryption**: Ensure BitLocker volume encryption is enabled on the drives storing the script and backups (see Phase 15).

Create `C:\ent-clinic\backup.ps1`:
```powershell
$stamp  = Get-Date -Format 'yyyy-MM-dd_HHmm'
$backup = 'E:\ENTBackups'
# Set password for pg_dump connection (delete this line if using pgpass.conf file)
$env:PGPASSWORD = 'YOUR_DB_PASSWORD'

# 1) Database dump
& 'C:\Program Files\PostgreSQL\16\bin\pg_dump.exe' -U entapp -d entclinic -F c -f "$backup\db-$stamp.dump"

# 2) Mirror the patient files
robocopy 'D:\ENTClinicFiles' "$backup\files" /MIR /R:1 /W:1

# 3) Keep only the last 30 daily database dumps
Get-ChildItem "$backup\db-*.dump" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
  Remove-Item -Force
```

Schedule it nightly at 10 PM (run as admin):
```cmd
schtasks /Create /TN "ENT Clinic Backup" /TR "powershell -ExecutionPolicy Bypass -File C:\ent-clinic\backup.ps1" /SC DAILY /ST 22:00 /RL HIGHEST /RU SYSTEM
```
Run it once now to confirm it works:
```cmd
powershell -ExecutionPolicy Bypass -File C:\ent-clinic\backup.ps1
```
✅ Check: `E:\ENTBackups` contains a `db-*.dump` and a `files` copy.

Best practice: keep a second external drive and swap it weekly to store off-site (e.g. at home). Secure the backup credentials and restrict folder view permissions.

Phase 15 — Turn on disk encryption (10 min)
Encrypt the host and the backup drive so a lost/stolen disk isn't a data breach.

Settings → Privacy & security → Device encryption / BitLocker → turn on for the system drive and D:/E:.
Save the recovery key somewhere safe and off the machine.
✅ Check: BitLocker shows the drives as encrypted.

Phase 16 — Add the rest of the staff (5 min)
Sign in at https://clinic.local as the admin.
Go to Admin → Staff → Add staff: enter name, email, role (doctor / receptionist), and a temporary password.
Each new staff member signs in and is prompted to set their own password.
✅ Check: a doctor account can see clinical notes; a receptionist account cannot.

✅ Final smoke test (do this end-to-end)
From a reception PC:

Open the ENT Clinic shortcut → padlock shows, login appears.
Sign in as receptionist → register a test patient → confirm a reg no like ENT-2026-0001.
Search the patient by name and phone.
Sign in as a doctor (another PC/browser) → open the patient → add a visit + prescription → upload a test report.
Re-open the patient → the timeline shows the visit, prescription, and file.
Confirm the receptionist cannot open clinical notes.
Reboot the host PC → wait a minute → confirm the site is reachable again without anyone starting anything.
If all 7 pass, you're live. 🎉

Everyday operations
Task	How
Start/stop the system	It auto-starts on boot. To control manually: services.msc → ENTClinicApp / ENTClinicCaddy.
Where patient data lives	DB in PostgreSQL; files in D:\ENTClinicFiles.
Add/disable staff, reset passwords	Admin → Staff in the app.
Update the app to a new version	Stop ENTClinicApp → replace code / git pull → npm install → npm run build → start the service.
Check backups ran	Look in E:\ENTBackups for last night's db-*.dump.
Troubleshooting
Problem	Likely fix
Reception PC can't open the site	Host PC on? Same network? ping clinic.local works? Firewall rule (Phase 12) added?
Certificate / "not secure" warning	That PC hasn't trusted Caddy's root cert (Phase 10, step 4).
"clinic.local" doesn't resolve	hosts-file line correct (Phase 9)? Try clinic.lan instead, kept consistent in hosts file + Caddyfile + AUTH_URL.
Login fails for everyone	PostgreSQL service running? DATABASE_URL correct in .env.local?
Forgot the admin password	Re-run npm run create-admin (or have an admin reset it in-app).
Feels slow	Confirm it's the production service (next start), not dev; confirm the PC uses an SSD.
After Windows update it's unreachable	Open services.msc → ensure both services are Running (they're set to Automatic).
Companion docs: PRD.md (what & why), ARCHITECTURE.md (how it's built), PREREQUISITES.md (what to buy/ask).