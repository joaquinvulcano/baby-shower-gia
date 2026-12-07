import { NextResponse } from "next/server";

function getWorkerConfig() {
  const workerUrl = (process.env.WORKER_API_URL ?? "").trim().replace(/\/+$/, "");
  const workerSecret = (process.env.WORKER_API_SECRET ?? "").trim();
  return { workerUrl, workerSecret };
}

export async function GET(request: Request) {
  const { workerUrl, workerSecret } = getWorkerConfig();
  const pin = request.headers.get("X-Admin-Pin") ?? "";

  if (!workerUrl) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar WORKER_API_URL en el servidor." },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(`${workerUrl}/admin/overview`, {
      method: "GET",
      headers: {
        "X-Api-Secret": workerSecret,
        "X-Admin-Pin": pin,
      },
      cache: "no-store",
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { ok: false, error: "No se pudo conectar con Cloudflare Worker." },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  const { workerUrl, workerSecret } = getWorkerConfig();
  const pin = request.headers.get("X-Admin-Pin") ?? "";

  if (!workerUrl) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar WORKER_API_URL." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const res = await fetch(`${workerUrl}/admin/gifts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Secret": workerSecret,
        "X-Admin-Pin": pin,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Error al crear el regalo." },
      { status: 502 }
    );
  }
}

export async function PATCH(request: Request) {
  const { workerUrl, workerSecret } = getWorkerConfig();
  const pin = request.headers.get("X-Admin-Pin") ?? "";

  if (!workerUrl) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar WORKER_API_URL." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      category?: string;
      title?: string;
      note?: string;
      maxQuantity?: number;
      claimedCount?: number;
    };
    const giftId = String(body.id ?? "").trim();
    if (!giftId) {
      return NextResponse.json({ ok: false, error: "ID requerido." }, { status: 400 });
    }

    const res = await fetch(
      `${workerUrl}/admin/gifts/${encodeURIComponent(giftId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": workerSecret,
          "X-Admin-Pin": pin,
        },
        body: JSON.stringify(body),
      }
    );

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Error al actualizar el regalo." },
      { status: 502 }
    );
  }
}

export async function DELETE(request: Request) {
  const { workerUrl, workerSecret } = getWorkerConfig();
  const pin = request.headers.get("X-Admin-Pin") ?? "";

  if (!workerUrl) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar WORKER_API_URL." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const resource = searchParams.get("resource");
  const id = (searchParams.get("id") ?? "").trim();

  if (!id || (resource !== "gifts" && resource !== "rsvps")) {
    return NextResponse.json(
      { ok: false, error: "Parámetros inválidos." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `${workerUrl}/admin/${resource}/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          "X-Api-Secret": workerSecret,
          "X-Admin-Pin": pin,
        },
      }
    );

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Error al eliminar el registro." },
      { status: 502 }
    );
  }
}
