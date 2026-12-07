import { z } from "zod";

export const rsvpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Contanos tu nombre y apellido así sabemos quién sos.")
    .max(100, "El nombre es demasiado largo."),
  attendance: z.enum(["yes", "tentative"], {
    message: "Elegí una opción para que sepamos cómo organizarnos.",
  }),
  guestsCount: z.coerce
    .number()
    .int()
    .min(1, "Contate al menos a vos.")
    .max(10, "Si son más de 10 personas escribinos directo por WhatsApp."),
  whatsapp: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length >= 8, {
      message:
        "Dejanos un número de WhatsApp válido así te mandamos día y ubicación apenas estén.",
    }),
  dietaryNotes: z
    .string()
    .trim()
    .max(240, "Intentá resumirlo un poquito.")
    .optional()
    .default(""),
  messageForGia: z
    .string()
    .trim()
    .max(600, "El mensaje puede tener hasta 600 caracteres.")
    .optional()
    .default(""),
  honeypot: z
    .string()
    .max(0, "Envío bloqueado.")
    .optional()
    .default(""),
});

export type RsvpInput = z.input<typeof rsvpSchema>;
export type ValidatedRsvp = Omit<z.output<typeof rsvpSchema>, "honeypot">;

export type ParseRsvpResult =
  | { success: true; data: ValidatedRsvp }
  | { success: false; fieldErrors: Partial<Record<keyof RsvpInput, string>> };

export interface RsvpActionState {
  status: "idle" | "success" | "error";
  mode?: "sheets" | "preview";
  guestFirstName?: string;
  hasMessageForGia?: boolean;
  attendance?: "yes" | "tentative";
  errorMessage?: string;
  fieldErrors?: Partial<Record<keyof RsvpInput, string>>;
  submittedValues?: {
    fullName: string;
    attendance: "yes" | "tentative";
    guestsCount: number;
    whatsapp: string;
    dietaryNotes: string;
    messageForGia: string;
  };
}

export const initialRsvpState: RsvpActionState = {
  status: "idle",
};

export function parseRsvpInput(raw: unknown): ParseRsvpResult {
  const parsed = rsvpSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof RsvpInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof RsvpInput | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { success: false, fieldErrors };
  }

  return {
    success: true,
    data: {
      fullName: parsed.data.fullName,
      attendance: parsed.data.attendance,
      guestsCount: parsed.data.guestsCount,
      whatsapp: parsed.data.whatsapp,
      dietaryNotes: parsed.data.dietaryNotes,
      messageForGia: parsed.data.messageForGia,
    },
  };
}

export interface WebhookRuntimeOptions {
  webhookUrl?: string;
  webhookSecret?: string;
  isProduction?: boolean;
  fetchImpl?: typeof fetch;
}

export type SendRsvpOutcome =
  | { ok: true; mode: "sheets" | "preview" }
  | { ok: false; error: string };

export async function sendRsvpPayload(
  data: ValidatedRsvp,
  options: WebhookRuntimeOptions = {}
): Promise<SendRsvpOutcome> {
  const webhookUrl = (
    options.webhookUrl ??
    process.env.SHEETS_WEBHOOK_URL ??
    ""
  ).trim();
  const webhookSecret = (
    options.webhookSecret ??
    process.env.SHEETS_WEBHOOK_SECRET ??
    ""
  ).trim();
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  const fetchFn = options.fetchImpl ?? fetch;

  if (!webhookUrl) {
    if (!isProduction) {
      return { ok: true, mode: "preview" };
    }
    return {
      ok: false,
      error:
        "Todavía falta conectar la planilla de confirmaciones. Intentá de nuevo en un ratito o avisale a Juli y Joaco.",
    };
  }

  try {
    const response = await fetchFn(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      redirect: "follow",
      body: JSON.stringify({
        secret: webhookSecret,
        ...data,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error:
          "No pudimos guardar tu confirmación en este momento. Probá de nuevo en unos segundos.",
      };
    }

    const rawText = await response.text();
    if (rawText) {
      try {
        const parsedJson = JSON.parse(rawText) as {
          ok?: boolean;
          error?: string;
        };
        if (parsedJson.ok === false) {
          return {
            ok: false,
            error:
              "Hubo un problema al registrar los datos en la planilla. Avisanos por WhatsApp así te anotamos.",
          };
        }
      } catch {
        // Apps Script HTML redirects occasionally return non-JSON bodies on 200; treat HTTP 200 without ok:false as delivered
      }
    }

    return { ok: true, mode: "sheets" };
  } catch {
    return {
      ok: false,
      error:
        "Se cortó la conexión al enviar tu respuesta. Revisá tu señal e intentá otra vez.",
    };
  }
}
