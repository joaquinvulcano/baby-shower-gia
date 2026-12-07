import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";

interface GiftRow {
  id: string;
  category: string;
  title: string;
  note: string | null;
  max_quantity: number;
  claimed_count: number;
  sort_order: number;
}

interface RsvpRow {
  id: string;
  full_name: string;
  attendance: "yes" | "tentative";
  guests_count: number;
  whatsapp: string;
  dietary_notes: string;
  message_for_gia: string;
  created_at: string;
}

function createFakeD1() {
  const gifts = new Map<string, GiftRow>([
    [
      "manta-algodon",
      {
        id: "manta-algodon",
        category: "Descanso y textiles",
        title: "Mantita de algodón",
        note: "Tonos crema",
        max_quantity: 1,
        claimed_count: 0,
        sort_order: 10,
      },
    ],
    [
      "panales-m",
      {
        id: "panales-m",
        category: "Siempre vienen bien",
        title: "Pañales talle P o M",
        note: "Un clásico",
        max_quantity: 2,
        claimed_count: 1,
        sort_order: 20,
      },
    ],
  ]);

  const rsvps: RsvpRow[] = [];

  const db = {
    prepare(sql: string) {
      let boundArgs: unknown[] = [];
      const stmt = {
        bind(...args: unknown[]) {
          boundArgs = args;
          return stmt;
        },
        async all<T>() {
          if (sql.includes("FROM gifts")) {
            const sorted = Array.from(gifts.values()).sort(
              (a, b) => a.sort_order - b.sort_order
            );
            return { results: sorted as unknown as T[] };
          }
          if (sql.includes("FROM rsvps")) {
            return { results: [...rsvps] as unknown as T[] };
          }
          return { results: [] as T[] };
        },
        async first<T>() {
          if (sql.includes("claimed_count = claimed_count + 1")) {
            const id = String(boundArgs[0]);
            const row = gifts.get(id);
            if (!row || row.claimed_count >= row.max_quantity) return null;
            row.claimed_count += 1;
            return { ...row } as unknown as T;
          }
          if (sql.includes("claimed_count = claimed_count - 1")) {
            const id = String(boundArgs[0]);
            const row = gifts.get(id);
            if (!row || row.claimed_count <= 0) return null;
            row.claimed_count -= 1;
            return { ...row } as unknown as T;
          }
          if (sql.includes("SELECT id, max_quantity, claimed_count FROM gifts")) {
            const id = String(boundArgs[0]);
            const row = gifts.get(id);
            return (row ? { ...row } : null) as unknown as T;
          }
          return null;
        },
        async run() {
          if (sql.includes("INSERT INTO rsvps")) {
            const [
              id,
              full_name,
              attendance,
              guests_count,
              whatsapp,
              dietary_notes,
              message_for_gia,
            ] = boundArgs;
            rsvps.unshift({
              id: String(id),
              full_name: String(full_name),
              attendance: attendance as "yes" | "tentative",
              guests_count: Number(guests_count),
              whatsapp: String(whatsapp),
              dietary_notes: String(dietary_notes),
              message_for_gia: String(message_for_gia),
              created_at: "2026-12-07 16:00:00",
            });
            return { success: true, meta: { changes: 1 } };
          }
          if (sql.includes("INSERT INTO gifts")) {
            const [id, category, title, note, max_quantity, sort_order] =
              boundArgs;
            if (gifts.has(String(id))) {
              throw new Error("UNIQUE constraint failed: gifts.id");
            }
            gifts.set(String(id), {
              id: String(id),
              category: String(category),
              title: String(title),
              note: note ? String(note) : null,
              max_quantity: Number(max_quantity),
              claimed_count: 0,
              sort_order: Number(sort_order),
            });
            return { success: true, meta: { changes: 1 } };
          }
          if (sql.includes("UPDATE gifts") && sql.includes("SET category =")) {
            const [category, title, note, max_quantity, claimed_count, id] =
              boundArgs;
            const row = gifts.get(String(id));
            if (!row) return { success: true, meta: { changes: 0 } };
            row.category = String(category);
            row.title = String(title);
            row.note = note ? String(note) : null;
            row.max_quantity = Number(max_quantity);
            row.claimed_count = Number(claimed_count);
            return { success: true, meta: { changes: 1 } };
          }
          if (sql.includes("DELETE FROM gifts")) {
            const deleted = gifts.delete(String(boundArgs[0]));
            return { success: true, meta: { changes: deleted ? 1 : 0 } };
          }
          if (sql.includes("DELETE FROM rsvps")) {
            const idx = rsvps.findIndex((r) => r.id === String(boundArgs[0]));
            if (idx !== -1) rsvps.splice(idx, 1);
            return { success: true, meta: { changes: idx !== -1 ? 1 : 0 } };
          }
          return { success: true, meta: { changes: 0 } };
        },
      };
      return stmt;
    },
  };

  return { db: db as unknown as D1Database, gifts, rsvps };
}

function createTestEnv(db: D1Database): Env {
  return {
    DB: db,
    API_SECRET: "test-api-secret",
    ADMIN_PIN: "2402",
    EMAIL_WEBHOOK_URL: "",
    EMAIL_WEBHOOK_SECRET: "",
  };
}

function createTestCtx() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
    props: {},
  } as unknown as ExecutionContext;
  return { ctx, pending };
}

describe("Gia Baby Shower Cloudflare Worker API", () => {
  it("rejects unauthorized requests without valid X-Api-Secret", async () => {
    const { db } = createFakeD1();
    const env = createTestEnv(db);
    const { ctx } = createTestCtx();

    const res = await worker.fetch(
      new Request("https://api.gia.test/gifts"),
      env,
      ctx
    );
    expect(res.status).toBe(401);
  });

  it("lists gifts and atomically claims multi-slot items up to max_quantity", async () => {
    const { db } = createFakeD1();
    const env = createTestEnv(db);
    const { ctx } = createTestCtx();

    const listRes = await worker.fetch(
      new Request("https://api.gia.test/gifts", {
        headers: { "X-Api-Secret": "test-api-secret" },
      }),
      env,
      ctx
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      ok: boolean;
      items: Array<{ id: string; claimedCount: number; maxQuantity: number; claimed: boolean }>;
    };
    expect(listBody.ok).toBe(true);
    expect(listBody.items).toHaveLength(2);

    // Claim last remaining slot of panales-m (1 -> 2 of 2)
    const claimRes = await worker.fetch(
      new Request("https://api.gia.test/gifts/panales-m/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "test-api-secret",
        },
        body: JSON.stringify({ delta: 1 }),
      }),
      env,
      ctx
    );
    expect(claimRes.status).toBe(200);
    const claimJson = (await claimRes.json()) as {
      ok: boolean;
      claimedCount: number;
      maxQuantity: number;
    };
    expect(claimJson.claimedCount).toBe(2);

    // Next concurrent claim must fail with 409 FULL
    const fullRes = await worker.fetch(
      new Request("https://api.gia.test/gifts/panales-m/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "test-api-secret",
        },
        body: JSON.stringify({ delta: 1 }),
      }),
      env,
      ctx
    );
    expect(fullRes.status).toBe(409);
    const fullJson = (await fullRes.json()) as { ok: boolean; error: string };
    expect(fullJson.error).toBe("FULL");
  });

  it("stores RSVPs in D1 and exposes admin overview + gift CRUD with valid X-Admin-Pin", async () => {
    const { db } = createFakeD1();
    const env = createTestEnv(db);
    const { ctx, pending } = createTestCtx();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"ok":true}'));

    const rsvpRes = await worker.fetch(
      new Request("https://api.gia.test/rsvps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "test-api-secret",
        },
        body: JSON.stringify({
          fullName: "Camila Ruiz",
          attendance: "yes",
          guestsCount: 2,
          whatsapp: "11 2233 4455",
          dietaryNotes: "Vegetariana",
          messageForGia: "Bienvenida bebita hermosa",
        }),
      }),
      env,
      ctx
    );
    expect(rsvpRes.status).toBe(201);
    await Promise.all(pending);

    // Wrong admin pin rejected
    const badAdmin = await worker.fetch(
      new Request("https://api.gia.test/admin/overview", {
        headers: {
          "X-Api-Secret": "test-api-secret",
          "X-Admin-Pin": "0000",
        },
      }),
      env,
      ctx
    );
    expect(badAdmin.status).toBe(403);

    // Valid admin pin returns summary + RSVPs + gifts
    const okAdmin = await worker.fetch(
      new Request("https://api.gia.test/admin/overview", {
        headers: {
          "X-Api-Secret": "test-api-secret",
          "X-Admin-Pin": "2402",
        },
      }),
      env,
      ctx
    );
    expect(okAdmin.status).toBe(200);
    const overview = (await okAdmin.json()) as {
      ok: boolean;
      summary: { confirmedPeopleCount: number; totalResponses: number };
      rsvps: Array<{ fullName: string }>;
    };
    expect(overview.summary.totalResponses).toBe(1);
    expect(overview.summary.confirmedPeopleCount).toBe(2);
    expect(overview.rsvps[0].fullName).toBe("Camila Ruiz");

    // Admin creates a new gift
    const addGiftRes = await worker.fetch(
      new Request("https://api.gia.test/admin/gifts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "test-api-secret",
          "X-Admin-Pin": "2402",
        },
        body: JSON.stringify({
          category: "Paseo",
          title: "Sonajero de madera",
          note: "Natural",
          maxQuantity: 1,
        }),
      }),
      env,
      ctx
    );
    expect(addGiftRes.status).toBe(201);
  });
});
