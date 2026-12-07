# Baby Shower de Gia — Julieta & Joaquín

Invitación web interactiva para el **Domingo 7 de febrero** (confirmación de asistencia + acceso rápido a Google Maps + cápsula de deseos para Gia + pantalla `/regalos` 100% anónima) construida con **Next.js (App Router)**, **Tailwind CSS v4** y conexión directa a **Google Sheets**.

## 1. Cambiar la paleta de colores en segundos

Abrí `src/app/globals.css` (líneas 6 a 31). Al cambiar cualquiera de los 5 códigos hexadecimales (`Blush`, `Vanilla`, `Shell`, `Mocha`, `Stone`) se actualiza toda la web y también `/regalos`.

## 2. Cargar la ubicación de Google Maps y horario cuando los tengan

Abrí `src/config/event.ts`:

- En `schedule.exactTime` poné por ejemplo `"17:00 hs"`.
- En `location.venueName`, `location.address` y `location.mapUrl` pegá el nombre del lugar, la dirección y el link de Google Maps. El botón **Abrir en Maps →** se activa automáticamente.

## 3. Agregar o editar ideas de regalos

Una vez conectada la planilla de Google Sheets, vas a ver una pestaña llamada **`Regalos`**. Podés agregar, editar o borrar filas directamente desde Google Sheets en el celular o la compu y la pantalla `/regalos` las muestra en vivo. Cuando un invitado tacha un regalo desde la web, en la columna *Estado* pasa a `Ya elegido` sin guardar ningún nombre ni cuenta de Google.

## 4. Conectar Google Sheets + Correo desde local

1. Entrá a [sheets.new](https://sheets.new) y ponele de título por ejemplo `Baby Shower Gia`.
2. En el menú superior entrá a **Extensiones → Apps Script**.
3. Borrá el `function myFunction() {}` que viene vacío y pegá todo el contenido de `scripts/google-sheets-webhook.gs`.
4. Editá arriba las dos constantes:
   - `SECRET_TOKEN`: inventá una clave corta (ej: `"gia2027"`).
   - `NOTIFY_EMAIL`: poné tu Gmail (ej: `"joaquin@gmail.com"`).
5. Guardá (`Ctrl + S`), elegí arriba en el desplegable la función **`probarConexionYCorreo`** y tocá **Ejecutar**:
   - Google te va a pedir **Revisar permisos** → elegí tu cuenta → tocá **Configuración avanzada** → **Ir a Proyecto sin título (no seguro)** → **Permitir**.
   - Eso te crea automáticamente las pestañas `Invitados` y `Regalos` en la planilla y te manda un mail de prueba.
6. Arriba a la derecha tocá **Implementar → Nueva implementación**:
   - Tocá la ruedita de *Seleccionar tipo* → **Aplicación web**.
   - *Ejecutar como*: **Yo** (clave para que los regalos marcados sean 100% anónimos).
   - *Quién tiene acceso*: **Cualquier persona**.
   - Tocá **Implementar** y copiá la **URL de la aplicación web** (termina en `/exec`).
7. En la carpeta del proyecto creá el archivo `.env.local` con:
   ```env
   SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/TU_ID/exec
   SHEETS_WEBHOOK_SECRET=gia2027
   ```
8. Reiniciá `npm run dev` y probá confirmar asistencia en `http://localhost:3000` y tachar un regalo en `http://localhost:3000/regalos`.
