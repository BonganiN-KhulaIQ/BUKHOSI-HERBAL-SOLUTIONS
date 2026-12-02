/**
 * BUKHOSI catalog, transcribed from the owner's catalog PDF (2 December 2026).
 * Descriptions are deliberately neutral: no health-benefit claims, no
 * "organic" (no certificate), no "100% KHANYI" (owner: ignore). Wording
 * changes need owner approval and, for claims, legal sign-off.
 * Prices are whole rand (Medusa stores major units). Not supplied and
 * therefore NOT invented: ingredients, weights, stock, delivery costs.
 */
export type CatalogProduct = {
  handle: string;
  title: string;
  category: string;
  priceZar: number;
  description: string;
  size: string;
  image?: string; // file name in apps/backend/assets/catalog
  status: "published" | "draft";
};

export const CATEGORIES = [
  "Herbal Teas",
  "Plant Powders",
  "Beauty & Body",
  "Bloom Juices",
  "Natural Extras",
];

export const CATALOG: CatalogProduct[] = [
  { handle: "dandelion-root-tea", title: "Dandelion Root Tea", category: "Herbal Teas", priceZar: 180, size: "Standard", image: "dandelion-root-tea.jpg", status: "published", description: "A traditional herbal tea made from dandelion root." },
  { handle: "hibiscus-tea", title: "Hibiscus Tea", category: "Herbal Teas", priceZar: 100, size: "Standard", image: "hibiscus-tea.jpg", status: "published", description: "Tart, ruby-red dried hibiscus, delicious hot or over ice." },
  { handle: "soursop-leaf", title: "Soursop Leaf", category: "Herbal Teas", priceZar: 120, size: "Standard", image: "soursop-leaf.jpg", status: "published", description: "Dried soursop leaf for a mellow herbal tea. Add one teaspoon to hot water, stir and drink." },
  { handle: "moringa-powder", title: "Moringa Powder", category: "Plant Powders", priceZar: 100, size: "Standard", image: "moringa-powder.jpg", status: "published", description: "Fine green moringa leaf powder. Stir into smoothies, porridge or water." },
  { handle: "ashwagandha-powder", title: "Ashwagandha Powder", category: "Plant Powders", priceZar: 100, size: "Standard", image: "ashwagandha-powder.jpg", status: "published", description: "Ashwagandha, a popular Ayurvedic herb, as a fine powder." },
  { handle: "cats-claw", title: "Cat's Claw", category: "Plant Powders", priceZar: 180, size: "Standard", image: "cats-claw.jpg", status: "published", description: "Cat's Claw plant powder." },
  { handle: "marine-collagen-powder", title: "Marine Collagen Powder", category: "Beauty & Body", priceZar: 180, size: "Standard", image: "marine-collagen-powder.jpg", status: "published", description: "Marine collagen powder, taken one scoop at a time." },
  { handle: "natural-carrot-oil", title: "Natural Carrot Oil", category: "Beauty & Body", priceZar: 60, size: "Standard", image: "natural-carrot-oil.jpg", status: "published", description: "Natural carrot oil for hair, face and body." },
  // Name, description and photo not yet confirmed by the owner: kept as draft.
  { handle: "skin-soap", title: "Skin Soap", category: "Beauty & Body", priceZar: 80, size: "Standard", status: "draft", description: "Skin soap. Name and description to be confirmed." },
  { handle: "lady-bloom-juice", title: "Lady Bloom Juice", category: "Bloom Juices", priceZar: 180, size: "500 ml", image: "lady-bloom-juice.jpg", status: "published", description: "A hibiscus-based herbal blend. 500 ml bottle." },
  { handle: "king-bloom-juice", title: "King Bloom Juice", category: "Bloom Juices", priceZar: 180, size: "500 ml", image: "king-bloom-juice.jpg", status: "published", description: "A traditional herbal blend. 500 ml bottle." },
  { handle: "activated-charcoal", title: "Activated Charcoal", category: "Natural Extras", priceZar: 100, size: "Standard", image: "activated-charcoal.jpg", status: "published", description: "Activated charcoal in a screw-top tub." },
];
// Two further catalog slots (R140, R180) have no product name yet and are not created.
