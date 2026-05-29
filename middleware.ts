import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define all routes that require active session authentication.
// We protect everything except Clerk sign-in page and public health checks.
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
    // Skip Next.js internals and all static assets, unless found in search params
    "/((?!_next|[^?]*\\.(?:html|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest))).*",
    // Always run for API and TRPC routes
    "/(api|trpc)(.*)",
  ],
};
