/**
 * Google Apps Script — Baby Shower de Gia (Julieta & Joaquín)
 *
 * Cómo instalarlo en 2 minutos:
 * 1. Creá una planilla nueva en Google Sheets (ej: "Baby Shower Gia - Invitados").
 * 2. Andá al menú: Extensiones -> Apps Script.
 * 3. Borrá lo que haya y pegá todo este código.
 * 4. Cambiá SECRET_TOKEN abajo por una clave tuya (la misma que pongas en SHEETS_WEBHOOK_SECRET en Netlify)
 *    y opcionalmente poné tu mail en NOTIFY_EMAIL si querés aviso por correo.
 * 5. Arriba a la derecha tocá "Implementar" -> "Nueva implementación":
 *    - Tipo: "Aplicación web"
 *    - Ejecutar como: "Yo"
 *    - Quién tiene acceso: "Cualquier persona"
 * 6. Copiá la URL que termina en /exec y pegala en la variable SHEETS_WEBHOOK_URL de Netlify (o .env.local).
 */

const SECRET_TOKEN = "CAMBIAR_POR_TU_CLAVE_SECRETA";
const NOTIFY_EMAIL = ""; // Ejemplo: "joaquin@gmail.com" (dejalo vacío si no querés mail)

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");

    if (SECRET_TOKEN && payload.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Fecha de registro",
        "Nombre",
        "Asistencia",
        "Cantidad total",
        "WhatsApp",
        "Restricciones alimentarias",
        "Mensaje para Gia",
      ]);
      sheet.getRange(1, 1, 1, 7).setFontWeight("bold");
    }

    const timestamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || "America/Argentina/Buenos_Aires",
      "dd/MM/yyyy HH:mm"
    );

    const attendanceLabel =
      payload.attendance === "yes"
        ? "Sí, ahí voy a estar"
        : "Todavía no sé seguro, pero quiero que me avisen";

    sheet.appendRow([
      timestamp,
      payload.fullName || "",
      attendanceLabel,
      payload.guestsCount || 1,
      payload.whatsapp || "",
      payload.dietaryNotes || "-",
      payload.messageForGia || "-",
    ]);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: "Nueva confirmación para el Baby Shower de Gia: " + payload.fullName,
        body: [
          "¡Sumamos una respuesta para el Baby Shower de Gia!",
          "",
          "Nombre: " + payload.fullName,
          "Respuesta: " + attendanceLabel,
          "Personas (incluyéndose): " + (payload.guestsCount || 1),
          "WhatsApp: " + (payload.whatsapp || "-"),
          "Comida / restricciones: " + (payload.dietaryNotes || "-"),
          "Mensajito para Gia: " + (payload.messageForGia || "-"),
        ].join("\n"),
      });
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
