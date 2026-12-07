import { NextResponse } from "next/server";
import { adjustAnonymousGiftClaim, fetchGiftRegistry } from "@/lib/gifts";

export async function GET() {
  const snapshot = await fetchGiftRegistry();
  return NextResponse.json(
    { ok: true, ...snapshot },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      giftId?: string;
      delta?: number;
    };

    const giftId = String(body.giftId ?? "").trim();
    const delta = body.delta === -1 ? -1 : body.delta === 1 ? 1 : null;

    if (!giftId || !delta) {
      return NextResponse.json(
        { ok: false, error: "Datos inválidos." },
        { status: 400 }
      );
    }

    const outcome = await adjustAnonymousGiftClaim(giftId, delta);
    if (!outcome.ok) {
      return NextResponse.json(outcome, { status: 409 });
    }

    return NextResponse.json(outcome);
  } catch {
    return NextResponse.json(
      { ok: false, error: "No se pudo procesar la solicitud." },
      { status: 500 }
    );
  }
}
