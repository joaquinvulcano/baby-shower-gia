# Baby Shower de Gia — Julieta & Joaquín

Invitación web interactiva para el **Domingo 7 de febrero** (confirmación de asistencia hasta el **domingo 24 de enero** + acceso rápido a Google Maps + álbum de ecografías/videos + cápsula de deseos para Gia + pantalla `/regalos` con cupos múltiples y caché rápida).

## 1. Cambiar la paleta de colores en segundos

Abrí `src/app/globals.css` (líneas 6 a 31). Al cambiar cualquiera de los 5 códigos hexadecimales (`Blush`, `Vanilla`, `Shell`, `Mocha`, `Stone`) se actualiza toda la web.

## 2. Subir fotos de las ecografías o un videíto de la panza

1. Copiá tus imágenes (`.jpg`, `.png`, `.webp`) o videos cortos (`.mp4`, `.mov`) adentro de `public/galeria/`.
2. Abrí `src/config/event.ts` y agregalos en `gallery.items` (ya tenés ejemplos comentados ahí mismo). La sección **"Pequeños adelantos de Gia"** aparece sola apenas tenga al menos un archivo.

## 3. Regalos únicos vs. regalos con cupo (ej: Pañales)

En la pestaña **`Regalos`** de Google Sheets tenés dos columnas nuevas:
- **Columna G (`Cupo máximo`)**: poné `1` para regalos únicos (se tachan apenas alguien lo elige) o por ejemplo `5` para pañales (muestra *"Quedan X de 5"* y permite que hasta 5 personas distintas sumen uno antes de tacharse).
- **Columna H (`Cantidad elegida`)**: arranca en `0` y sube/baja automáticamente de forma anónima desde la web.

Si ya tenías creada la pestaña `Regalos`, pegá el nuevo `scripts/google-sheets-webhook.gs` en **Extensiones → Apps Script** (respetando tu `SECRET_TOKEN` y `NOTIFY_EMAIL`), ejecutá una vez la función **`actualizarColumnasDeCuposEnRegalos`** y publicá una **Nueva versión** en **Implementar → Administrar implementaciones → Editar (lápiz)**.

## 4. Cargar la ubicación de Google Maps y horario cuando los tengan

En `src/config/event.ts` completá `schedule.exactTime`, `location.venueName`, `location.address` y `location.mapUrl`. El botón **Abrir en Maps →** se activa automáticamente.
