import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PUBLIC_GOOGLE_CLIENT_ID =
  '922407507198-qcidjleul7mnopj6pdea88n0qllktcbs.apps.googleusercontent.com';

async function getValidAccessToken(request: NextRequest): Promise<string | null> {
  const existingAccess = request.cookies.get('yt_access_token')?.value;
  if (existingAccess) return existingAccess;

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

export async function POST(request: NextRequest) {
  try {
    const accessToken = await getValidAccessToken(request);
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Please sign in with Google in the YouTube Channel Manager first.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const videoFile = formData.get('video') as File | null;
    const title = String(formData.get('title') || '432 Hz Ultrasound Records Master');
    const description = String(
      formData.get('description') ||
        'Verified A4 = 432 Hz soundscape from Ultrasound Records (https://ultrasoundlabel.com).'
    );
    const privacyStatus = String(formData.get('privacyStatus') || 'unlisted');
    const publishAtRaw = formData.get('publishAt');
    const publishAt = publishAtRaw ? String(publishAtRaw).trim() : '';

    if (!videoFile) {
      return NextResponse.json({ error: 'No video file provided.' }, { status: 400 });
    }

    const videoBuffer = Buffer.from(await videoFile.arrayBuffer());
    const mimeType = videoFile.type || 'video/webm';

    const statusObj: Record<string, any> = {
      privacyStatus: publishAt
        ? 'private'
        : ['public', 'unlisted', 'private'].includes(privacyStatus)
        ? privacyStatus
        : 'unlisted',
      selfDeclaredMadeForKids: false,
    };
    if (publishAt) {
      statusObj.publishAt = new Date(publishAt).toISOString();
    }

    const metadata = {
      snippet: {
        title: title.slice(0, 100),
        description: description.slice(0, 5000),
        tags: ['432Hz', 'UltrasoundRecords', 'MeditationMusic', '432HzMusic', 'SoundHealing'],
        categoryId: '10', // Music
      },
      status: statusObj,
    };

    const boundary = `ultrasound_boundary_${Date.now()}`;
    const metaPart = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`
    );
    const mediaHeader = Buffer.from(
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
    );
    const ending = Buffer.from(`\r\n--${boundary}--\r\n`);
    const bodyBuffer = Buffer.concat([metaPart, mediaHeader, videoBuffer, ending]);

    const uploadRes = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
          'Content-Length': String(bodyBuffer.length),
        },
        body: bodyBuffer,
      }
    );

    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.id) {
      return NextResponse.json(
        {
          error:
            uploadData?.error?.message ||
            'YouTube upload failed. Check that YouTube Data API v3 is enabled.',
        },
        { status: uploadRes.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      videoId: uploadData.id,
      youtubeUrl: `https://www.youtube.com/watch?v=${uploadData.id}`,
      studioUrl: `https://studio.youtube.com/video/${uploadData.id}/edit`,
      scheduledFor: statusObj.publishAt || null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected upload error' },
      { status: 500 }
    );
  }
}
