import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PUBLIC_GOOGLE_CLIENT_ID =
  '922407507198-qcidjleul7mnopj6pdea88n0qllktcbs.apps.googleusercontent.com';

function findEnv(keywords: string[]): string | undefined {
  for (const [k, v] of Object.entries(process.env)) {
    const lower = k.toLowerCase();
    if (v && keywords.every((kw) => lower.includes(kw))) {
      return v.trim();
    }
  }
  return undefined;
}

export async function GET(request: NextRequest) {
  const clientId =
    process.env.GOOGLE_CLIENT_ID ||
    process.env.google_client_id ||
    findEnv(['google', 'id']) ||
    PUBLIC_GOOGLE_CLIENT_ID;
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/youtube/callback`;

  if (!clientId) {
    const fallbackUrl = new URL('/label', origin);
    fallbackUrl.searchParams.set('tab', 'youtube');
    fallbackUrl.searchParams.set('oauth_setup', 'required');
    return NextResponse.redirect(fallbackUrl);
  }

  const scopes = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/userinfo.profile',
  ].join(' ');

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent select_account');

  return NextResponse.redirect(authUrl.toString());
}
