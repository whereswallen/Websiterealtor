import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// Routes that don't require authentication
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/domains-for-sale", // public marketplace browse
  "/for-sale",         // domain parking/for-sale pages
];

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const path = req.nextUrl.pathname;

  // Always allow API auth routes
  if (path.startsWith("/api/auth")) return NextResponse.next();

  // Allow public marketplace API (GET only)
  if (path.startsWith("/api/marketplace/listings") && req.method === "GET") {
    return NextResponse.next();
  }

  // Check if path is public
  const isPublicPath = PUBLIC_PATHS.some((p) =>
    path === p || path.startsWith(p + "/")
  );

  // Auth pages redirect to dashboard if logged in
  if (path.startsWith("/login") || path.startsWith("/register")) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  // Public pages are always accessible
  if (isPublicPath) return NextResponse.next();

  // Everything else requires auth
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", path);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public).*)"],
};
