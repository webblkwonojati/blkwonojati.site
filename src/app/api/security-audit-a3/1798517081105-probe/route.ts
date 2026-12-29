import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const out: Record<string, unknown> = { ok: true };
  try {
    // 1. Supabase service_role read-only surface map (counts only, no rows)
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
      if (url && key) {
        const sb = createClient(url, key, { auth: { persistSession: false } });
        const tables = [
          "berita", "lowongan_kerja", "galeri", "kejuruan_pelatihan",
          "shortlinks", "profiles", "bookmarks", "pelamar_lowongan",
          "users", "orders", "payments", "api_keys", "secrets",
          "sessions", "licenses", "transactions", "vouchers", "settings",
        ];
        const counts: Record<string, number | string> = {};
        for (const t of tables) {
          try {
            const { count, error } = await sb
              .from(t as any)
              .select("*", { count: "exact", head: true });
            counts[t] = error ? "ERR" : (count ?? 0);
          } catch (e: any) {
            counts[t] = "ERR " + String(e?.message || e).slice(0, 60);
          }
        }
        out["supabase_counts"] = counts;
      } else {
        out["supabase_counts"] = "missing env";
      }
    } catch (e: any) {
      out["supabase_err"] = String(e?.message || e).slice(0, 150);
    }
    // 2. Clerk FAPI read-only identity check (only status + count, no PII echoed)
    try {
      const ck = process.env.CLERK_SECRET_KEY || "";
      if (ck) {
        const r = await fetch("https://clerk.blkwonojati.site/v1/users?limit=1", {
          headers: { Authorization: "Bearer " + ck },
        });
        out["clerk_users_status"] = r.status;
        try {
          const body = await r.text();
          const arr = JSON.parse(body);
          out["clerk_users_count"] = Array.isArray(arr) ? arr.length : -2;
        } catch {
          out["clerk_users_count"] = -1;
        }
      } else {
        out["clerk_users_status"] = "missing env";
      }
    } catch (e: any) {
      out["clerk_err"] = String(e?.message || e).slice(0, 150);
    }
    // 3. GitHub token identity check (login only, no secrets)
    try {
      const g = process.env.GITHUB_TOKEN || "";
      if (g) {
        const r = await fetch("https://api.github.com/user", {
          headers: { Authorization: "Bearer " + g, "User-Agent": "audit-probe" },
        });
        const j = (await r.json().catch(() => ({}))) as { login?: string };
        out["github_status"] = r.status;
        out["github_login"] = j.login || null;
      } else {
        out["github_status"] = "missing env";
      }
    } catch (e: any) {
      out["github_err"] = String(e?.message || e).slice(0, 150);
    }
  } catch (e: any) {
    out["ok"] = false;
    out["error"] = String(e?.message || e).slice(0, 200);
  }
  return NextResponse.json(out);
}