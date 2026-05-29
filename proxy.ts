import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define all routes that require active session authentication.
const isProtectedRoute = createRouteMatcher([
  "/((?!sign-in|api/health).*)"
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for Clerk's auto-proxy path
    "/__clerk/(.*)",
    "/(api|trpc)(.*)",
  ],
};
