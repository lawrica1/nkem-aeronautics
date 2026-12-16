export const CATALOG_SECTORS = [
  { id: "agricultural", label: "Agricultural Operations" },
  { id: "wildlife", label: "Wildlife & Surveillance" },
  { id: "mining", label: "Mining" },
  { id: "evtol", label: "eVTOL" },
];

// FPV store (/fpv) categories, in shop order. Stored as Product.type on sector "fpv" products.
export const FPV_CATEGORIES = [
  "Ready-to-fly drones",
  "Frames",
  "Motors",
  "Flight controllers & ESCs",
  "Cameras & video",
  "Goggles",
  "Radios & receivers",
  "Batteries & chargers",
  "Propellers & spares",
];

export const PLATFORM_SECTORS = CATALOG_SECTORS.filter((sector) => sector.id !== "evtol");

// Product specs are stored either as [[label, value]] pairs (order-preserving) or as a plain object.
export function specEntries(specs) {
  if (!specs) return [];
  return Array.isArray(specs) ? specs : Object.entries(specs);
}
