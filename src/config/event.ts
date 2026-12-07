export interface EventConfig {
  babyName: string;
  parents: string;
  heroTagline: string;
  welcomeLetter: string[];
  schedule: {
    tentativeLabel: string;
    tentativeNote: string;
    exactDate: string | null;
    exactTime: string | null;
  };
  location: {
    pendingHeadline: string;
    pendingNote: string;
    venueName: string | null;
    address: string | null;
    mapUrl: string | null;
  };
  gifts: {
    pageEnabled: boolean;
    title: string;
    subtitle: string;
    alias?: string;
    aliasHolder?: string;
  };
}

/**
 * Edit this single object whenever you lock in the exact venue, Google Maps URL, or time.
 * Every section of the invitation adapts automatically.
 */
export const eventConfig: EventConfig = {
  babyName: "Gia",
  parents: "Julieta & Joaquín",
  heroTagline: "Te invitamos a celebrar la espera de nuestra beba",
  welcomeLetter: [
    "Falta poquito para conocer a Gia y tenemos muchas ganas de juntarnos un rato con la gente que más queremos antes de que llegue.",
    "Ya tenemos fecha: nos vemos el domingo 7 de febrero. Todavía estamos definiendo el lugar exacto, así que contanos si podemos contar con vos para calcular cuántos somos y mandarte la ubicación apenas la tengamos.",
  ],
  schedule: {
    tentativeLabel: "Primera semana de febrero",
    tentativeNote:
      "Reservate el día para compartir una tarde linda en familia y con amigos.",
    exactDate: "Domingo 7 de febrero",
    exactTime: null,
  },
  location: {
    pendingHeadline: "Lugar por confirmar",
    pendingNote:
      "Saber cuántos vamos a ser nos ayuda un montón a cerrar el espacio ideal. Dejanos tu WhatsApp al confirmar y además vas a tener el acceso directo a Google Maps acá mismo.",
    venueName: null,
    address: null,
    mapUrl: null,
  },
  gifts: {
    pageEnabled: true,
    title: "Lista de regalos sugeridos",
    subtitle:
      "El regalo no es para nada obligatorio: con que vengas a compartir ese domingo con nosotros ya estamos más que contentos. Si igual querías hacerle un mimo a Gia, podés elegir alguna idea de acá abajo y tacharla para que no se repitan los regalos.",
    alias: "",
    aliasHolder: "Julieta & Joaquín",
  },
};

export interface ResolvedEventDetails {
  isDateConfirmed: boolean;
  dateHeadline: string;
  dateNote: string;
  timeLabel: string | null;
  isLocationConfirmed: boolean;
  locationHeadline: string;
  locationNote: string;
  addressLabel: string | null;
  mapUrl: string | null;
}

export function resolveEventDetails(
  config: EventConfig = eventConfig
): ResolvedEventDetails {
  const isDateConfirmed = Boolean(config.schedule.exactDate);
  const isLocationConfirmed = Boolean(config.location.venueName);

  return {
    isDateConfirmed,
    dateHeadline: config.schedule.exactDate ?? config.schedule.tentativeLabel,
    dateNote: isDateConfirmed
      ? "Agendate este domingo para celebrar juntos la llegada de Gia."
      : config.schedule.tentativeNote,
    timeLabel: config.schedule.exactTime,
    isLocationConfirmed,
    locationHeadline:
      config.location.venueName ?? config.location.pendingHeadline,
    locationNote: isLocationConfirmed
      ? "Tocá el botón de abajo para abrir el recorrido directo en Google Maps."
      : config.location.pendingNote,
    addressLabel: config.location.address,
    mapUrl: config.location.mapUrl,
  };
}
