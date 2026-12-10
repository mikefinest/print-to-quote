// LocalStorage persistence for Shop Settings, AI Provider Key (BYOK), and Quote History

const SETTINGS_KEY = 'ptq_shop_settings_v1';
const AI_KEY_STORAGE = 'ptq_ai_config_v1';
const HISTORY_KEY = 'ptq_quote_history_v1';

export const DEFAULT_SHOP_SETTINGS = {
  shopName: 'Precision CNC Works LLC',
  contactName: 'Mike Reynolds — Shop Estimator',
  shopEmail: 'quotes@precisioncncworks.com',
  shopPhone: '(616) 555-0194',
  shopLocation: 'Grand Rapids, MI',
  shopHourlyRate: 95,
  materialMarkupPct: 25,
  defaultLeadTime: '7–10 Business Days',
  quoteValidDays: 30,
  termsNote: 'Net 30 upon approved credit. Pricing subject to final print review. Material certs available upon request.',
};

const SEED_QUOTES = [
  {
    id: 'QT-2026-1041',
    createdAt: '2026-12-08T15:20:00.000Z',
    customerName: 'Midwest Automation Inc.',
    partName: '6061-T6 Motor Standoff Block',
    partNumber: 'MTR-6061-088',
    revision: 'B',
    material: '6061-T6 Aluminum',
    stockDimensions: '3.250" x 2.000" x 1.000"',
    tolerances: '±0.005" general | ±0.001" dowel holes',
    surfaceFinish: '63 Ra',
    finish: 'Black Anodize Type II Class 2',
    notes: '4x #10-32 UNF-2B; 2x Ø0.2502 dowel slip fit.',
    quantities: [10, 50, 100],
    setupMinutes: 40,
    cycleMinutes: 9.5,
    rawMaterialPerPiece: 5.2,
    finishPerPiece: 4.0,
    finishLotMin: 135,
    shopHourlyRate: 95,
    materialMarkupPct: 25,
    leadTime: '7–10 Business Days',
    quoteValidDays: 30,
    pricingSummary: [
      { qty: 10, unitPrice: 41.38, extendedTotal: 413.8 },
      { qty: 50, unitPrice: 26.81, extendedTotal: 1340.5 },
      { qty: 100, unitPrice: 26.18, extendedTotal: 2618.0 },
    ],
  },
  {
    id: 'QT-2026-1042',
    createdAt: '2026-12-10T18:05:00.000Z',
    customerName: 'Great Lakes MedTech',
    partName: '316 Stainless Manifold Cap',
    partNumber: 'MNF-316-019',
    revision: 'A',
    material: '316 Stainless Steel',
    stockDimensions: '2.000" x 2.000" x 1.250"',
    tolerances: '±0.002" seal face',
    surfaceFinish: '32 Ra',
    finish: 'Passivate (ASTM A967)',
    notes: 'Passivate ASTM A967; laser mark part # and rev.',
    quantities: [10, 50, 100],
    setupMinutes: 60,
    cycleMinutes: 16,
    rawMaterialPerPiece: 14.7,
    finishPerPiece: 2.5,
    finishLotMin: 95,
    shopHourlyRate: 95,
    materialMarkupPct: 25,
    leadTime: '10–12 Business Days',
    quoteValidDays: 30,
    pricingSummary: [
      { qty: 10, unitPrice: 62.71, extendedTotal: 627.1 },
      { qty: 50, unitPrice: 48.11, extendedTotal: 2405.5 },
      { qty: 100, unitPrice: 47.16, extendedTotal: 4716.0 },
    ],
  },
];

export function loadShopSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SHOP_SETTINGS };
    return { ...DEFAULT_SHOP_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SHOP_SETTINGS };
  }
}

export function saveShopSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota issues
  }
}

export function loadAiConfig() {
  try {
    const raw = localStorage.getItem(AI_KEY_STORAGE);
    if (!raw) return { provider: 'openai', apiKey: '' };
    return { provider: 'openai', apiKey: '', ...JSON.parse(raw) };
  } catch {
    return { provider: 'openai', apiKey: '' };
  }
}

export function saveAiConfig(config) {
  try {
    localStorage.setItem(AI_KEY_STORAGE, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadQuoteHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(SEED_QUOTES));
      return [...SEED_QUOTES];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_QUOTES];
  } catch {
    return [...SEED_QUOTES];
  }
}

export function saveQuoteToHistory(quoteRecord) {
  const history = loadQuoteHistory();
  const idx = history.findIndex((q) => q.id === quoteRecord.id);
  if (idx >= 0) {
    history[idx] = quoteRecord;
  } else {
    history.unshift(quoteRecord);
  }
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore
  }
  return history;
}

export function deleteQuoteFromHistory(quoteId) {
  const history = loadQuoteHistory().filter((q) => q.id !== quoteId);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore
  }
  return history;
}

export function generateNextQuoteId() {
  const history = loadQuoteHistory();
  const year = new Date().getFullYear();
  let maxNum = 1042;
  for (const q of history) {
    const m = String(q.id || '').match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return `QT-${year}-${maxNum + 1}`;
}
