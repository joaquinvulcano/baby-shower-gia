-- Migration 0001: Initialize gifts and RSVPs tables for Gia's Baby Shower

CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT,
  max_quantity INTEGER NOT NULL DEFAULT 1 CHECK (max_quantity >= 1),
  claimed_count INTEGER NOT NULL DEFAULT 0 CHECK (claimed_count >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gifts_sort ON gifts (sort_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS rsvps (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  attendance TEXT NOT NULL CHECK (attendance IN ('yes', 'tentative')),
  guests_count INTEGER NOT NULL DEFAULT 1 CHECK (guests_count >= 1 AND guests_count <= 10),
  whatsapp TEXT NOT NULL,
  dietary_notes TEXT NOT NULL DEFAULT '',
  message_for_gia TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_rsvps_created_at ON rsvps (created_at DESC);

INSERT OR IGNORE INTO gifts (id, category, title, note, max_quantity, claimed_count, sort_order) VALUES
  ('manta-algodon', 'Descanso y textiles', 'Mantita de algodón o muselina', 'Tonos crema, rosita viejo o arena', 1, 0, 10),
  ('nidito-contencion', 'Descanso y textiles', 'Nidito de contención o cambiador portátil', 'Para los primeros meses', 1, 0, 20),
  ('toallon-capucha', 'Baño y cuidados', 'Toallón de algodón con capucha', 'Suavecito para después del baño', 1, 0, 30),
  ('set-higiene', 'Baño y cuidados', 'Set de cepillito suave, peine y alicate para bebé', 'Cerdas naturales o silicona', 1, 0, 40),
  ('bodies-3-6', 'Ropita', 'Pack de bodies de algodón (talle 3 a 6 meses)', 'Manga larga o corta para combinar', 2, 0, 50),
  ('enterito-abrigo', 'Ropita', 'Saquito tejido o enterito abrigado (otoño/invierno)', 'Gia va a pasar su primer invierno de bebita', 1, 0, 60),
  ('gimnasio-madera', 'Juego y paseo', 'Gimnasio sensorial o alfombrita acolchada de piso', 'Para estimularla boca abajo', 1, 0, 70),
  ('mochila-maternal', 'Juego y paseo', 'Organizador de cochecito o bolso cambiador', 'Práctico para salir a pasear', 1, 0, 80),
  ('panales-m', 'Siempre vienen bien', 'Pañales talle P o M + óleo calcáreo', 'Un clásico que nunca sobra', 5, 0, 90),
  ('chupete', 'Accesorios', 'Chupete ergonómico', 'Rosita', 1, 0, 100);
