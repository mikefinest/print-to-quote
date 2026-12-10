// Pure, deterministic CNC Quantity-Break Pricing Engine
// Strict rule: Setup minutes and Cycle minutes are ALWAYS human-entered estimator inputs.

import { findMaterial } from './materials.js';

/**
 * Parse a dimension string like `4.500" x 2.750" x 0.625"` or `4.5 x 2.75 x 0.625`
 * into numeric L, W, H in inches. Returns null if not parseable.
 */
export function parseStockDimensions(dimString) {
  if (!dimString || typeof dimString !== 'string') return null;
  const cleaned = dimString.replace(/["'”″]/g, '').replace(/×/g, 'x').trim();
  const matches = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:mm|in)?\s*[xX,]\s*(\d+(?:\.\d+)?)\s*(?:mm|in)?\s*[xX,]\s*(\d+(?:\.\d+)?)/);
  if (!matches) return null;
  let l = parseFloat(matches[1]);
  let w = parseFloat(matches[2]);
  let h = parseFloat(matches[3]);
  if ([l, w, h].some((v) => !Number.isFinite(v) || v <= 0)) return null;

  // Convert metric mm to inches if "mm" explicitly mentioned
  if (/\bmm\b/i.test(dimString)) {
    l /= 25.4;
    w /= 25.4;
    h /= 25.4;
  }
  return { lengthIn: l, widthIn: w, heightIn: h };
}

/**
 * Estimate raw billet material cost per piece from alloy & stock envelope.
 */
export function estimateRawMaterialCost(materialName, stockDimensionsStr) {
  const mat = findMaterial(materialName);
  const dims = parseStockDimensions(stockDimensionsStr);
  if (!dims) {
    return {
      weightLb: 0,
      rawCostPerPiece: round2(mat.minPieceCost * 1.5),
      materialSpec: mat,
      parsedDims: null,
    };
  }
  const volumeIn3 = dims.lengthIn * dims.widthIn * dims.heightIn * mat.wasteFactor;
  const weightLb = volumeIn3 * mat.density;
  const rawCost = Math.max(mat.minPieceCost, weightLb * mat.pricePerLb);
  return {
    weightLb: round3(weightLb),
    rawCostPerPiece: round2(rawCost),
    materialSpec: mat,
    parsedDims: dims,
  };
}

/**
 * Calculate pricing across all requested quantity breaks.
 *
 * @param {object} params
 * @param {number[]} params.quantities - e.g. [10, 50, 100]
 * @param {number} params.setupMinutes - estimator-entered total setup time in minutes
 * @param {number} params.cycleMinutes - estimator-entered per-part cycle time in minutes
 * @param {number} params.shopHourlyRate - $/hr machine + operator rate
 * @param {number} params.rawMaterialPerPiece - base material cost per piece before markup ($)
 * @param {number} params.materialMarkupPct - percentage markup on material (e.g. 25 for 25%)
 * @param {number} params.finishPerPiece - outside finishing cost per piece ($)
 * @param {number} params.finishLotMin - outside finishing minimum lot charge ($)
 */
export function calculateQuantityBreaks({
  quantities = [10, 50, 100],
  setupMinutes = 0,
  cycleMinutes = 0,
  shopHourlyRate = 95,
  rawMaterialPerPiece = 0,
  materialMarkupPct = 25,
  finishPerPiece = 0,
  finishLotMin = 0,
}) {
  const cleanQtys = [...new Set(
    quantities
      .map((q) => Math.max(1, Math.round(Number(q) || 0)))
      .filter((q) => Number.isFinite(q) && q > 0)
  )].sort((a, b) => a - b);

  const safeSetup = Math.max(0, Number(setupMinutes) || 0);
  const safeCycle = Math.max(0, Number(cycleMinutes) || 0);
  const safeRate = Math.max(0, Number(shopHourlyRate) || 0);
  const safeMatRaw = Math.max(0, Number(rawMaterialPerPiece) || 0);
  const safeMarkup = Math.max(0, Number(materialMarkupPct) || 0);
  const safeFinishPc = Math.max(0, Number(finishPerPiece) || 0);
  const safeFinishLot = Math.max(0, Number(finishLotMin) || 0);

  const setupTotalCost = (safeSetup / 60) * safeRate;
  const machiningPerPiece = (safeCycle / 60) * safeRate;
  const materialMarkedUpPerPiece = safeMatRaw * (1 + safeMarkup / 100);

  const rows = cleanQtys.map((qty) => {
    const setupPerPiece = setupTotalCost / qty;
    const finishTotal =
      safeFinishPc > 0 || safeFinishLot > 0
        ? Math.max(safeFinishPc * qty, safeFinishLot)
        : 0;
    const finishAmortizedPerPiece = finishTotal / qty;

    const unitPriceExact =
      setupPerPiece +
      machiningPerPiece +
      materialMarkedUpPerPiece +
      finishAmortizedPerPiece;

    const unitPrice = round2(unitPriceExact);
    const extendedTotal = round2(unitPrice * qty);
    const totalMachineHours = round2((safeSetup + safeCycle * qty) / 60);

    return {
      qty,
      setupTotalCost: round2(setupTotalCost),
      setupPerPiece: round2(setupPerPiece),
      machiningPerPiece: round2(machiningPerPiece),
      materialPerPiece: round2(materialMarkedUpPerPiece),
      finishPerPiece: round2(finishAmortizedPerPiece),
      finishTotal: round2(finishTotal),
      unitPrice,
      extendedTotal,
      totalMachineHours,
      savingsPct: 0,
    };
  });

  if (rows.length > 0 && rows[0].unitPrice > 0) {
    const baseUnit = rows[0].unitPrice;
    for (const row of rows) {
      row.savingsPct = Math.max(0, Math.round(((baseUnit - row.unitPrice) / baseUnit) * 100));
    }
  }

  return {
    setupTotalCost: round2(setupTotalCost),
    machiningPerPiece: round2(machiningPerPiece),
    materialMarkedUpPerPiece: round2(materialMarkedUpPerPiece),
    rows,
  };
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function round3(n) {
  return Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
}

export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}
