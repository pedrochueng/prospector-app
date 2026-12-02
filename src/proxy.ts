import { NextRequest, NextResponse } from "next/server";
import { COOKIE, tokenValido } from "@/lib/session";

export function proxy(req: NextRequest) {
  if (tokenValido(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!login|_next/static|_next/image|favicon.ico|robots.txt).*)"] };
