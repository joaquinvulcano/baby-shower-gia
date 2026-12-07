import { createHash, timingSafeEqual } from "node:crypto";

interface DbGiftRow {
  id: string;
  category: string;
  title: string;
  note: string | null;
  max_quantity: number;
  claimed_count: number;
  sort_order: number;
}

interface DbRsvpRow {
  id: string;
  full_name: string;
  attendance: "yes" | "tentative";
  guests_count: number;
  whatsapp: string;
  dietary_notes: string;
  message_for_gia: string;
  created_at: string;
}

function verifySecretConstantTime(provided: string | null, expected: string): boolean {
  if (!provided || !expected) {
    return false;
  }
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

function mapGiftRow(row: DbGiftRow) {
  const maxQuantity = Math.max(1, Number(row.max_quantity) || 1);
  const claimedCount = Math.max(0, Math.min(maxQuantity, Number(row.claimed_count) || 0));
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    note: row.note ?? undefined,
    maxQuantity,
    claimedCount,
    claimed: claimedCount >= maxQuantity,
  };
}

function slugifyGiftId(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${base || "regalo"}-${suffix}`;
}

async function notifyEmailInBackground(
  env: Env,
  rsvp: {
    fullName: string;
    attendance: "yes" | "tentative";
    guestsCount: number;
    whatsapp: string;
    dietaryNotes: string;
    messageForGia: string;
  }
): Promise<void> {
  const url = (env.EMAIL_WEBHOOK_URL || "").trim();
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "follow",
      body: JSON.stringify({
        secret: (env.EMAIL_WEBHOOK_SECRET || "").trim(),
        ...rsvp,
      }),
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "background_email_webhook_failed",
        error: error instanceof Error ? error.message : String(error),
      })
    );
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    try {
      if (pathname === "/health" && method === "GET") {
        return Response.json({ ok: true, service: "gia-baby-shower-api" });
      }

      // Require valid X-Api-Secret on all API endpoints
      const providedApiSecret = request.headers.get("X-Api-Secret");
      if (!verifySecretConstantTime(providedApiSecret, env.API_SECRET)) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }

      // 1. GET /gifts
      if (pathname === "/gifts" && method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, category, title, note, max_quantity, claimed_count, sort_order FROM gifts ORDER BY sort_order ASC, created_at ASC"
        ).all<DbGiftRow>();

        return Response.json({
          ok: true,
          mode: "d1",
          items: results.map(mapGiftRow),
        });
      }

      // 2. POST /gifts/:id/claim
      const claimMatch = pathname.match(/^\/gifts\/([^/]+)\/claim$/);
      if (claimMatch && method === "POST") {
        const giftId = decodeURIComponent(claimMatch[1]);
        const body = (await request.json()) as { delta?: number };
        const delta = body.delta === -1 ? -1 : body.delta === 1 ? 1 : null;

        if (!delta) {
          return Response.json({ ok: false, error: "Invalid delta" }, { status: 400 });
        }

        if (delta === 1) {
          const updated = await env.DB.prepare(
            `UPDATE gifts
             SET claimed_count = claimed_count + 1, updated_at = datetime('now')
             WHERE id = ?1 AND claimed_count < max_quantity
             RETURNING id, category, title, note, max_quantity, claimed_count, sort_order`
          )
            .bind(giftId)
            .first<DbGiftRow>();

          if (updated) {
            const mapped = mapGiftRow(updated);
            console.log(
              JSON.stringify({
                message: "gift_claimed",
                giftId,
                claimedCount: mapped.claimedCount,
                maxQuantity: mapped.maxQuantity,
              })
            );
            return Response.json({
              ok: true,
              mode: "d1",
              claimedCount: mapped.claimedCount,
              maxQuantity: mapped.maxQuantity,
            });
          }

          const existing = await env.DB.prepare(
            "SELECT id, max_quantity, claimed_count FROM gifts WHERE id = ?1"
          )
            .bind(giftId)
            .first<{ id: string; max_quantity: number; claimed_count: number }>();

          if (!existing) {
            return Response.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
          }

          return Response.json(
            {
              ok: false,
              error: "FULL",
              claimedCount: existing.claimed_count,
              maxQuantity: existing.max_quantity,
            },
            { status: 409 }
          );
        }

        // delta === -1
        const decremented = await env.DB.prepare(
          `UPDATE gifts
           SET claimed_count = claimed_count - 1, updated_at = datetime('now')
           WHERE id = ?1 AND claimed_count > 0
           RETURNING id, category, title, note, max_quantity, claimed_count, sort_order`
        )
          .bind(giftId)
          .first<DbGiftRow>();

        if (decremented) {
          const mapped = mapGiftRow(decremented);
          console.log(
            JSON.stringify({
              message: "gift_unclaimed",
              giftId,
              claimedCount: mapped.claimedCount,
              maxQuantity: mapped.maxQuantity,
            })
          );
          return Response.json({
            ok: true,
            mode: "d1",
            claimedCount: mapped.claimedCount,
            maxQuantity: mapped.maxQuantity,
          });
        }

        const existing = await env.DB.prepare(
          "SELECT id, max_quantity, claimed_count FROM gifts WHERE id = ?1"
        )
          .bind(giftId)
          .first<{ id: string; max_quantity: number; claimed_count: number }>();

        if (!existing) {
          return Response.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
        }

        return Response.json({
          ok: true,
          mode: "d1",
          claimedCount: existing.claimed_count,
          maxQuantity: existing.max_quantity,
        });
      }

      // 3. POST /rsvps
      if (pathname === "/rsvps" && method === "POST") {
        const body = (await request.json()) as {
          fullName?: string;
          attendance?: string;
          guestsCount?: number;
          whatsapp?: string;
          dietaryNotes?: string;
          messageForGia?: string;
        };

        const fullName = String(body.fullName ?? "").trim();
        const attendance: "yes" | "tentative" =
          body.attendance === "tentative" ? "tentative" : "yes";
        const guestsCount = Math.max(
          1,
          Math.min(10, Math.floor(Number(body.guestsCount) || 1))
        );
        const whatsapp = String(body.whatsapp ?? "").trim();
        const dietaryNotes = String(body.dietaryNotes ?? "").trim().slice(0, 240);
        const messageForGia = String(body.messageForGia ?? "").trim().slice(0, 600);

        if (fullName.length < 2 || whatsapp.replace(/\D/g, "").length < 8) {
          return Response.json(
            { ok: false, error: "Invalid RSVP payload" },
            { status: 400 }
          );
        }

        const id = crypto.randomUUID();
        await env.DB.prepare(
          `INSERT INTO rsvps (id, full_name, attendance, guests_count, whatsapp, dietary_notes, message_for_gia)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
        )
          .bind(
            id,
            fullName,
            attendance,
            guestsCount,
            whatsapp,
            dietaryNotes,
            messageForGia
          )
          .run();

        console.log(
          JSON.stringify({
            message: "rsvp_recorded",
            rsvpId: id,
            attendance,
            guestsCount,
          })
        );

        ctx.waitUntil(
          notifyEmailInBackground(env, {
            fullName,
            attendance,
            guestsCount,
            whatsapp,
            dietaryNotes,
            messageForGia,
          })
        );

        return Response.json({ ok: true, id }, { status: 201 });
      }

      // 4. Admin routes (/admin/*) — require constant-time X-Admin-Pin verification
      if (pathname.startsWith("/admin/")) {
        const providedPin = request.headers.get("X-Admin-Pin");
        if (!verifySecretConstantTime(providedPin, env.ADMIN_PIN)) {
          return Response.json(
            { ok: false, error: "Clave de administración incorrecta." },
            { status: 403 }
          );
        }

        if (pathname === "/admin/overview" && method === "GET") {
          const [rsvpsRes, giftsRes] = await Promise.all([
            env.DB.prepare(
              "SELECT id, full_name, attendance, guests_count, whatsapp, dietary_notes, message_for_gia, created_at FROM rsvps ORDER BY created_at DESC"
            ).all<DbRsvpRow>(),
            env.DB.prepare(
              "SELECT id, category, title, note, max_quantity, claimed_count, sort_order FROM gifts ORDER BY sort_order ASC, created_at ASC"
            ).all<DbGiftRow>(),
          ]);

          let confirmedPeopleCount = 0;
          let tentativePeopleCount = 0;

          const rsvps = rsvpsRes.results.map((r) => {
            if (r.attendance === "yes") {
              confirmedPeopleCount += Number(r.guests_count) || 1;
            } else {
              tentativePeopleCount += Number(r.guests_count) || 1;
            }
            return {
              id: r.id,
              fullName: r.full_name,
              attendance: r.attendance,
              guestsCount: Number(r.guests_count) || 1,
              whatsapp: r.whatsapp,
              dietaryNotes: r.dietary_notes,
              messageForGia: r.message_for_gia,
              createdAt: r.created_at,
            };
          });

          return Response.json({
            ok: true,
            summary: {
              totalResponses: rsvps.length,
              confirmedPeopleCount,
              tentativePeopleCount,
            },
            rsvps,
            gifts: giftsRes.results.map(mapGiftRow),
          });
        }

        if (pathname === "/admin/gifts" && method === "POST") {
          const body = (await request.json()) as {
            id?: string;
            category?: string;
            title?: string;
            note?: string;
            maxQuantity?: number;
            sortOrder?: number;
          };

          const title = String(body.title ?? "").trim();
          const category = String(body.category ?? "Ideas").trim() || "Ideas";
          const note = String(body.note ?? "").trim() || null;
          const maxQuantity = Math.max(1, Math.floor(Number(body.maxQuantity) || 1));
          const sortOrder = Math.floor(Number(body.sortOrder) || 100);

          if (!title) {
            return Response.json(
              { ok: false, error: "El nombre del regalo es obligatorio." },
              { status: 400 }
            );
          }

          const id = body.id?.trim() || slugifyGiftId(title);
          await env.DB.prepare(
            `INSERT INTO gifts (id, category, title, note, max_quantity, claimed_count, sort_order)
             VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)`
          )
            .bind(id, category, title, note, maxQuantity, sortOrder)
            .run();

          return Response.json({ ok: true, id }, { status: 201 });
        }

        const adminGiftMatch = pathname.match(/^\/admin\/gifts\/([^/]+)$/);
        if (adminGiftMatch && method === "PATCH") {
          const giftId = decodeURIComponent(adminGiftMatch[1]);
          const body = (await request.json()) as {
            category?: string;
            title?: string;
            note?: string;
            maxQuantity?: number;
            claimedCount?: number;
          };

          const title = String(body.title ?? "").trim();
          const category = String(body.category ?? "Ideas").trim() || "Ideas";
          const note = String(body.note ?? "").trim() || null;
          const maxQuantity = Math.max(1, Math.floor(Number(body.maxQuantity) || 1));
          const claimedCount = Math.max(
            0,
            Math.min(maxQuantity, Math.floor(Number(body.claimedCount) || 0))
          );

          if (!title) {
            return Response.json(
              { ok: false, error: "El nombre del regalo es obligatorio." },
              { status: 400 }
            );
          }

          await env.DB.prepare(
            `UPDATE gifts
             SET category = ?1, title = ?2, note = ?3, max_quantity = ?4, claimed_count = ?5, updated_at = datetime('now')
             WHERE id = ?6`
          )
            .bind(category, title, note, maxQuantity, claimedCount, giftId)
            .run();

          return Response.json({ ok: true });
        }

        if (adminGiftMatch && method === "DELETE") {
          const giftId = decodeURIComponent(adminGiftMatch[1]);
          await env.DB.prepare("DELETE FROM gifts WHERE id = ?1")
            .bind(giftId)
            .run();
          return Response.json({ ok: true });
        }

        const adminRsvpMatch = pathname.match(/^\/admin\/rsvps\/([^/]+)$/);
        if (adminRsvpMatch && method === "DELETE") {
          const rsvpId = decodeURIComponent(adminRsvpMatch[1]);
          await env.DB.prepare("DELETE FROM rsvps WHERE id = ?1")
            .bind(rsvpId)
            .run();
          return Response.json({ ok: true });
        }
      }

      return Response.json({ ok: false, error: "Not found" }, { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        JSON.stringify({
          message: "unhandled_worker_error",
          path: pathname,
          method,
          error: message,
        })
      );
      return Response.json(
        { ok: false, error: "Internal server error" },
        { status: 500 }
      );
    }
  },
} satisfies ExportedHandler<Env>;
