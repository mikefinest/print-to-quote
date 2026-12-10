// CNC Engineering Materials & Finishing Presets
// Densities in lb/in^3, baseline raw bar/plate stock rates in USD/lb

export const MATERIALS = [
  {
    id: '6061-T6 Aluminum',
    label: '6061-T6 Aluminum',
    category: 'Aluminum',
    density: 0.0975,
    pricePerLb: 4.85,
    wasteFactor: 1.25, // saw kerf + chucking/facing stock allowance
    minPieceCost: 3.5,
  },
  {
    id: '7075-T6 Aluminum',
    label: '7075-T6 Aluminum',
    category: 'Aluminum',
    density: 0.1015,
    pricePerLb: 8.4,
    wasteFactor: 1.25,
    minPieceCost: 5.0,
  },
  {
    id: '304 Stainless Steel',
    label: '304 Stainless Steel',
    category: 'Stainless',
    density: 0.289,
    pricePerLb: 6.2,
    wasteFactor: 1.25,
    minPieceCost: 5.5,
  },
  {
    id: '316 Stainless Steel',
    label: '316 Stainless Steel',
    category: 'Stainless',
    density: 0.29,
    pricePerLb: 8.1,
    wasteFactor: 1.25,
    minPieceCost: 6.5,
  },
  {
    id: '1018 Cold Rolled Steel',
    label: '1018 Cold Rolled Steel',
    category: 'Steel',
    density: 0.284,
    pricePerLb: 2.75,
    wasteFactor: 1.25,
    minPieceCost: 3.0,
  },
  {
    id: '4140 Alloy Steel',
    label: '4140 Alloy Steel',
    category: 'Steel',
    density: 0.284,
    pricePerLb: 4.1,
    wasteFactor: 1.25,
    minPieceCost: 4.5,
  },
  {
    id: '360 Free-Machining Brass',
    label: '360 Free-Machining Brass',
    category: 'Brass / Copper',
    density: 0.307,
    pricePerLb: 9.8,
    wasteFactor: 1.25,
    minPieceCost: 6.0,
  },
  {
    id: 'Delrin (Acetal Homopolymer)',
    label: 'Delrin (Acetal Homopolymer)',
    category: 'Plastic',
    density: 0.051,
    pricePerLb: 9.5,
    wasteFactor: 1.2,
    minPieceCost: 3.0,
  },
  {
    id: 'Titanium Ti-6Al-4V (Grade 5)',
    label: 'Titanium Ti-6Al-4V (Grade 5)',
    category: 'Exotic',
    density: 0.16,
    pricePerLb: 42.0,
    wasteFactor: 1.3,
    minPieceCost: 18.0,
  },
];

export const FINISH_PRESETS = [
  { label: 'As Machined (Deburred)', perPart: 0, lotMin: 0 },
  { label: 'Clear Anodize Type II Class 1', perPart: 3.5, lotMin: 125 },
  { label: 'Black Anodize Type II Class 2', perPart: 4.0, lotMin: 135 },
  { label: 'Hardcoat Anodize Type III', perPart: 6.5, lotMin: 175 },
  { label: 'Bead Blast (Glass Bead)', perPart: 2.25, lotMin: 60 },
  { label: 'Passivate (ASTM A967)', perPart: 2.5, lotMin: 95 },
  { label: 'Black Oxide', perPart: 2.75, lotMin: 85 },
  { label: 'Electroless Nickel Plate', perPart: 7.0, lotMin: 185 },
  { label: 'Powder Coat', perPart: 5.5, lotMin: 150 },
];

export function findMaterial(materialName) {
  if (!materialName) return MATERIALS[0];
  const lower = materialName.toLowerCase();
  const exact = MATERIALS.find((m) => m.id.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('6061')) return MATERIALS[0];
  if (lower.includes('7075')) return MATERIALS[1];
  if (lower.includes('304')) return MATERIALS[2];
  if (lower.includes('316')) return MATERIALS[3];
  if (lower.includes('1018')) return MATERIALS[4];
  if (lower.includes('4140')) return MATERIALS[5];
  if (lower.includes('brass') || lower.includes('360')) return MATERIALS[6];
  if (lower.includes('delrin') || lower.includes('acetal') || lower.includes('pom')) return MATERIALS[7];
  if (lower.includes('titanium') || lower.includes('ti-6al') || lower.includes('6al-4v')) return MATERIALS[8];
  if (lower.includes('aluminum') || lower.includes('alum')) return MATERIALS[0];
  if (lower.includes('stainless')) return MATERIALS[2];
  if (lower.includes('steel')) return MATERIALS[4];
  return MATERIALS[0];
}

export function findFinishPreset(finishName) {
  if (!finishName) return FINISH_PRESETS[0];
  const lower = finishName.toLowerCase();
  const found = FINISH_PRESETS.find((f) => lower.includes(f.label.toLowerCase().split(' (')[0]));
  if (found) return found;
  if (lower.includes('hard') && lower.includes('anodiz')) return FINISH_PRESETS[3];
  if (lower.includes('black') && lower.includes('anodiz')) return FINISH_PRESETS[2];
  if (lower.includes('anodiz')) return FINISH_PRESETS[1];
  if (lower.includes('bead')) return FINISH_PRESETS[4];
  if (lower.includes('passiv')) return FINISH_PRESETS[5];
  if (lower.includes('oxide')) return FINISH_PRESETS[6];
  if (lower.includes('nickel')) return FINISH_PRESETS[7];
  if (lower.includes('powder')) return FINISH_PRESETS[8];
  return FINISH_PRESETS[0];
}
