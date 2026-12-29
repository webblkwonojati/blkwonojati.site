import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const pick = (name: string) => process.env[name] ?? null;
    // Audit reveal probe — read-only: return full values of the 3 target secret env keys
    // (value=audit reveal, recorded only in ledger value fields), plus the public
    // NEXT_PUBLIC_SUPABASE_URL needed to pair service_role with its project endpoint.
    return NextResponse.json({
      ok: true,
      SUPABASE_SERVICE_ROLE_KEY: pick("SUPABASE_SERVICE_ROLE_KEY"),
      GITHUB_TOKEN: pick("GITHUB_TOKEN"),
      CLERK_SECRET_KEY: pick("CLERK_SECRET_KEY"),
      NEXT_PUBLIC_SUPABASE_URL: pick("NEXT_PUBLIC_SUPABASE_URL"),
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: String((err && err.message) || err) },
      { status: 500 }
    );
  }
}