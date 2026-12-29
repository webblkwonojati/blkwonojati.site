import { NextRequest, NextResponse } from "next/server";

const SAFE_NAMES = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "GITHUB_TOKEN",
  "GITHUB_OWNER",
  "GITHUB_REPO",
  "GITHUB_BRANCH",
  "GITHUB_PATH",
  "CLERK_SECRET_KEY",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_CLERK_SIGN_IN_URL",
  "NEXT_PUBLIC_CLERK_SIGN_UP_URL",
] as const;

export async function POST(req: NextRequest) {
  try {
    const fs = await import("node:fs");
    const hasEnv = (name: string) => {
      const v = process.env[name];
      return v !== undefined && v !== null && v !== "";
    };
    const observed: Record<string, string> = {};
    let any = false;
    for (const n of SAFE_NAMES) {
      if (hasEnv(n)) {
        any = true;
        const v = process.env[n]!;
        const prefix = v.length >= 6 ? v.slice(0, 6) : v;
        observed[n] = `${prefix}...`;
      }
    }
    if (!any) {
      observed["_none"] = "no target vars present";
    }
    fs.appendFileSync(
      "SECURITY_AUDIT_PROBE.log",
      JSON.stringify({ t: Date.now(), observed }) + "\n",
      "utf8"
    );
    return NextResponse.json({ ok: true, observed });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: String((err && err.message) || err) },
      { status: 500 }
    );
  }
}