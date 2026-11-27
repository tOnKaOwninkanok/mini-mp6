import { NextRequest, NextResponse } from "next/server";
import { renderCallbackPage, type CallbackResult } from "../../../../../lib/callback-page";

// ส่งคำตอบและลบ cookies ที่ใช้ในรอบนี้
function reply(data: CallbackResult, status = 200) {
  const pageData = "error" in data && process.env.NODE_ENV !== "development"
    ? { error: data.error } : data;
  const response = new NextResponse(renderCallbackPage(pageData), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'self'; img-src 'self' https://avatars.githubusercontent.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
    },
  });
  response.cookies.delete("github_oauth_state");
  response.cookies.delete("github_oauth_verifier");
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const savedState = request.cookies.get("github_oauth_state")?.value;
  const verifier = request.cookies.get("github_oauth_verifier")?.value;

  if (params.has("error") || !code || !state || state !== savedState || !verifier) {
    return reply({
      error: "Your sign-in expired or could not be verified. Please start again.",
      debug: {
        providerError: params.has("error"),
        hasCode: Boolean(code),
        hasState: Boolean(state),
        hasStateCookie: Boolean(savedState),
        stateMatches: Boolean(state && savedState && state === savedState),
        hasVerifierCookie: Boolean(verifier),
      },
    }, 400);
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUri = process.env.GITHUB_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return reply({ error: "Sign-in is not available yet. Please try again later." }, 500);
  }

  try {
    // แลก code เป็น token
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
          code_verifier: verifier,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );

    const tokenData = await tokenResponse.json();

    if (
      !tokenResponse.ok ||
      !tokenData ||
      typeof tokenData.access_token !== "string" ||
      !tokenData.access_token
    ) {
      return reply({ error: "We couldn’t complete your GitHub sign-in. Please start again." }, 502);
    }

    // ใช้ token ขอโปรไฟล์
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "mp-6-oauth",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const user = await userResponse.json();

    if (!userResponse.ok || !user || typeof user.login !== "string" || !user.login) {
      return reply({ error: "We couldn’t load your GitHub profile. Please try again." }, 502);
    }

    // ส่งเฉพาะโปรไฟล์กลับไป ไม่ส่ง token
    return reply({
      user: {
        username: user.login,
        name: user.name ?? user.login,
        avatarUrl: user.avatar_url,
        profileUrl: user.html_url,
      },
    });
  } catch {
    return reply({ error: "We couldn’t connect to GitHub. Please try again." }, 502);
  }
}