/**
 * Demo mode shows the app without a database: login comes from environment variables and all
 * records live in the visitor's browser. Never set this on the clinic installation.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_STAFF_ID = "00000000-0000-4000-8000-000000000001";
