# Baby Shower de Gia — Julieta & Joaquín

Invitación web interactiva para el **Domingo 7 de febrero** (confirmación de asistencia hasta el **domingo 24 de enero** + acceso rápido a Google Maps + álbum de ecografías/videos + cápsula de deseos para Gia + lista `/regalos` con cupos múltiples + panel privado `/admin`).

## Arquitectura

- **Frontend y BFF**: Next.js (App Router) + Tailwind CSS v4 en **Netlify**.
- **Backend y Base de Datos**: **Cloudflare Workers + Cloudflare D1 (SQLite)** en `worker/` para respuestas instantáneas, reservas atómicas sin conflictos de concurrencia y persistencia permanente.
- **Avisos por mail (opcional)**: el Worker dispara en segundo plano (`ctx.waitUntil`) el webhook de correo configurado en `EMAIL_WEBHOOK_URL`.

## 1. Variables de entorno en Netlify

Configurá estas dos variables en **Netlify → Site configuration → Environment variables** (con los valores de `.env.local`):

- `WORKER_API_URL=https://gia-baby-shower-api.joacovulcano.workers.dev`
- `WORKER_API_SECRET=<misma clave que API_SECRET en Cloudflare>`

## 2. Panel privado `/admin`

Entrá a `/admin` con tu PIN (`ADMIN_PIN`, por defecto `0702`) para:
- Ver invitados confirmados, en duda, restricciones alimentarias, mensajes para Gia y botón directo a WhatsApp.
- Descargar la lista completa en Excel (CSV).
- Agregar, editar o borrar regalos y modificar cupos máximos (por ejemplo `5` para pañales) en tiempo real.

Para cambiar el PIN en producción:
```powershell
cd worker
npx wrangler secret put ADMIN_PIN
```

## 3. Cambiar paleta, fecha, lugar o fotos

- **Paleta de colores**: editá las 5 variables en `src/app/globals.css` (líneas 6 a 31).
- **Horario, salón y mapa**: completá `schedule.exactTime`, `location.venueName`, `location.address` y `location.mapUrl` en `src/config/event.ts`.
- **Fotos o videos de la panza**: guardalos en `public/galeria/` y agregalos en `gallery.items` dentro de `src/config/event.ts`.

## Comandos

```powershell
# Frontend (raíz)
npm test
npm run lint
npm run build

# Backend Worker + D1 (carpeta worker/)
npm test
npm run typecheck
npm run db:migrate:remote
npx wrangler deploy
```
