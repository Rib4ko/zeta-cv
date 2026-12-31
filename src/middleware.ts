import { NextResponse, type NextRequest } from "next/server";
import { PATH_HEADER } from "@/lib/path-header";

/** Tells the pages their own address, which decides the language of some of them. */
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set(PATH_HEADER, req.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

/** Pages only: no API, no files. */
export const config = { matcher: ["/((?!api/|_next/|_vercel/|.*\\.).*)"] };
