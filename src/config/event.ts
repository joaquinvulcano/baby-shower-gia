export interface GiftItem {
  id: string;
  label: string;
  note?: string;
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
  };
  location: {
    pendingHeadline: string;
    pendingNote: string;
    venueName: string | null;
    address: string | null;
    mapUrl: string | null;
  };
  gifts: {
    enabled: boolean;
    title: string;
    note: string;
    alias?: string;
    aliasHolder?: string;
    wishlist: GiftItem[];
  };
}

/**
 * Edit this single object whenever you lock in the exact day, venue, or gift list.
 * Every section of the invitation adapts automatically.
 */
export const eventConfig: EventConfig = {
  babyName: "Gia",
  parents: "Julieta & Joaquín",
  heroTagline: "Te invitamos a celebrar la espera de nuestra beba",
  welcomeLetter: [
    "Falta poquito para conocer a Gia y tenemos muchas ganas de juntarnos un rato con la gente que más queremos antes de que llegue.",
    "Todavía estamos cerrando el día exacto y el lugar, pero queríamos avisarte con tiempo para que te reserves un huequito en la primera semana de febrero y nos vayas contando si podemos contar con vos.",
  ],
  schedule: {
    tentativeLabel: "Primera semana de febrero",
    tentativeNote:
      "Estamos definiendo qué día nos queda más lindo a todos; apenas esté cerrado lo actualizamos acá y te escribimos.",
    exactDate: null,
    exactTime: null,
  },
  location: {
    pendingHeadline: "Lugar por confirmar",
    pendingNote:
      "Saber cuántos vamos a ser nos ayuda un montón a elegir el espacio ideal. Dejanos tu WhatsApp al confirmar y te mandamos la ubicación apenas la tengamos.",
    venueName: null,
    address: null,
    mapUrl: null,
  },
  gifts: {
    enabled: false,
    title: "Si querés hacerle un mimo a Gia",
    note: "Tu compañía ese día es lo que más ilusión nos hace. Si además tenías ganas de regalarle algo, dejamos algunas ideas y nuestro alias.",
    alias: "",
    aliasHolder: "Julieta & Joaquín",
    wishlist: [],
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
      ? "Fecha confirmada para encontrarnos."
      : config.schedule.tentativeNote,
    timeLabel: config.schedule.exactTime,
    isLocationConfirmed,
    locationHeadline:
      config.location.venueName ?? config.location.pendingHeadline,
    locationNote: isLocationConfirmed
      ? "Te dejamos la dirección para llegar directo."
      : config.location.pendingNote,
    addressLabel: config.location.address,
    mapUrl: config.location.mapUrl,
  };
}
