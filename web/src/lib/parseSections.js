// lib/parseSections.js
//
// Détecte les sections balisées data-section="..." dans le HTML généré (voir
// api/_lib/prompts.js, SECTION_RULES) pour construire la checklist de
// validation présentée à l'utilisateur.

export const SECTION_LABELS = {
  header: "En-tête / Navigation",
  hero: "Accueil (Hero)",
  about: "À propos",
  products: "Catalogue produits",
  services: "Services",
  contact: "Contact",
  footer: "Pied de page",
};

const CANONICAL_ORDER = ["header", "hero", "about", "products", "services", "contact", "footer"];

export function parseSections(html) {
  if (!html) return [];
  const found = new Set();
  const regex = /data-section="([a-z]+)"/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    found.add(match[1]);
  }
  return CANONICAL_ORDER.filter((id) => found.has(id)).map((id) => ({
    id,
    label: SECTION_LABELS[id] || id,
  }));
}
