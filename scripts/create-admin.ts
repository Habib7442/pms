import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Client } from "pg";
import { hashPassword } from "../lib/password";

// 1. Manually parse .env.local to load environment variables
const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  const envContent = fs.readFileSync(envLocalPath, "utf-8");
  for (const line of envContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const idx = trimmed.indexOf("=");
      const key = trimmed.substring(0, idx).trim();
      const val = trimmed.substring(idx + 1).trim().replace(/^['"]|['"]$/g, "");
      process.env[key] = val;
    }
  }
}

const dbUrl = process.env.DATABASE_URL!;
if (!dbUrl) {
  console.error("Error: DATABASE_URL is not defined in .env.local");
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  let email = "";
  let fullName = "";
  let password = "";

  if (args.length >= 3) {
    email = args[0];
    fullName = args[1];
    password = args[2];
  } else {
    console.log("Usage: npx tsx scripts/create-admin.ts <email> <fullName> <password>");
    console.log("Example: npx tsx scripts/create-admin.ts admin@clinic.local 'System Administrator' 'AdminSecurePass123'");
    process.exit(1);
  }

  email = email.toLowerCase().trim();
  fullName = fullName.trim();
  password = password.trim();

  if (!email || !fullName || password.length < 8) {
    console.error("Error: Invalid inputs. Email and name are required, password must be at least 8 characters.");
    process.exit(1);
  }

  console.log(`Connecting to database at: ${dbUrl.replace(/:([^:@]+)@/, ":******@")}`);
  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();
    console.log("Database connection successful.");

    // 2. Automatically Initialize Database Schema from schema.sql
    console.log("Reading schema from db/schema.sql...");
    const schemaPath = path.resolve(process.cwd(), "db", "schema.sql");
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, "utf-8");
      console.log("Applying database schema...");
      await client.query(schemaSql);
      console.log("Core tables and indexes verified/applied.");
    } else {
      console.warn("Warning: db/schema.sql not found. Skipping auto-table creation.");
    }

    // 3. Apply Local Functions and Triggers (ignoring Supabase Clerk Auth JWT dependencies)
    console.log("Applying local trigger functions and registration helper...");
    const functionSql = `
      -- Helper trigger function to keep updated_at columns synced
      CREATE OR REPLACE FUNCTION public.update_updated_at_column()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        new.updated_at = now();
        return new;
      END; $$;

      -- Triggers for tables requiring updated_at updates
      DROP TRIGGER IF EXISTS trigger_staff_updated_at ON public.staff;
      CREATE TRIGGER trigger_staff_updated_at
        BEFORE UPDATE ON public.staff
        FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

      DROP TRIGGER IF EXISTS trigger_patients_updated_at ON public.patients;
      CREATE TRIGGER trigger_patients_updated_at
        BEFORE UPDATE ON public.patients
        FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

      DROP TRIGGER IF EXISTS trigger_visits_updated_at ON public.visits;
      CREATE TRIGGER trigger_visits_updated_at
        BEFORE UPDATE ON public.visits
        FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

      -- Safe sequential clinic patient registration number generator
      CREATE OR REPLACE FUNCTION public.next_registration_no()
      RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
      DECLARE
        yr int := extract(year from now())::int;
        n int;
      BEGIN
        -- Upsert year row and safely increment sequential counter under lock
        INSERT INTO public.reg_counters (year, last) VALUES (yr, 1)
        ON CONFLICT (year) DO UPDATE SET last = public.reg_counters.last + 1
        RETURNING last INTO n;
        
        -- Return formatted sequential string ENT-YYYY-NNNN
        RETURN 'ENT-' || yr || '-' || lpad(n::text, 4, '0');
      END; $$;
    `;
    await client.query(functionSql);
    console.log("Local functions and triggers applied successfully.");

    // 4. Seed Current Year Registration Counter from 05_seed.sql
    console.log("Seeding registration counter...");
    await client.query(`
      INSERT INTO public.reg_counters (year, last)
      VALUES (extract(year from now())::int, 0)
      ON CONFLICT (year) DO NOTHING;
    `);
    console.log("Counter seeded.");

    // 5. Apply Schema Patch (making clerk_user_id nullable + adding password columns)
    console.log("Applying schema compatibility patches for on-premise credentials...");
    const clerkNullabilityRes = await client.query(`
      SELECT is_nullable 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'staff' AND column_name = 'clerk_user_id';
    `);

    if (clerkNullabilityRes.rows.length > 0 && clerkNullabilityRes.rows[0].is_nullable === "NO") {
      console.log("Altering public.staff to make clerk_user_id nullable...");
      await client.query("ALTER TABLE public.staff ALTER COLUMN clerk_user_id DROP NOT NULL;");
    }

    await client.query(`
      ALTER TABLE public.staff 
      ADD COLUMN IF NOT EXISTS password_hash text,
      ADD COLUMN IF NOT EXISTS must_change_password boolean not null default false,
      ADD COLUMN IF NOT EXISTS failed_login_attempts integer not null default 0,
      ADD COLUMN IF NOT EXISTS locked_until timestamptz,
      ADD COLUMN IF NOT EXISTS last_login_at timestamptz;
    `);
    console.log("Schema patch complete.");

    // 6. Hash password and seed first admin account
    console.log("Hashing password...");
    const hashedPassword = await hashPassword(password);

    const userCheck = await client.query("SELECT id FROM public.staff WHERE email = $1", [email]);

    let staffId = "";
    if (userCheck.rows.length > 0) {
      staffId = userCheck.rows[0].id;
      console.log(`User ${email} already exists. Updating credentials and setting role to admin...`);
      await client.query(
        `UPDATE public.staff 
         SET full_name = $1, password_hash = $2, role = 'admin', is_active = true, must_change_password = false, failed_login_attempts = 0, locked_until = NULL, updated_at = NOW() 
         WHERE id = $3`,
        [fullName, hashedPassword, staffId]
      );
      console.log("User updated successfully.");
    } else {
      console.log(`Creating new Admin user: ${email}...`);
      const clerkUserId = `local-${crypto.randomUUID()}`;
      const insertRes = await client.query(
        `INSERT INTO public.staff (clerk_user_id, full_name, email, role, is_active, password_hash, must_change_password)
         VALUES ($1, $2, $3, 'admin', true, $4, false)
         RETURNING id`,
        [clerkUserId, fullName, email, hashedPassword]
      );
      staffId = insertRes.rows[0].id;
      console.log("User created successfully.");
    }

    // 7. Log to audit log
    await client.query(
      `INSERT INTO public.audit_log (actor_staff_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'staff.create_admin_script', 'staff', $1, $2)`,
      [staffId, JSON.stringify({ email, full_name: fullName, ip: "localhost" })]
    );
    console.log("Audit log entry created.");

    console.log("\n==========================================");
    console.log("ADMIN ACCOUNT BOOTSTRAP COMPLETE");
    console.log(`Email:    ${email}`);
    console.log(`Role:     admin`);
    console.log(`Status:   active`);
    console.log("==========================================\n");

  } catch (err) {
    console.error("Migration/Bootstrap error:", err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
