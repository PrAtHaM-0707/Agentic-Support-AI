import { NextRequest, NextResponse } from "next/server";
import { verifyGoogleToken } from "social-auth-kit";

export async function POST(req: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || clientId === "your_google_client_id_here") {
      return NextResponse.json(
        { error: "Google OAuth is not configured on the server." },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const credential = body?.credential;

    if (!credential || typeof credential !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid Google credential." },
        { status: 400 }
      );
    }

    const user = await verifyGoogleToken(credential, clientId);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const backendRes = await fetch(`${apiUrl}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email }),
    });

    const backendData = await backendRes.json().catch(() => null);
    if (!backendRes.ok || !backendData?.access_token) {
      return NextResponse.json(
        { error: "Failed to issue backend session token." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      access_token: backendData.access_token,
      user: {
        email: user.email,
        name: user.name,
        picture: user.picture,
        sub: user.id,
      },
    });
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };

    if (error?.code === "TOKEN_EXPIRED") {
      return NextResponse.json(
        { error: "Google session expired. Please sign in again." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error?.message || "Google authentication failed." },
      { status: 401 }
    );
  }
}
