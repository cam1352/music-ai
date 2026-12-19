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
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/youtube/callback`;
  const code = request.nextUrl.searchParams.get('code');
  const error = request.nextUrl.searchParams.get('error');

  const labelUrl = new URL('/label', origin);
  labelUrl.searchParams.set('tab', 'youtube');

  if (error) {
    labelUrl.searchParams.set('oauth_error', error);
    return NextResponse.redirect(labelUrl);
  }

  const clientId =
    process.env.GOOGLE_CLIENT_ID ||
    process.env.google_client_id ||
    findEnv(['google', 'id']) ||
    PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.google_client_secret ||
    findEnv(['google', 'secret']);

  if (!code || !clientId || !clientSecret) {
    labelUrl.searchParams.set('oauth_setup', 'required');
    return NextResponse.redirect(labelUrl);
  }

  try {
    // Exchange authorization code for OAuth tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      labelUrl.searchParams.set('oauth_error', tokenData.error_description || 'token_exchange_failed');
      return NextResponse.redirect(labelUrl);
    }

    // Fetch authenticated user's YouTube channel info
    const ytRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    const ytData = await ytRes.json();
    const channel = ytData?.items?.[0];

    if (!channel) {
      labelUrl.searchParams.set('oauth_error', 'no_youtube_channel_found');
      return NextResponse.redirect(labelUrl);
    }

    const channelName = channel.snippet?.title || 'YouTube Channel';
    const handle = channel.snippet?.customUrl || `@${channelName.replace(/\s+/g, '')}`;
    const avatarUrl =
      channel.snippet?.thumbnails?.medium?.url ||
      channel.snippet?.thumbnails?.default?.url ||
      '';
    const rawSubs = Number(channel.statistics?.subscriberCount || 0);
    const subscriberCount =
      rawSubs >= 1000 ? `${(rawSubs / 1000).toFixed(1)}K` : String(rawSubs);

    labelUrl.searchParams.set('connected', 'true');
    labelUrl.searchParams.set('channelName', channelName);
    labelUrl.searchParams.set('handle', handle);
    labelUrl.searchParams.set('subscriberCount', subscriberCount);
    if (avatarUrl) {
      labelUrl.searchParams.set('avatarUrl', avatarUrl);
    }

    const response = NextResponse.redirect(labelUrl);

    // Store access & refresh tokens in httpOnly cookies for real YouTube uploads
    response.cookies.set('yt_access_token', tokenData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Number(tokenData.expires_in) || 3500,
    });
    if (tokenData.refresh_token) {
      response.cookies.set('yt_refresh_token', tokenData.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err) {
    labelUrl.searchParams.set('oauth_error', 'unexpected_error');
    return NextResponse.redirect(labelUrl);
  }
}
