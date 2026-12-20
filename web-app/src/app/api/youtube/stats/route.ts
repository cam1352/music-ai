import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PUBLIC_GOOGLE_CLIENT_ID =
  '922407507198-qcidjleul7mnopj6pdea88n0qllktcbs.apps.googleusercontent.com';

async function getAccessToken(request: NextRequest): Promise<string | null> {
  const existing = request.cookies.get('yt_access_token')?.value;
  if (existing) return existing;

  const refreshToken = request.cookies.get('yt_refresh_token')?.value;
  const clientId = process.env.GOOGLE_CLIENT_ID || PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!refreshToken || !clientSecret) return null;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  return res.ok && data.access_token ? data.access_token : null;
}

export async function GET(request: NextRequest) {
  try {
    const token = await getAccessToken(request);
    if (!token) {
      return NextResponse.json({ connected: false }, { status: 200 });
    }

    const ytRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const ytData = await ytRes.json();
    const channel = ytData?.items?.[0];

    if (!channel) {
      return NextResponse.json({ connected: false }, { status: 200 });
    }

    return NextResponse.json({
      connected: true,
      channelName: channel.snippet?.title || 'Ultrasound Records',
      handle: channel.snippet?.customUrl || '@Ultrasound-recordlabel',
      subscriberCount: Number(channel.statistics?.subscriberCount || 0),
      viewCount: Number(channel.statistics?.viewCount || 0),
      videoCount: Number(channel.statistics?.videoCount || 0),
    });
  } catch {
    return NextResponse.json({ connected: false }, { status: 200 });
  }
}
