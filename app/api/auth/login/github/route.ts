import { createHash, randomBytes } from "node:crypto";
import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();

  const clientId = process.env.GITHUB_CLIENT_ID;
  const redirectUri = process.env.GITHUB_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return NextResponse.json({ error: "Missing OAuth configuration." }, { status: 500 });
  }

  // เก็บ state และ verifier ไว้ตรวจตอนผู้ใช้กลับมา
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });

  const response = NextResponse.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`,
  );

  const cookieOptions = {
    httpOnly: true,
    secure: new URL(redirectUri).protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 10,
  };

  response.cookies.set("github_oauth_state", state, cookieOptions);
  response.cookies.set("github_oauth_verifier", verifier, cookieOptions);

  response.headers.set("Cache-Control", "no-store");
  return response;
}