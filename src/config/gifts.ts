export interface GiftRegistryItem {
  id: string;
  category: string;
  title: string;
  note?: string;
  claimed: boolean;
}

/**
 * Starter gift ideas for Gia.
 * Once connected to Google Sheets, the "Regalos" tab is seeded automatically with these
 * and you can freely add, edit, or delete rows directly inside Google Sheets!
 */
export const starterGiftIdeas: Omit<GiftRegistryItem, "claimed">[] = [
  {
    id: "manta-algodon",
    category: "Descanso y textiles",
    title: "Mantita de algodón o muselina",
    note: "Tonos crema, rosita viejo o arena",
  },
  {
    id: "nidito-contencion",
    category: "Descanso y textiles",
    title: "Nidito de contención o cambiador portátil",
    note: "Para los primeros meses",
  },
  {
    id: "toallon-capucha",
    category: "Baño y cuidados",
    title: "Toallón de algodón con capucha",
    note: "Suavecito para después del baño",
  },
  {
    id: "set-higiene",
    category: "Baño y cuidados",
    title: "Set de cepillito suave, peine y alicate para bebé",
    note: "Cerdas naturales o silicona",
  },
  {
    id: "bodies-3-6",
    category: "Ropita",
    title: "Pack de bodies de algodón (talle 3 a 6 meses)",
    note: "Manga larga o corta para combinar",
  },
  {
    id: "enterito-abrigo",
    category: "Ropita",
    title: "Saquito tejido o enterito abrigado (otoño/invierno)",
    note: "Gia va a pasar su primer invierno de bebita",
  },
  {
    id: "gimnasio-madera",
    category: "Juego y paseo",
    title: "Gimnasio sensorial o alfombrita acolchada de piso",
    note: "Para estimularla boca abajo",
  },
  {
    id: "mochila-maternal",
    category: "Juego y paseo",
    title: "Organizador de cochecito o bolso cambiador",
    note: "Práctico para salir a pasear",
  },
  {
    id: "panales-m",
    category: "Siempre vienen bien",
    title: "Pañales talle P o M + óleo calcáreo",
    note: "Un clásico que nunca sobra",
  },
];
