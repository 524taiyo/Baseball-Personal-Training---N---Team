import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

const publicPaths = ["/login", "/invite/", "/api/line"];

/** ログイン状態を更新し、未ログインならログイン画面へ移す。データの保護はDBのRLSが担う */
export async function proxy(request: NextRequest) {
  // コーチと管理者の画面は、まだ日本語だけ（src/lib/i18n/server.ts が読む）
  const staff = /^\/(coach|admin)(\/|$)/.test(request.nextUrl.pathname);
  request.headers.set("x-side", staff ? "staff" : "other");
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;
  if (data?.claims || publicPaths.some((path) => pathname.startsWith(path))) return response;

  const url = new URL("/login", request.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // アイコン・ホーム画面用の情報・使い方の画像（架空の選手だけ）・通知の仕組みは、ログイン前にも読み込まれる
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon|guide/|sw.js).*)",
  ],
};
