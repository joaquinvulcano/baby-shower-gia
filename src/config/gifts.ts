export interface GiftRegistryItem {
  id: string;
  category: string;
  title: string;
  note?: string;
  maxQuantity: number;
  claimedCount: number;
  claimed: boolean;
}

export interface StarterGiftSeed {
  id: string;
  category: string;
  title: string;
  note?: string;
  maxQuantity: number;
}

/**
 * Starter gift ideas for Gia.
 * Set maxQuantity > 1 for items where multiple guests can each bring one (e.g. diapers, bodies).
 */
export const starterGiftIdeas: StarterGiftSeed[] = [
  {
    id: "manta-algodon",
    category: "Descanso y textiles",
    title: "Mantita de algodón o muselina",
    note: "Tonos crema, rosita viejo o arena",
    maxQuantity: 1,
  },
  {
    id: "nidito-contencion",
    category: "Descanso y textiles",
    title: "Nidito de contención o cambiador portátil",
    note: "Para los primeros meses",
    maxQuantity: 1,
  },
  {
    id: "toallon-capucha",
    category: "Baño y cuidados",
    title: "Toallón de algodón con capucha",
    note: "Suavecito para después del baño",
    maxQuantity: 1,
  },
  {
    id: "set-higiene",
    category: "Baño y cuidados",
    title: "Set de cepillito suave, peine y alicate para bebé",
    note: "Cerdas naturales o silicona",
    maxQuantity: 1,
  },
  {
    id: "bodies-3-6",
    category: "Ropita",
    title: "Pack de bodies de algodón (talle 3 a 6 meses)",
    note: "Manga larga o corta para combinar",
    maxQuantity: 2,
  },
  {
    id: "enterito-abrigo",
    category: "Ropita",
    title: "Saquito tejido o enterito abrigado (otoño/invierno)",
    note: "Gia va a pasar su primer invierno de bebita",
    maxQuantity: 1,
  },
  {
    id: "gimnasio-madera",
    category: "Juego y paseo",
    title: "Gimnasio sensorial o alfombrita acolchada de piso",
    note: "Para estimularla boca abajo",
    maxQuantity: 1,
  },
  {
    id: "mochila-maternal",
    category: "Juego y paseo",
    title: "Organizador de cochecito o bolso cambiador",
    note: "Práctico para salir a pasear",
    maxQuantity: 1,
  },
  {
    id: "panales-m",
    category: "Siempre vienen bien",
    title: "Pañales talle P o M + óleo calcáreo",
    note: "Un clásico que nunca sobra (pueden elegirlo varias personas)",
    maxQuantity: 5,
  },
];
