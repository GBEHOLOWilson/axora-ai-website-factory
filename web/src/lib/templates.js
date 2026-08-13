// lib/templates.js
//
// Modèles de démarrage — des prompts pré-écrits par catégorie métier, pas des
// sites déjà générés (on ne pré-génère rien, ni ne prétend avoir une
// bibliothèque de sites existants : chaque clic lance une vraie génération
// via le pipeline habituel). Choisis pour être pertinents pour le contexte
// EPITNET Afrique (PME, commerces de proximité).

export const TEMPLATES = [
  {
    id: "salon-coiffure",
    icon: "content_cut",
    title: "Salon de coiffure",
    description: "Services, tarifs, prise de rendez-vous.",
    prompt: "Un site vitrine pour un salon de coiffure moderne, avec nos services, nos tarifs, et un moyen de nous contacter pour prendre rendez-vous.",
  },
  {
    id: "restaurant",
    icon: "restaurant",
    title: "Restaurant / Café",
    description: "Ambiance, menu, réservation.",
    prompt: "Un site vitrine chaleureux pour un restaurant, présentant notre ambiance, un aperçu du menu, et nos coordonnées pour réserver.",
  },
  {
    id: "boutique-cosmetiques",
    icon: "spa",
    title: "Boutique cosmétiques",
    description: "Catalogue produits, commande.",
    prompt: "Une boutique en ligne pour des cosmétiques naturels et bio, avec un catalogue de nos produits phares (nom, prix, description courte) et un moyen simple de commander.",
  },
  {
    id: "boutique-vetements",
    icon: "checkroom",
    title: "Boutique de vêtements",
    description: "Collections, catalogue, contact.",
    prompt: "Une boutique en ligne de vêtements, présentant nos collections avec un catalogue de quelques pièces phares (nom, prix, description) et nos coordonnées pour commander.",
  },
  {
    id: "agence-services",
    icon: "business_center",
    title: "Agence de services",
    description: "Expertise, offres, contact pro.",
    prompt: "Un site vitrine professionnel pour une agence de conseil, présentant notre expertise, nos offres de service, et un formulaire de contact.",
  },
  {
    id: "pressing",
    icon: "local_laundry_service",
    title: "Pressing",
    description: "Services, zone de collecte, contact.",
    prompt: "Un site vitrine pour un pressing avec service de collecte et livraison à domicile, présentant nos services, nos tarifs et nos coordonnées.",
  },
  {
    id: "epicerie",
    icon: "storefront",
    title: "Épicerie / Marché",
    description: "Catalogue produits frais, contact.",
    prompt: "Une épicerie de quartier en ligne, avec un catalogue de nos produits frais et locaux (nom, prix, description courte) et nos coordonnées pour commander.",
  },
  {
    id: "ecole-formation",
    icon: "school",
    title: "École / Formation",
    description: "Programmes, admissions, contact.",
    prompt: "Un site vitrine pour un centre de formation professionnelle, présentant nos programmes, nos modalités d'admission, et nos coordonnées.",
  },
];
