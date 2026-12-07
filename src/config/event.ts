export interface GalleryMediaItem {
  id: string;
  type: "image" | "video";
  /** Path inside public/, e.g. "/galeria/eco-1.jpg" or "/galeria/panza.mp4" */
  src: string;
  caption: string;
  /** Optional cover image for videos */
  poster?: string;
}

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
    rsvpDeadline: string;
  };
  location: {
    pendingHeadline: string;
    pendingNote: string;
    venueName: string | null;
    address: string | null;
    mapUrl: string | null;
  };
  gallery: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: GalleryMediaItem[];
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
 * Edit this single object whenever you lock in the exact venue, Google Maps URL, time, or gallery photos/videos.
 */
export const eventConfig: EventConfig = {
  babyName: "Gia",
  parents: "Julieta & Joaquín",
  heroTagline: "Te invitamos a celebrar la espera de nuestra beba",
  welcomeLetter: [
    "Falta poquito para conocer a Gia y tenemos muchas ganas de encontrarnos a celebrar con la gente que más queremos antes de que llegue.",
    "Nos vemos el domingo 7 de febrero para compartir una linda tarde juntos. Más abajo podés confirmarnos tu asistencia antes del domingo 24 de enero.",
  ],
  schedule: {
    tentativeLabel: "Primera semana de febrero",
    tentativeNote:
      "Reservate el día para compartir una tarde linda en familia y con amigos.",
    exactDate: "Domingo 7 de febrero",
    exactTime: null,
    rsvpDeadline: "Domingo 24 de enero",
  },
  location: {
    pendingHeadline: "Lugar por confirmar",
    pendingNote:
      "En estos días dejamos cargada acá mismo la dirección exacta con acceso directo a Google Maps, y también te la enviamos por WhatsApp.",
    venueName: null,
    address: null,
    mapUrl: null,
  },
  gallery: {
    enabled: true,
    title: "Pequeños adelantos de Gia",
    subtitle:
      "Algunas postales de esta espera mientras contamos los días para conocerla.",
    /**
     * Guardá tus fotos (.jpg/.webp/.png) o videos cortos (.mp4/.mov) en la carpeta public/galeria/
     * y descomentalos o sumalos acá abajo:
     */
    items: [
      // {
      //   id: "eco-1",
      //   type: "image",
      //   src: "/galeria/eco-1.jpg",
      //   caption: "Espiando a Gia en la eco",
      // },
      // {
      //   id: "panza-1",
      //   type: "video",
      //   src: "/galeria/pataditas.mp4",
      //   caption: "Haciéndose notar con sus pataditas",
      // },
    ],
  },
  gifts: {
    pageEnabled: true,
    title: "Lista de regalos sugeridos",
    subtitle:
      "El regalo no es para nada obligatorio: con que vengas a compartir ese domingo con nosotros ya estamos más que contentos. Si igual querías hacerle un mimo a Gia, podés elegir alguna idea de acá abajo y marcarla para que no se repitan los regalos.",
    alias: "",
    aliasHolder: "Julieta & Joaquín",
  },
};

export interface ResolvedEventDetails {
  isDateConfirmed: boolean;
  dateHeadline: string;
  dateNote: string;
  timeLabel: string | null;
  rsvpDeadline: string;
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
      ? `Confirmar asistencia antes del ${config.schedule.rsvpDeadline.toLowerCase()}.`
      : config.schedule.tentativeNote,
    timeLabel: config.schedule.exactTime,
    rsvpDeadline: config.schedule.rsvpDeadline,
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
