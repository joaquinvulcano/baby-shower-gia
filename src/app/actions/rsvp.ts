"use server";

import {
  parseRsvpInput,
  sendRsvpPayload,
  type RsvpActionState,
} from "@/lib/rsvp";

export type { RsvpActionState };

export async function submitRsvpAction(
  _prevState: RsvpActionState,
  formData: FormData
): Promise<RsvpActionState> {
  const rawValues = {
    fullName: String(formData.get("fullName") ?? ""),
    attendance: (formData.get("attendance") === "tentative"
      ? "tentative"
      : "yes") as "yes" | "tentative",
    guestsCount: Number(formData.get("guestsCount") ?? 1),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    dietaryNotes: String(formData.get("dietaryNotes") ?? ""),
    messageForGia: String(formData.get("messageForGia") ?? ""),
    honeypot: String(formData.get("honeypot") ?? ""),
  };

  const parsed = parseRsvpInput(rawValues);

  if (!parsed.success) {
    if (parsed.fieldErrors.honeypot) {
      return {
        status: "error",
        errorMessage: "No pudimos procesar el envío.",
      };
    }

    return {
      status: "error",
      errorMessage: "Revisá los campos marcados antes de enviar.",
      fieldErrors: parsed.fieldErrors,
      submittedValues: {
        fullName: rawValues.fullName,
        attendance: rawValues.attendance,
        guestsCount: Number.isFinite(rawValues.guestsCount)
          ? rawValues.guestsCount
          : 1,
        whatsapp: rawValues.whatsapp,
        dietaryNotes: rawValues.dietaryNotes,
        messageForGia: rawValues.messageForGia,
      },
    };
  }

  const delivery = await sendRsvpPayload(parsed.data);

  if (!delivery.ok) {
    return {
      status: "error",
      errorMessage: delivery.error,
      submittedValues: parsed.data,
    };
  }

  const firstName =
    parsed.data.fullName.split(/\s+/)[0] || parsed.data.fullName;

  return {
    status: "success",
    mode: delivery.mode,
    guestFirstName: firstName,
    hasMessageForGia: Boolean(parsed.data.messageForGia),
    attendance: parsed.data.attendance,
  };
}
