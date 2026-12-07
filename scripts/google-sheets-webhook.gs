/**
 * Google Apps Script — Baby Shower de Gia (Julieta & Joaquín)
 *
 * Maneja en una sola planilla:
 * 1) Pestaña "Invitados": confirmaciones + mensajes para Gia + aviso a uno o varios mails.
 * 2) Pestaña "Regalos": lista de regalos anónima con soporte de CUPOS MÚLTIPLES (ej: Pañales = cupo 5).
 *
 * Si ya tenías la pestaña "Regalos" creada de antes:
 * - Pegá este código actualizado, elegí arriba la función `actualizarColumnasDeCuposEnRegalos`
 *   y tocá "Ejecutar": agrega las columnas G ("Cupo máximo") y H ("Cantidad elegida") SIN borrar
 *   ninguno de los regalos que ya habías cargado.
 * - Después: Implementar -> Administrar implementaciones -> Lápiz (Editar) -> Nueva versión -> Implementar.
 */

const SECRET_TOKEN = "CAMBIAR_POR_TU_CLAVE_SECRETA";
const NOTIFY_EMAIL = "TU_CORREO@gmail.com"; // Para varios correos separalos con coma: "mail1@gmail.com, mail2@gmail.com"

const STARTER_GIFTS = [
  ["manta-algodon", "Descanso y textiles", "Mantita de algodón o muselina", "Tonos crema, rosita viejo o arena", "Disponible", "", 1, 0],
  ["nidito-contencion", "Descanso y textiles", "Nidito de contención o cambiador portátil", "Para los primeros meses", "Disponible", "", 1, 0],
  ["toallon-capucha", "Baño y cuidados", "Toallón de algodón con capucha", "Suavecito para después del baño", "Disponible", "", 1, 0],
  ["set-higiene", "Baño y cuidados", "Set de cepillito suave, peine y alicate para bebé", "Cerdas naturales o silicona", "Disponible", "", 1, 0],
  ["bodies-3-6", "Ropita", "Pack de bodies de algodón (talle 3 a 6 meses)", "Manga larga o corta para combinar", "Disponible", "", 2, 0],
  ["enterito-abrigo", "Ropita", "Saquito tejido o enterito abrigado (otoño/invierno)", "Gia va a pasar su primer invierno de bebita", "Disponible", "", 1, 0],
  ["gimnasio-madera", "Juego y paseo", "Gimnasio sensorial o alfombrita acolchada de piso", "Para estimularla boca abajo", "Disponible", "", 1, 0],
  ["mochila-maternal", "Juego y paseo", "Organizador de cochecito o bolso cambiador", "Práctico para salir a pasear", "Disponible", "", 1, 0],
  ["panales-m", "Siempre vienen bien", "Pañales talle P o M + óleo calcáreo", "Pueden elegirlo varias personas", "Disponible", "", 5, 0],
];

function probarConexionYCorreo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureGuestsSheet(ss);
  ensureGiftsSheet(ss);
  actualizarColumnasDeCuposEnRegalos();

  if (NOTIFY_EMAIL && NOTIFY_EMAIL.indexOf("@") !== -1 && NOTIFY_EMAIL !== "TU_CORREO@gmail.com") {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: "Prueba exitosa — Baby Shower de Gia",
      body: "¡Listo! Tu planilla de Google Sheets (con soporte de cupos múltiples en Regalos) y los avisos por correo ya están conectados.",
    });
  }
}

/**
 * Ejecutá esta función una vez si ya tenías tu pestaña "Regalos" armada:
 * agrega las columnas G ("Cupo máximo") y H ("Cantidad elegida") respetando todos tus regalos actuales.
 */
function actualizarColumnasDeCuposEnRegalos() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ensureGiftsSheet(ss);
  sheet.getRange(1, 7).setValue("Cupo máximo (1 = único)").setFontWeight("bold");
  sheet.getRange(1, 8).setValue("Cantidad elegida").setFontWeight("bold");

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  for (var i = 0; i < rows.length; i++) {
    const id = String(rows[i][0] || "").trim().toLowerCase();
    const statusText = String(rows[i][4] || "").trim().toLowerCase();
    var maxQty = parseInt(rows[i][6], 10);
    if (!maxQty || maxQty < 1) {
      maxQty = id.indexOf("panal") !== -1 ? 5 : 1;
      sheet.getRange(i + 2, 7).setValue(maxQty);
    }

    var claimedCount = parseInt(rows[i][7], 10);
    if (isNaN(claimedCount) || claimedCount < 0) {
      const wasClaimed =
        statusText === "ya elegido" ||
        statusText === "completado" ||
        statusText === "comprado" ||
        statusText === "si" ||
        statusText === "true";
      claimedCount = wasClaimed ? maxQty : 0;
      sheet.getRange(i + 2, 8).setValue(claimedCount);
    }
  }
}

function parseRowCounts(row) {
  const statusText = String(row[4] || "").trim().toLowerCase();
  var maxQty = parseInt(row[6], 10);
  if (isNaN(maxQty) || maxQty < 1) {
    maxQty = 1;
  }

  var claimedCount = parseInt(row[7], 10);
  if (isNaN(claimedCount) || claimedCount < 0) {
    const wasClaimed =
      statusText === "ya elegido" ||
      statusText === "completado" ||
      statusText === "comprado" ||
      statusText === "si" ||
      statusText === "true";
    claimedCount = wasClaimed ? maxQty : 0;
  }

  claimedCount = Math.max(0, Math.min(maxQty, claimedCount));
  return { maxQuantity: maxQty, claimedCount: claimedCount };
}

function formatHumanStatus(claimedCount, maxQuantity) {
  if (claimedCount <= 0) return "Disponible";
  if (claimedCount >= maxQuantity) {
    return maxQuantity > 1 ? "Completado (" + maxQuantity + "/" + maxQuantity + ")" : "Ya elegido";
  }
  return "Elegidos " + claimedCount + " de " + maxQuantity;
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

      const rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
      const items = rows
        .filter(function (row) {
          return String(row[0] || "").trim() !== "" && String(row[2] || "").trim() !== "";
        })
        .map(function (row) {
          const counts = parseRowCounts(row);
          return {
            id: String(row[0]).trim(),
            category: String(row[1] || "Ideas").trim(),
            title: String(row[2]).trim(),
            note: String(row[3] || "").trim() || undefined,
            maxQuantity: counts.maxQuantity,
            claimedCount: counts.claimedCount,
            claimed: counts.claimedCount >= counts.maxQuantity,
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

    // 1) Sumar (+1) o restar (-1) cupo de regalo de forma atómica y 100% anónima
    if (payload.action === "adjust_gift" || payload.action === "toggle_gift") {
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        const giftSheet = ensureGiftsSheet(ss);
        const lastRow = giftSheet.getLastRow();
        const targetId = String(payload.giftId || "").trim();

        if (lastRow > 1 && targetId) {
          const rows = giftSheet.getRange(2, 1, lastRow - 1, 8).getValues();
          for (var i = 0; i < rows.length; i++) {
            if (String(rows[i][0]).trim() === targetId) {
              const rowIndex = i + 2;
              const counts = parseRowCounts(rows[i]);
              var delta = 0;
              if (payload.action === "adjust_gift") {
                delta = payload.delta === -1 ? -1 : 1;
              } else {
                delta = payload.claimed ? 1 : -1;
              }

              if (delta === 1 && counts.claimedCount >= counts.maxQuantity) {
                return jsonResponse({
                  ok: false,
                  error: "FULL",
                  claimedCount: counts.claimedCount,
                  maxQuantity: counts.maxQuantity,
                });
              }

              const nextCount = Math.max(
                0,
                Math.min(counts.maxQuantity, counts.claimedCount + delta)
              );

              giftSheet.getRange(rowIndex, 5).setValue(
                formatHumanStatus(nextCount, counts.maxQuantity)
              );
              giftSheet.getRange(rowIndex, 6).setValue(nextCount > 0 ? timestamp : "");
              giftSheet.getRange(rowIndex, 7).setValue(counts.maxQuantity);
              giftSheet.getRange(rowIndex, 8).setValue(nextCount);

              return jsonResponse({
                ok: true,
                claimedCount: nextCount,
                maxQuantity: counts.maxQuantity,
              });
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
      "Estado",
      "Último cambio (anónimo)",
      "Cupo máximo (1 = único)",
      "Cantidad elegida",
    ]);
    sheet.getRange(1, 1, 1, 8).setFontWeight("bold");
    sheet.getRange(2, 1, STARTER_GIFTS.length, 8).setValues(STARTER_GIFTS);
  }
  return sheet;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
