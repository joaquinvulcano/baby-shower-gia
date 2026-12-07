/**
 * Google Apps Script — Baby Shower de Gia (Julieta & Joaquín)
 *
 * Maneja en una sola planilla:
 * 1) Pestaña "Invitados": confirmaciones de asistencia + mensajes para Gia + aviso por mail.
 * 2) Pestaña "Regalos": lista de ideas de regalos con tachado 100% ANÓNIMO (como el script
 *    corre a tu nombre, ni siquiera en el historial de Google Sheets aparece quién lo marcó).
 */

const SECRET_TOKEN = "CAMBIAR_POR_TU_CLAVE_SECRETA";
const NOTIFY_EMAIL = "TU_CORREO@gmail.com"; // Para varios correos separalos con coma: "mail1@gmail.com, mail2@gmail.com"

const STARTER_GIFTS = [
  ["manta-algodon", "Descanso y textiles", "Mantita de algodón o muselina", "Tonos crema, rosita viejo o arena", "Disponible", ""],
  ["nidito-contencion", "Descanso y textiles", "Nidito de contención o cambiador portátil", "Para los primeros meses", "Disponible", ""],
  ["toallon-capucha", "Baño y cuidados", "Toallón de algodón con capucha", "Suavecito para después del baño", "Disponible", ""],
  ["set-higiene", "Baño y cuidados", "Set de cepillito suave, peine y alicate para bebé", "Cerdas naturales o silicona", "Disponible", ""],
  ["bodies-3-6", "Ropita", "Pack de bodies de algodón (talle 3 a 6 meses)", "Manga larga o corta para combinar", "Disponible", ""],
  ["enterito-abrigo", "Ropita", "Saquito tejido o enterito abrigado (otoño/invierno)", "Gia va a pasar su primer invierno de bebita", "Disponible", ""],
  ["gimnasio-madera", "Juego y paseo", "Gimnasio sensorial o alfombrita acolchada de piso", "Para estimularla boca abajo", "Disponible", ""],
  ["mochila-maternal", "Juego y paseo", "Organizador de cochecito o bolso cambiador", "Práctico para salir a pasear", "Disponible", ""],
  ["panales-m", "Siempre vienen bien", "Pañales talle P o M + óleo calcáreo", "Un clásico que nunca sobra", "Disponible", ""],
];

/**
 * PASO INICIAL RECOMENDADO:
 * Elegí esta función arriba en el selector de Apps Script y tocá "Ejecutar".
 * Eso te pide permisos de Planilla + Mail una sola vez, te crea las pestañas "Invitados" y "Regalos",
 * y te manda un correo de prueba para verificar que todo anda perfecto.
 */
function probarConexionYCorreo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureGuestsSheet(ss);
  ensureGiftsSheet(ss);

  if (NOTIFY_EMAIL && NOTIFY_EMAIL.indexOf("@") !== -1 && NOTIFY_EMAIL !== "TU_CORREO@gmail.com") {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: "Prueba exitosa — Baby Shower de Gia",
      body: "¡Listo! Tu planilla de Google Sheets y los avisos por correo para el Baby Shower de Gia ya están conectados.",
    });
  }
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (SECRET_TOKEN && params.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    if (params.action === "gifts") {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ensureGiftsSheet(ss);
      const lastRow = sheet.getLastRow();

      if (lastRow <= 1) {
        return jsonResponse({ ok: true, items: [] });
      }

      const rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
      const items = rows
        .filter(function (row) {
          return String(row[0] || "").trim() !== "" && String(row[2] || "").trim() !== "";
        })
        .map(function (row) {
          const status = String(row[4] || "").trim().toLowerCase();
          return {
            id: String(row[0]).trim(),
            category: String(row[1] || "Ideas").trim(),
            title: String(row[2]).trim(),
            note: String(row[3] || "").trim() || undefined,
            claimed: status === "ya elegido" || status === "comprado" || status === "si" || status === "true",
          };
        });

      return jsonResponse({ ok: true, items: items });
    }

    return jsonResponse({ ok: true, status: "Gia Baby Shower Webhook Ready" });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    if (SECRET_TOKEN && payload.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const timestamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || "America/Argentina/Buenos_Aires",
      "dd/MM/yyyy HH:mm"
    );

    // 1) Marcar o desmarcar regalo de forma 100% anónima
    if (payload.action === "toggle_gift") {
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        const giftSheet = ensureGiftsSheet(ss);
        const lastRow = giftSheet.getLastRow();
        const targetId = String(payload.giftId || "").trim();

        if (lastRow > 1 && targetId) {
          const ids = giftSheet.getRange(2, 1, lastRow - 1, 1).getValues();
          for (var i = 0; i < ids.length; i++) {
            if (String(ids[i][0]).trim() === targetId) {
              const rowIndex = i + 2;
              giftSheet.getRange(rowIndex, 5).setValue(payload.claimed ? "Ya elegido" : "Disponible");
              giftSheet.getRange(rowIndex, 6).setValue(payload.claimed ? timestamp : "");
              return jsonResponse({ ok: true });
            }
          }
        }
        return jsonResponse({ ok: false, error: "Gift ID not found" });
      } finally {
        lock.releaseLock();
      }
    }

    // 2) Confirmación de asistencia (RSVP) + Mensaje para Gia
    const guestSheet = ensureGuestsSheet(ss);
    const attendanceLabel =
      payload.attendance === "yes"
        ? "Sí, ahí voy a estar (Domingo 7/2)"
        : "Todavía no sé seguro, avísenme";

    guestSheet.appendRow([
      timestamp,
      payload.fullName || "",
      attendanceLabel,
      payload.guestsCount || 1,
      payload.whatsapp || "",
      payload.dietaryNotes || "-",
      payload.messageForGia || "-",
    ]);

    if (NOTIFY_EMAIL && NOTIFY_EMAIL.indexOf("@") !== -1 && NOTIFY_EMAIL !== "TU_CORREO@gmail.com") {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: "Confirmación Baby Shower de Gia: " + payload.fullName,
        body: [
          "¡Llegó una nueva respuesta para el Baby Shower de Gia (Domingo 7 de febrero)!",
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

function ensureGuestsSheet(ss) {
  var sheet = ss.getSheetByName("Invitados");
  if (!sheet) {
    sheet = ss.insertSheet("Invitados");
  }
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
  return sheet;
}

function ensureGiftsSheet(ss) {
  var sheet = ss.getSheetByName("Regalos");
  if (!sheet) {
    sheet = ss.insertSheet("Regalos");
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "ID (no repetir)",
      "Categoría",
      "Idea de regalo",
      "Detalle opcional",
      "Estado (Disponible / Ya elegido)",
      "Marcado el (anónimo)",
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight("bold");
    sheet.getRange(2, 1, STARTER_GIFTS.length, 6).setValues(STARTER_GIFTS);
  }
  return sheet;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
