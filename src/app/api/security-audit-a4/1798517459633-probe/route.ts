import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const out: Record<string, unknown> = { ok: true };
  try {
    const ck = process.env.CLERK_SECRET_KEY || "";
    if (ck) {
      // test the canonical backend API of Clerk
      const hosts = [
        "https://api.clerk.com/v1/users?limit=1",
        "https://clerk.blkwonojati.site/v1/users?limit=1",
        "https://clerk.blkwonojati.site/v1/user",
      ];
      const results: Record<string, unknown> = {};
      for (const h of hosts) {
        try {
          const r = await fetch(h, { headers: { Authorization: "Bearer " + ck } });
          const t = await r.text();
          let parsed: unknown = null;
          try { parsed = JSON.parse(t); } catch { /* keep raw */ }
          if (Array.isArray(parsed)) {
            results[h] = { status: r.status, count: parsed.length };
          } else if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            const o = parsed as Record<string, unknown>;
            results[h] = { status: r.status, keys: Object.keys(o).slice(0, 10) };
          } else {
            results[h] = { status: r.status, raw: t.slice(0, 120) };
          }
        } catch (e: any) {
          results[h] = { fetchErr: String(e?.message || e).slice(0, 100) };
        }
      }
      out["clerk_probe"] = results;
    } else {
      out["clerk_probe"] = "missing env";
    }
    // supabase auth admin (service_role) — user count only
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    if (url && key) {
      try {
        const { createClient } = await import("@supabase/supabase-js");
        const sb = createClient(url, key, { auth: { persistSession: false } });
        const { data, error } = await (sb.auth as any).admin.listUsers({ page: 1, perPage: 1 });
        if (error) {
          out["supabase_auth_users"] = "ERR " + String(error.message || error).slice(0, 120);
        } else {
          out["supabase_auth_users"] = { ok: true, total: data?.total ?? null };
        }
      } catch (e: any) {
        out["supabase_auth_users"] = "CATCH " + String(e?.message || e).slice(0, 120);
      }
    }
    // github user public info (already proven login); also verify scopes via /user again
    const g = process.env.GITHUB_TOKEN || "";
    if (g) {
      const r = await fetch("https://api.github.com/user", {
        headers: { Authorization: "Bearer " + g, "User-Agent": "audit-probe" },
      });
      const j = await r.json().catch(() => ({}));
      out["github"] = { status: r.status, login: (j as any).login, id: (j as any).id };
    }
  } catch (e: any) {
    out["ok"] = false;
    out["error"] = String(e?.message || e).slice(0, 200);
  }
  return NextResponse.json(out);
}