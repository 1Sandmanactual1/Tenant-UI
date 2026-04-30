import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

const publicPrefixes = ["/login", "/maintenance-request", "/renew-lease", "/pay", "/api/auth", "/apply", "/tenant/setup"];
const tenantPrefixes = ["/tenant/dashboard"];

function isPublicPath(pathname: string) {
  return publicPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET
  });

  if (isPublicPath(pathname)) {
    const accountType = token?.accountType ?? (token?.role === "owner" || token?.role === "admin" ? "admin" : token?.role === "tenant" ? "tenant" : undefined);

    if (pathname === "/login" && accountType === "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (pathname === "/login" && accountType === "tenant") {
      return NextResponse.redirect(new URL("/tenant/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  const isTenantPath = tenantPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const accountType = token.accountType ?? (token.role === "owner" || token.role === "admin" ? "admin" : token.role === "tenant" ? "tenant" : undefined);

  if (isTenantPath) {
    if (accountType !== "tenant") {
      return NextResponse.redirect(new URL("/login?tenant=1", request.url));
    }
    return NextResponse.next();
  }

  if (accountType !== "admin") {
    return NextResponse.redirect(new URL("/tenant/dashboard", request.url));
  }

  if (pathname === "/administrators" || pathname.startsWith("/administrators/")) {
    if (token.role !== "owner") {
      const dashboardUrl = new URL("/dashboard", request.url);
      dashboardUrl.searchParams.set("unauthorized", "administrators");
      return NextResponse.redirect(dashboardUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|css|js|map)).*)"]
};
