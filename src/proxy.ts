import { type NextRequest, NextResponse } from "next/server";

const AUTH_COOKIE_NAME = "pr3ssctrl_token";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Guard admin pages & admin APIs at the edge when no auth cookie is present
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin")
  ) {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      if (pathname.startsWith("/api/admin")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|img/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ttf|woff2?)$).*)",
  ],
};
