import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { query } from "./lib/db";
import { verifyPassword } from "./lib/password";
import { DEMO_MODE, DEMO_STAFF_ID } from "./lib/demo/config";

class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}

class AccountDeactivatedError extends CredentialsSignin {
  code = "account_deactivated";
}

class AccountLockedError extends CredentialsSignin {
  code = "account_locked";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  useSecureCookies: process.env.AUTH_URL?.startsWith("https://") ?? false,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log("Auth authorize called for email:", credentials?.email);
        if (!credentials?.email || !credentials?.password) {
          console.log("Authorize failed: email or password missing");
          return null;
        }

        const email = String(credentials.email).toLowerCase().trim();
        const password = String(credentials.password);

        if (DEMO_MODE) {
          const demoEmail = process.env.DEMO_EMAIL?.toLowerCase().trim();
          const demoPassword = process.env.DEMO_PASSWORD;
          if (!demoEmail || !demoPassword || email !== demoEmail || password !== demoPassword) {
            throw new InvalidCredentialsError();
          }
          return { id: DEMO_STAFF_ID, name: "Demo Doctor", email, role: "admin" as const, mustChangePassword: false };
        }

        try {
          // Fetch staff member from local PostgreSQL
          const res = await query(
            "SELECT id, email, password_hash, full_name, role, is_active, must_change_password, failed_login_attempts, locked_until FROM public.staff WHERE email = $1",
            [email]
          );

          if (res.rows.length === 0) {
            console.log("Authorize failed: Email not found in staff table:", email);
            // Perform dummy verification to normalize timing and mitigate user enumeration
            const DUMMY_HASH = "$argon2id$v=19$m=4096,t=3,p=1$6DjdqLGv4iJfyvTOJlK5GQ$BHzh0jrdmcw+Ua5zjV0VNcoN9f21liVPxy2RD91umkk";
            await verifyPassword(password, DUMMY_HASH);
            throw new InvalidCredentialsError();
          }

          const user = res.rows[0];

          // Check active state
          if (!user.is_active) {
            console.log("Authorize failed: Staff account deactivated:", email);
            throw new AccountDeactivatedError();
          }

          // Check lockout state
          if (user.locked_until && new Date(user.locked_until) > new Date()) {
            console.log("Authorize failed: Account locked until", user.locked_until);
            throw new AccountLockedError();
          }

          // Verify hashed password
          const isValid = await verifyPassword(password, user.password_hash);
          if (!isValid) {
            const attempts = user.failed_login_attempts + 1;
            console.log(`Authorize failed: Invalid password. Attempts: ${attempts}`);
            if (attempts >= 5) {
              const lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minute lockout
              await query(
                "UPDATE public.staff SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3",
                [attempts, lockedUntil, user.id]
              );
              throw new AccountLockedError();
            } else {
              await query(
                "UPDATE public.staff SET failed_login_attempts = $1 WHERE id = $2",
                [attempts, user.id]
              );
              throw new InvalidCredentialsError();
            }
          }

          // Reset failed login tracking and log successful login
          await query(
            "UPDATE public.staff SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = $1",
            [user.id]
          );

          console.log("Authorize success for email:", email, "Role:", user.role);

          return {
            id: user.id,
            name: user.full_name,
            email: user.email,
            role: user.role as "admin" | "doctor" | "receptionist",
            mustChangePassword: user.must_change_password,
          };
        } catch (error: any) {
          console.error("Error in authorize function:", error);
          throw error;
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days session persistence
    updateAge: 24 * 60 * 60,   // Update session cookie lifespan every 24 hours
  },
});
