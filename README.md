# Baby Shower de Gia — Julieta & Joaquín

Invitación web interactiva ("Save the Date" vivo + confirmación + cápsula de deseos para Gia) construida con **Next.js (App Router)**, **Tailwind CSS v4** y conexión directa a **Google Sheets**, lista para desplegar en **Netlify**.

## 1. Cambiar la paleta de colores en segundos

Abrí `src/app/globals.css`. Arriba de todo están los 5 colores de la paleta y sus roles semánticos:

- `--palette-blush: #e5ccc0` (Protagonista primario)
- `--palette-vanilla: #faf4e5` (Fondo papel algodón)
- `--palette-shell: #dec7b5` (Acento secundario cálido)
- `--palette-mocha: #b9a292` (Bordes y detalles secundarios)
- `--palette-stone: #e4e5dd` (Líneas y bordes sutiles en segundo plano)

Al cambiar cualquiera de esos códigos hexadecimales, se actualiza toda la página automáticamente.

## 2. Actualizar fecha exacta, salón o lista de regalos

Abrí `src/config/event.ts`:

- Cuando tengas el día cerrado, completá `schedule.exactDate` (por ejemplo `"Sábado 6 de febrero"`) y `schedule.exactTime` (`"17:00 hs"`).
- Cuando tengas el lugar, completá `location.venueName`, `location.address` y `location.mapUrl`. La web cambia sola de *"Lugar por confirmar"* al nombre del lugar con botón a Google Maps.
- Si más adelante querés mostrar alias o ideas de regalos, cambiá `gifts.enabled` a `true`.

## 3. Conectar Google Sheets (gratis y sin base de datos)

1. Creá una hoja nueva en Google Sheets.
2. En el menú superior entrá a **Extensiones → Apps Script**.
3. Copiá y pegá el contenido de `scripts/google-sheets-webhook.gs`.
4. Elegí una clave en `SECRET_TOKEN` (y si querés recibir mail en cada confirmación, poné tu correo en `NOTIFY_EMAIL`).
5. Tocá **Implementar → Nueva implementación → Aplicación web**:
   - *Ejecutar como*: **Yo**
   - *Quién tiene acceso*: **Cualquier persona**
6. Copiá la URL final (termina en `/exec`) y cargala como variable de entorno en Netlify (o en `.env.local` para probar local):
   - `SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/.../exec`
   - `SHEETS_WEBHOOK_SECRET=tu_misma_clave`

## Comandos

```bash
npm run dev    # Servidor local en http://localhost:3000
npm test       # Corre la suite de tests con Vitest
npm run build  # Build de producción
```
