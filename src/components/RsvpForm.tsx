"use client";

import { useActionState, useState } from "react";
import {
  initialRsvpState,
  type RsvpActionState,
} from "@/lib/rsvp";

interface RsvpFormProps {
  babyName: string;
  parents: string;
  rsvpDeadline: string;
  submitAction: (
    prevState: RsvpActionState,
    formData: FormData
  ) => Promise<RsvpActionState>;
}

export function RsvpForm({
  babyName,
  parents,
  rsvpDeadline,
  submitAction,
}: RsvpFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitAction,
    initialRsvpState
  );
  const [attendance, setAttendance] = useState<"yes" | "tentative">("yes");
  const [guestsCount, setGuestsCount] = useState<number>(1);
  const [showFormAgain, setShowFormAgain] = useState(false);

  if (state.status === "success" && !showFormAgain) {
    return (
      <section
        id="confirmar"
        aria-live="polite"
        className="paper-grain mx-auto mt-12 w-full max-w-3xl rounded-3xl border border-accent/45 bg-primary p-8 text-center shadow-[0_24px_55px_-28px_rgba(67,52,43,0.28)] sm:p-12"
      >
        <div className="relative z-10 mx-auto max-w-lg">
          <span className="inline-block rounded-full border border-accent/50 bg-surface/85 px-4 py-1 text-xs font-medium uppercase tracking-[0.2em] text-ink">
            Respuesta registrada
          </span>
          <h2 className="mt-4 font-serif text-4xl font-medium text-ink sm:text-5xl">
            ¡Gracias, {state.guestFirstName}!
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink/90">
            {state.attendance === "tentative"
              ? `Ya te anotamos en la lista de ${parents} para avisarte apenas cerremos el salón del domingo 7 de febrero, así ves si podés sumarte.`
              : `Qué alegría saber que vas a estar este domingo 7 de febrero. Apenas tengamos el lugar cerrado, te escribimos directo a tu WhatsApp con la ubicación de Google Maps.`}
          </p>

          {state.hasMessageForGia ? (
            <p className="mt-4 rounded-2xl border border-accent/35 bg-surface/75 px-5 py-3.5 font-serif text-lg italic text-ink">
              Guardamos también tus palabras para {babyName} en su cápsula de
              recuerdos.
            </p>
          ) : null}

          {state.mode === "preview" ? (
            <p className="mt-4 text-xs text-ink-muted">
              Modo vista previa local activo (conectá SHEETS_WEBHOOK_URL para
              escribir directo en Google Sheets).
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => setShowFormAgain(true)}
            className="mt-7 text-xs font-medium uppercase tracking-[0.18em] text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
          >
            Cargar otra confirmación
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="confirmar"
      aria-labelledby="rsvp-heading"
      className="mx-auto mt-12 w-full max-w-4xl"
    >
      <div className="overflow-hidden rounded-3xl border border-subtle bg-surface shadow-[0_26px_65px_-32px_rgba(67,52,43,0.24)]">
        <form
          action={async (formData) => {
            setShowFormAgain(false);
            await formAction(formData);
          }}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left 7 columns: Attendance & Contact */}
          <div className="p-7 sm:p-10 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
                Tarjeta de confirmación
              </span>
              <span className="rounded-full border border-accent/45 bg-primary/55 px-3 py-1 text-[11px] font-medium text-ink">
                Hasta el {rsvpDeadline.toLowerCase()}
              </span>
            </div>
            <h2
              id="rsvp-heading"
              className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl"
            >
              ¿Contamos con vos?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Por favor confirmanos tu asistencia antes del{" "}
              <strong className="font-medium text-ink">
                {rsvpDeadline.toLowerCase()}
              </strong>{" "}
              así organizamos todo con tiempo.
            </p>

            {/* Honeypot anti-spam */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="honeypot">No completar este campo</label>
              <input
                id="honeypot"
                name="honeypot"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div className="mt-6 space-y-5">
              {/* Full name */}
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
                >
                  Tu nombre y apellido
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  defaultValue={state.submittedValues?.fullName ?? ""}
                  placeholder="Ej: Sofía Pereyra"
                  className="mt-2 h-12 w-full rounded-2xl border border-subtle bg-canvas/65 px-4 text-sm text-ink placeholder:text-ink-muted/55 focus:border-accent focus:bg-surface focus:outline-none"
                />
                {state.fieldErrors?.fullName ? (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-ink">
                    {state.fieldErrors.fullName}
                  </p>
                ) : null}
              </div>

              {/* Attendance radio cards */}
              <fieldset>
                <legend className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Tu respuesta
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm transition-colors ${
                      attendance === "yes"
                        ? "border-accent bg-primary/65 text-ink"
                        : "border-subtle bg-canvas/45 text-ink-muted hover:bg-primary/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="attendance"
                      value="yes"
                      checked={attendance === "yes"}
                      onChange={() => setAttendance("yes")}
                      className="mt-1 accent-ink"
                    />
                    <span>
                      <strong className="block font-medium text-ink">
                        Sí, ahí voy a estar
                      </strong>
                      <span className="text-xs text-ink-muted">
                        Me agendo el domingo 7 de febrero
                      </span>
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm transition-colors ${
                      attendance === "tentative"
                        ? "border-accent bg-primary/65 text-ink"
                        : "border-subtle bg-canvas/45 text-ink-muted hover:bg-primary/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="attendance"
                      value="tentative"
                      checked={attendance === "tentative"}
                      onChange={() => setAttendance("tentative")}
                      className="mt-1 accent-ink"
                    />
                    <span>
                      <strong className="block font-medium text-ink">
                        Todavía no sé seguro
                      </strong>
                      <span className="text-xs text-ink-muted">
                        Avísenme cuando cierren horario y lugar
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              {/* Guests count + WhatsApp */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="guestsCountDisplay"
                    className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
                  >
                    Cuántos vienen
                  </label>
                  <input type="hidden" name="guestsCount" value={guestsCount} />
                  <div className="mt-2 flex h-12 items-center justify-between rounded-2xl border border-subtle bg-canvas/65 px-3">
                    <button
                      type="button"
                      aria-label="Restar acompañante"
                      onClick={() =>
                        setGuestsCount((prev) => Math.max(1, prev - 1))
                      }
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-subtle bg-surface text-base font-medium text-ink transition-colors hover:bg-primary/60"
                    >
                      −
                    </button>
                    <output
                      id="guestsCountDisplay"
                      aria-live="polite"
                      className="text-sm font-medium text-ink"
                    >
                      {guestsCount} {guestsCount === 1 ? "persona" : "personas"}
                    </output>
                    <button
                      type="button"
                      aria-label="Sumar acompañante"
                      onClick={() =>
                        setGuestsCount((prev) => Math.min(10, prev + 1))
                      }
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-subtle bg-surface text-base font-medium text-ink transition-colors hover:bg-primary/60"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-7">
                  <label
                    htmlFor="whatsapp"
                    className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
                  >
                    Tu WhatsApp
                  </label>
                  <input
                    id="whatsapp"
                    name="whatsapp"
                    type="tel"
                    required
                    defaultValue={state.submittedValues?.whatsapp ?? ""}
                    placeholder="Ej: 11 5544 3322 (para pasarte el lugar)"
                    className="mt-2 h-12 w-full rounded-2xl border border-subtle bg-canvas/65 px-4 text-sm text-ink placeholder:text-ink-muted/55 focus:border-accent focus:bg-surface focus:outline-none"
                  />
                  {state.fieldErrors?.whatsapp ? (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-ink"
                    >
                      {state.fieldErrors.whatsapp}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Dietary notes */}
              <div>
                <label
                  htmlFor="dietaryNotes"
                  className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
                >
                  ¿Alguna restricción alimentaria?{" "}
                  <span className="normal-case tracking-normal opacity-75">
                    (opcional)
                  </span>
                </label>
                <input
                  id="dietaryNotes"
                  name="dietaryNotes"
                  type="text"
                  defaultValue={state.submittedValues?.dietaryNotes ?? ""}
                  placeholder="Ej: vegetariana, celíaco, sin lactosa..."
                  className="mt-2 h-12 w-full rounded-2xl border border-subtle bg-canvas/65 px-4 text-sm text-ink placeholder:text-ink-muted/55 focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right 5 columns: Keepsake Capsule Postcard for Gia in Blush/Shell */}
          <div className="paper-grain flex flex-col justify-between border-t border-subtle bg-primary/55 p-7 sm:p-10 lg:col-span-5 lg:border-t-0 lg:border-l">
            <div className="relative z-10">
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
                Cápsula de recuerdos
              </span>
              <h3 className="mt-2 font-serif text-2xl italic font-medium text-ink sm:text-3xl">
                Una notita para cuando {babyName} sepa leer
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                Si tenés ganas, dejale un deseo, un consejo o algo lindo que
                quieras que lea de grande. Es opcional, pero nos hace muchísima
                ilusión guardárselas.
              </p>

              <div className="mt-5">
                <label htmlFor="messageForGia" className="sr-only">
                  Unas palabras para {babyName}
                </label>
                <textarea
                  id="messageForGia"
                  name="messageForGia"
                  rows={5}
                  defaultValue={state.submittedValues?.messageForGia ?? ""}
                  placeholder={`Querida ${babyName}...`}
                  className="w-full resize-none rounded-2xl border border-accent/40 bg-surface/90 p-4 font-serif text-base leading-relaxed text-ink placeholder:italic placeholder:text-ink-muted/60 focus:border-accent focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            <div className="relative z-10 mt-6">
              {state.status === "error" && state.errorMessage ? (
                <p
                  role="alert"
                  className="mb-3 rounded-xl border border-accent/60 bg-surface/90 px-3.5 py-2.5 text-xs font-medium text-ink"
                >
                  {state.errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isPending}
                className="w-full cursor-pointer rounded-full border border-ink/15 bg-ink px-6 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-surface shadow-[0_14px_28px_-12px_rgba(67,52,43,0.55)] transition-all hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isPending
                  ? "Guardando tu respuesta..."
                  : "Guardar mi confirmación"}
              </button>
              <p className="mt-3 text-center text-[11px] text-ink-muted">
                Tus datos llegan directo a la lista privada de {parents}.
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
