// Print-to-Quote — Interactive App Controller

import { MATERIALS, FINISH_PRESETS, findFinishPreset } from './materials.js';
import { SAMPLE_DRAWINGS } from './samples.js';
import {
  estimateRawMaterialCost,
  calculateQuantityBreaks,
  formatCurrency,
} from './pricing.js';
import { extractBlueprintFromFile } from './extractor.js';
import {
  loadShopSettings,
  saveShopSettings,
  loadAiConfig,
  saveAiConfig,
  loadQuoteHistory,
  saveQuoteToHistory,
  deleteQuoteFromHistory,
  generateNextQuoteId,
} from './storage.js';
import { exportQuotePDF } from './pdfExport.js';

// Configure PDF.js worker once loaded
window.addEventListener('DOMContentLoaded', () => {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
});

// Application State
const state = {
  currentStep: 1,
  maxUnlockedStep: 1,
  shopSettings: loadShopSettings(),
  aiConfig: loadAiConfig(),
  history: loadQuoteHistory(),
  blueprint: {
    fileName: '',
    sourceLabel: '',
    svg: '',
    previewDataUrl: '',
    warning: '',
  },
  quote: {
    id: generateNextQuoteId(),
    partName: '',
    partNumber: '',
    revision: '',
    customerName: '',
    material: MATERIALS[0].id,
    stockDimensions: '',
    tolerances: '',
    surfaceFinish: '',
    finish: FINISH_PRESETS[0].label,
    notes: '',
    quantities: [10, 50, 100],
    // Strict rule: setupMinutes & cycleMinutes start BLANK — NEVER guessed by AI
    setupMinutes: '',
    cycleMinutes: '',
    rawMaterialPerPiece: 0,
    finishPerPiece: 0,
    finishLotMin: 0,
    leadTime: '',
    quoteValidDays: 30,
  },
};

state.quote.leadTime = state.shopSettings.defaultLeadTime;
state.quote.quoteValidDays = state.shopSettings.quoteValidDays;

// DOM Helpers
const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

// ==================== INITIALIZATION ====================
function init() {
  populateDropdowns();
  renderSampleChips();
  syncHeaderIndicators();
  bindStep1Events();
  bindStep2Events();
  bindStep3Events();
  bindHeaderAndModalEvents();
  renderHistoryLists();
}

function populateDropdowns() {
  const matSelect = $('specMaterial');
  matSelect.innerHTML = MATERIALS.map(
    (m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`
  ).join('');

  const finSelect = $('specFinish');
  finSelect.innerHTML = FINISH_PRESETS.map(
    (f) => `<option value="${escapeHtml(f.label)}">${escapeHtml(f.label)}</option>`
  ).join('');
}

function renderSampleChips() {
  const container = $('sampleChips');
  container.innerHTML = SAMPLE_DRAWINGS.slice(1)
    .map(
      (s) =>
        `<button type="button" class="sample-chip" data-sample-id="${s.id}">${escapeHtml(s.shortTitle)}</button>`
    )
    .join('');

  container.querySelectorAll('.sample-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = SAMPLE_DRAWINGS.find((s) => s.id === btn.dataset.sampleId);
      if (sample) loadSampleDrawing(sample);
    });
  });
}

function syncHeaderIndicators() {
  $('historyCountBadge').textContent = String(state.history.length);
  const dot = $('aiStatusDot');
  if (state.aiConfig.apiKey && state.aiConfig.apiKey.trim()) {
    dot.classList.add('connected');
    dot.title = `AI Vision Connected (${state.aiConfig.provider.toUpperCase()})`;
  } else {
    dot.classList.remove('connected');
    dot.title = 'Local Parser Active — Click to add optional AI key';
  }
}

// ==================== NAVIGATION / STEPPER ====================
function goToStep(stepNum) {
  state.currentStep = stepNum;
  if (stepNum > state.maxUnlockedStep) {
    state.maxUnlockedStep = stepNum;
  }

  [1, 2, 3].forEach((n) => {
    const view = $(`stepView${n}`);
    const pill = $(`navStep${n}`);
    view.classList.toggle('active', n === stepNum);
    pill.classList.toggle('active', n === stepNum);
    pill.classList.toggle('completed', n < stepNum);
    pill.disabled = n > state.maxUnlockedStep;
  });

  if (stepNum === 2) {
    renderStep2UI();
  } else if (stepNum === 3) {
    renderStep3UI();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== STEP 1: UPLOAD & SAMPLE LOADER ====================
function bindStep1Events() {
  const dropzone = $('dropzone');
  const fileInput = $('fileInput');

  $('browseFileBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  $('trySampleMainBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    loadSampleDrawing(SAMPLE_DRAWINGS[0]);
  });

  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    fileInput.click();
  });

  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleUploadedFile(file);
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) handleUploadedFile(file);
    fileInput.value = '';
  });
}

function showScanOverlay(title, sub) {
  $('scanStatusTitle').textContent = title;
  $('scanStatusSub').textContent = sub;
  $('scanOverlay').classList.remove('hidden');
}

function hideScanOverlay() {
  $('scanOverlay').classList.add('hidden');
}

async function loadSampleDrawing(sample) {
  showScanOverlay(
    `Reading ${sample.extracted.partNumber}…`,
    'Extracting printed material, tolerances, finish & callouts'
  );
  await new Promise((r) => setTimeout(r, 580));

  state.blueprint = {
    fileName: sample.fileName,
    sourceLabel: 'Instant Sample Blueprint',
    svg: sample.svg,
    previewDataUrl: '',
    warning: '',
  };

  applyExtractedSpecsToQuote(sample.extracted);
  hideScanOverlay();
  state.maxUnlockedStep = 2;
  goToStep(2);
  showToast(`Loaded ${sample.extracted.partName} — enter setup & cycle times to price.`);
  setTimeout(() => $('inputSetupMinutes').focus(), 220);
}

async function handleUploadedFile(file) {
  const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
  const isAllowed =
    validTypes.includes(file.type) || /\.(pdf|png|jpe?g|webp)$/i.test(file.name);
  if (!isAllowed) {
    showToast('Please upload a PDF, PNG, JPG, or WEBP blueprint.');
    return;
  }

  const hasAi = Boolean(state.aiConfig.apiKey && state.aiConfig.apiKey.trim());
  showScanOverlay(
    hasAi ? `Analyzing Print with ${state.aiConfig.provider.toUpperCase()} Vision…` : 'Rendering & Reading Blueprint…',
    'Extracting printed title block, alloy, tolerances & finish (never guessing times)'
  );

  try {
    const result = await extractBlueprintFromFile(file, state.aiConfig);
    state.blueprint = {
      fileName: result.fileName,
      sourceLabel: result.sourceLabel,
      svg: '',
      previewDataUrl: result.previewDataUrl,
      warning: result.warning || '',
    };
    applyExtractedSpecsToQuote(result.extracted);
    hideScanOverlay();
    state.maxUnlockedStep = 2;
    goToStep(2);
    showToast(`Blueprint ready (${result.sourceLabel}). Enter setup & cycle minutes.`);
    setTimeout(() => $('inputSetupMinutes').focus(), 220);
  } catch (err) {
    hideScanOverlay();
    showToast(err.message || 'Could not parse file. Try another PDF or sample drawing.');
  }
}

function applyExtractedSpecsToQuote(specs) {
  const matEst = estimateRawMaterialCost(specs.material, specs.stockDimensions);
  const finPreset = findFinishPreset(specs.finish);

  state.quote = {
    id: generateNextQuoteId(),
    partName: specs.partName || '',
    partNumber: specs.partNumber || '',
    revision: specs.revision || '',
    customerName: specs.customerName || '',
    material: matEst.materialSpec.id,
    stockDimensions: specs.stockDimensions || '',
    tolerances: specs.tolerances || '',
    surfaceFinish: specs.surfaceFinish || '',
    finish: finPreset.label,
    notes: specs.notes || '',
    quantities: Array.isArray(specs.quantities) && specs.quantities.length ? [...specs.quantities] : [10, 50, 100],
    // STRICT RULE: Always blank on new blueprint extraction — NEVER guessed by AI!
    setupMinutes: '',
    cycleMinutes: '',
    rawMaterialPerPiece: matEst.rawCostPerPiece,
    finishPerPiece: finPreset.perPart,
    finishLotMin: finPreset.lotMin,
    leadTime: state.shopSettings.defaultLeadTime,
    quoteValidDays: state.shopSettings.quoteValidDays,
  };
}

// ==================== STEP 2: REVIEW & ESTIMATOR TIMES ====================
function bindStep2Events() {
  $('backToStep1Btn').addEventListener('click', () => goToStep(1));

  $('zoomBlueprintBtn').addEventListener('click', () => {
    $('modalBlueprintTitle').textContent = state.blueprint.fileName || 'Blueprint Inspector';
    const body = $('modalBlueprintBody');
    if (state.blueprint.svg) {
      body.innerHTML = state.blueprint.svg;
    } else if (state.blueprint.previewDataUrl) {
      body.innerHTML = `<img src="${state.blueprint.previewDataUrl}" alt="Uploaded customer blueprint" />`;
    } else {
      body.innerHTML = `<div style="color:#94a3b8;padding:40px;text-align:center;">No blueprint image attached to this saved quote.</div>`;
    }
    openModal('blueprintModal');
  });

  // Editable Spec Fields
  const textBindings = [
    ['specPartName', 'partName'],
    ['specPartNumber', 'partNumber'],
    ['specRevision', 'revision'],
    ['specCustomer', 'customerName'],
    ['specTolerances', 'tolerances'],
    ['specSurface', 'surfaceFinish'],
    ['specNotes', 'notes'],
  ];
  textBindings.forEach(([id, key]) => {
    $(id).addEventListener('input', (e) => {
      state.quote[key] = e.target.value;
    });
  });

  // Material & Envelope auto-recompute raw billet cost
  const recomputeMaterial = () => {
    state.quote.material = $('specMaterial').value;
    state.quote.stockDimensions = $('specDimensions').value;
    const est = estimateRawMaterialCost(state.quote.material, state.quote.stockDimensions);
    state.quote.rawMaterialPerPiece = est.rawCostPerPiece;
    $('specRawMatCost').value = est.rawCostPerPiece;
    updateMaterialWeightHint(est.weightLb);
    updateLivePreview(true);
  };
  $('specMaterial').addEventListener('change', recomputeMaterial);
  $('specDimensions').addEventListener('input', recomputeMaterial);

  // Manual Material Cost Override
  $('specRawMatCost').addEventListener('input', (e) => {
    state.quote.rawMaterialPerPiece = Math.max(0, parseFloat(e.target.value) || 0);
    updateLivePreview(true);
  });

  // Finish Preset Selection
  $('specFinish').addEventListener('change', (e) => {
    const preset = findFinishPreset(e.target.value);
    state.quote.finish = preset.label;
    state.quote.finishPerPiece = preset.perPart;
    state.quote.finishLotMin = preset.lotMin;
    $('specFinishPerPc').value = preset.perPart;
    $('specFinishLotMin').value = preset.lotMin;
    updateLivePreview(true);
  });

  $('specFinishPerPc').addEventListener('input', (e) => {
    state.quote.finishPerPiece = Math.max(0, parseFloat(e.target.value) || 0);
    updateLivePreview(true);
  });

  $('specFinishLotMin').addEventListener('input', (e) => {
    state.quote.finishLotMin = Math.max(0, parseFloat(e.target.value) || 0);
    updateLivePreview(true);
  });

  // Quantity Break Inputs
  ['qtyBreak1', 'qtyBreak2', 'qtyBreak3', 'qtyBreak4'].forEach((id) => {
    $(id).addEventListener('input', () => {
      const qtys = ['qtyBreak1', 'qtyBreak2', 'qtyBreak3', 'qtyBreak4']
        .map((qid) => parseInt($(qid).value, 10))
        .filter((v) => Number.isFinite(v) && v > 0);
      state.quote.quantities = qtys.length ? qtys : [10, 50, 100];
      updateLivePreview(true);
    });
  });

  // Estimator Setup & Cycle Minutes (live updates on every keystroke)
  $('inputSetupMinutes').addEventListener('input', (e) => {
    state.quote.setupMinutes = e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value));
    updateLivePreview(true);
  });

  $('inputCycleMinutes').addEventListener('input', (e) => {
    state.quote.cycleMinutes = e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value));
    updateLivePreview(true);
  });

  // Quick -/+ Stepper Adjust Buttons for Setup & Cycle Minutes
  document.querySelectorAll('.step-adj').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = $(btn.dataset.target);
      const delta = parseFloat(btn.dataset.delta);
      const current = parseFloat(target.value) || 0;
      const next = Math.max(0, Math.round((current + delta) * 10) / 10);
      target.value = next;
      target.dispatchEvent(new Event('input'));
    });
  });

  // Inline Shop Rate & Markup sync
  $('step2ShopRate').addEventListener('input', (e) => {
    const val = Math.max(1, parseFloat(e.target.value) || 0);
    state.shopSettings.shopHourlyRate = val;
    saveShopSettings(state.shopSettings);
    updateLivePreview(true);
  });

  $('step2MatMarkup').addEventListener('input', (e) => {
    const val = Math.max(0, parseFloat(e.target.value) || 0);
    state.shopSettings.materialMarkupPct = val;
    saveShopSettings(state.shopSettings);
    updateLivePreview(true);
  });

  $('goToStep3Btn').addEventListener('click', () => {
    if (!hasValidEstimatorTimes()) {
      showToast('Enter Setup Minutes and Cycle Minutes first.');
      $('inputSetupMinutes').focus();
      return;
    }
    state.maxUnlockedStep = 3;
    goToStep(3);
  });
}

function renderStep2UI() {
  $('extractionSourceBadge').textContent = state.blueprint.sourceLabel || 'Saved Quote';
  $('blueprintFileName').textContent = state.blueprint.fileName || `${state.quote.partNumber || 'Quote'} Specs`;

  const warn = $('extractionWarning');
  if (state.blueprint.warning) {
    warn.textContent = `AI note: ${state.blueprint.warning} — Switched cleanly to local parser.`;
    warn.classList.remove('hidden');
  } else {
    warn.classList.add('hidden');
  }

  const stage = $('blueprintPreviewContainer');
  if (state.blueprint.svg) {
    stage.innerHTML = state.blueprint.svg;
  } else if (state.blueprint.previewDataUrl) {
    stage.innerHTML = `<img src="${state.blueprint.previewDataUrl}" alt="Blueprint preview" />`;
  } else {
    stage.innerHTML = `<div style="padding:44px 20px;color:#93c5fd;text-align:center;font-family:JetBrains Mono,monospace;font-size:0.86rem;">Saved quote reloaded — upload a new print anytime to attach a preview.</div>`;
  }

  // Fill editable fields
  const q = state.quote;
  $('specPartName').value = q.partName;
  $('specPartNumber').value = q.partNumber;
  $('specRevision').value = q.revision;
  $('specCustomer').value = q.customerName;
  $('specMaterial').value = q.material;
  $('specDimensions').value = q.stockDimensions;
  $('specTolerances').value = q.tolerances;
  $('specSurface').value = q.surfaceFinish;
  $('specFinish').value = q.finish;
  $('specNotes').value = q.notes;
  $('specRawMatCost').value = q.rawMaterialPerPiece;
  $('specFinishPerPc').value = q.finishPerPiece;
  $('specFinishLotMin').value = q.finishLotMin;

  const est = estimateRawMaterialCost(q.material, q.stockDimensions);
  updateMaterialWeightHint(est.weightLb);

  ['qtyBreak1', 'qtyBreak2', 'qtyBreak3', 'qtyBreak4'].forEach((id, i) => {
    $(id).value = q.quantities[i] || '';
  });

  $('inputSetupMinutes').value = q.setupMinutes === '' ? '' : q.setupMinutes;
  $('inputCycleMinutes').value = q.cycleMinutes === '' ? '' : q.cycleMinutes;
  $('step2ShopRate').value = state.shopSettings.shopHourlyRate;
  $('step2MatMarkup').value = state.shopSettings.materialMarkupPct;

  updateLivePreview(false);
}

function updateMaterialWeightHint(weightLb) {
  const hint = $('materialWeightHint');
  hint.textContent = weightLb > 0 ? `(${weightLb} lb)` : '';
}

function hasValidEstimatorTimes() {
  const s = parseFloat(state.quote.setupMinutes);
  const c = parseFloat(state.quote.cycleMinutes);
  return Number.isFinite(s) && s >= 0 && Number.isFinite(c) && c > 0;
}

function getCurrentPricing() {
  return calculateQuantityBreaks({
    quantities: state.quote.quantities,
    setupMinutes: parseFloat(state.quote.setupMinutes) || 0,
    cycleMinutes: parseFloat(state.quote.cycleMinutes) || 0,
    shopHourlyRate: state.shopSettings.shopHourlyRate,
    rawMaterialPerPiece: state.quote.rawMaterialPerPiece,
    materialMarkupPct: state.shopSettings.materialMarkupPct,
    finishPerPiece: state.quote.finishPerPiece,
    finishLotMin: state.quote.finishLotMin,
  });
}

function updateLivePreview(animateFlash) {
  const ready = hasValidEstimatorTimes();
  const btn = $('goToStep3Btn');
  btn.disabled = !ready;
  $('navStep3').disabled = !ready && state.maxUnlockedStep < 3;

  const emptyEl = $('liveEmptyState');
  const tiersEl = $('liveTiersContainer');

  if (!ready) {
    emptyEl.classList.remove('hidden');
    tiersEl.classList.add('hidden');
    $('liveSetupSummary').textContent = 'Waiting for setup & cycle min';
    return;
  }

  emptyEl.classList.add('hidden');
  tiersEl.classList.remove('hidden');

  const pricing = getCurrentPricing();
  $('liveSetupSummary').textContent = `Setup ${formatCurrency(pricing.setupTotalCost)} • $${state.shopSettings.shopHourlyRate}/hr`;

  tiersEl.innerHTML = pricing.rows
    .map(
      (row) => `
      <div class="live-tier-row ${animateFlash ? 'flash' : ''}">
        <div>
          <div class="tier-qty">${row.qty} pcs</div>
          <div class="tier-sub">${row.totalMachineHours} hrs total${row.savingsPct > 0 ? ` • Save ${row.savingsPct}%` : ''}</div>
        </div>
        <div class="tier-prices">
          <div class="tier-unit">${formatCurrency(row.unitPrice)} <span style="font-size:0.72rem;font-weight:500;color:#93c5fd">/ea</span></div>
          <div class="tier-ext">Total ${formatCurrency(row.extendedTotal)}</div>
        </div>
      </div>
    `
    )
    .join('');
}

// ==================== STEP 3: QUOTE, HISTORY & PDF EXPORT ====================
function bindStep3Events() {
  $('backToStep2Btn').addEventListener('click', () => goToStep(2));

  $('startNewQuoteBtn').addEventListener('click', () => {
    state.maxUnlockedStep = 1;
    state.quote.id = generateNextQuoteId();
    goToStep(1);
  });

  $('step3ShopRate').addEventListener('input', (e) => {
    state.shopSettings.shopHourlyRate = Math.max(1, parseFloat(e.target.value) || 0);
    saveShopSettings(state.shopSettings);
    renderQuoteTableOnly();
  });

  $('step3MatMarkup').addEventListener('input', (e) => {
    state.shopSettings.materialMarkupPct = Math.max(0, parseFloat(e.target.value) || 0);
    saveShopSettings(state.shopSettings);
    renderQuoteTableOnly();
  });

  $('step3LeadTime').addEventListener('input', (e) => {
    state.quote.leadTime = e.target.value;
    state.shopSettings.defaultLeadTime = e.target.value;
    saveShopSettings(state.shopSettings);
  });

  $('step3ValidDays').addEventListener('input', (e) => {
    state.quote.quoteValidDays = Math.max(1, parseInt(e.target.value, 10) || 30);
    state.shopSettings.quoteValidDays = state.quote.quoteValidDays;
    saveShopSettings(state.shopSettings);
    updateQuoteDateText();
  });

  $('saveQuoteBtn').addEventListener('click', () => {
    saveCurrentQuote();
    showToast(`Saved ${state.quote.id} to Quote History.`);
  });

  $('exportPdfBtn').addEventListener('click', () => {
    try {
      saveCurrentQuote();
      const pricing = getCurrentPricing();
      const fileName = exportQuotePDF({
        quote: state.quote,
        shopSettings: state.shopSettings,
        pricing,
      });
      showToast(`Exported ${fileName}`);
    } catch (err) {
      showToast(err.message || 'PDF export failed.');
    }
  });

  $('copySummaryBtn').addEventListener('click', async () => {
    const pricing = getCurrentPricing();
    const lines = [
      `${state.shopSettings.shopName} — Quote ${state.quote.id}`,
      `Part: ${state.quote.partName} (${state.quote.partNumber}${state.quote.revision ? ` Rev ${state.quote.revision}` : ''})`,
      `Material: ${state.quote.material} | Finish: ${state.quote.finish} | Tol: ${state.quote.tolerances || 'Per Print'}`,
      `Lead Time: ${state.quote.leadTime}`,
      '',
      ...pricing.rows.map(
        (r) => `  • Qty ${r.qty}: ${formatCurrency(r.unitPrice)} / ea  (Total: ${formatCurrency(r.extendedTotal)})`
      ),
      '',
      `Valid for ${state.quote.quoteValidDays} days. Reply with PO to release to production.`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Quote summary copied—ready to paste into email.');
    } catch {
      showToast('Copy blocked by browser—use Export PDF Quote instead.');
    }
  });

  $('inlineHistorySearch').addEventListener('input', (e) => {
    renderHistoryLists(e.target.value);
  });

  $('toggleFormulaBtn').addEventListener('click', () => {
    const box = $('pricingFormulaBox');
    const isHidden = box.classList.toggle('hidden');
    const expanded = !isHidden;
    $('toggleFormulaBtn').setAttribute('aria-expanded', String(expanded));
    $('toggleFormulaLabel').textContent = expanded ? 'Hide Pricing Formula' : 'Show Pricing Formula';
  });
}

function renderStep3UI() {
  const s = state.shopSettings;
  const q = state.quote;

  $('step3ShopRate').value = s.shopHourlyRate;
  $('step3MatMarkup').value = s.materialMarkupPct;
  $('step3LeadTime').value = q.leadTime || s.defaultLeadTime;
  $('step3ValidDays').value = q.quoteValidDays || s.quoteValidDays;

  $('quoteShopName').textContent = s.shopName;
  $('quoteShopMeta').textContent = [s.shopLocation, s.shopEmail, s.shopPhone].filter(Boolean).join(' • ');
  $('quoteIdDisplay').textContent = q.id;
  updateQuoteDateText();

  $('qCustomer').textContent = q.customerName || 'Valued Customer';
  $('qPart').textContent = `${q.partName || 'CNC Machined Part'}${q.partNumber ? ` (${q.partNumber}${q.revision ? ` Rev ${q.revision}` : ''})` : ''}`;
  $('qMaterial').textContent = `${q.material}${q.stockDimensions ? ` • ${q.stockDimensions}` : ''}`;
  $('qFinish').textContent = `${q.tolerances || 'Per Print'} • ${q.finish}`;

  renderQuoteTableOnly();
  renderHistoryLists($('inlineHistorySearch').value);
}

function updateQuoteDateText() {
  const today = new Date();
  const valid = new Date(today.getTime() + (state.quote.quoteValidDays || 30) * 86400000);
  const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  $('quoteDateDisplay').textContent = `Issued ${fmt(today)} • Valid thru ${fmt(valid)}`;
}

function renderQuoteTableOnly() {
  const pricing = getCurrentPricing();
  const tbody = $('quotePricingBody');

  tbody.innerHTML = pricing.rows
    .map(
      (r) => `
      <tr>
        <td><strong>${r.qty} pcs</strong></td>
        <td class="mono">${formatCurrency(r.setupPerPiece)}</td>
        <td class="mono">${formatCurrency(r.machiningPerPiece)}</td>
        <td class="mono">${formatCurrency(r.materialPerPiece)}</td>
        <td class="mono">${r.finishPerPiece > 0 ? formatCurrency(r.finishPerPiece) : '—'}</td>
        <td class="num-col unit-price-cell">${formatCurrency(r.unitPrice)}</td>
        <td class="num-col ext-price-cell">${formatCurrency(r.extendedTotal)}</td>
        <td class="center-col">
          <span class="savings-pill ${r.savingsPct > 0 ? '' : 'base'}">
            ${r.savingsPct > 0 ? `Save ${r.savingsPct}%` : 'Base Tier'}
          </span>
        </td>
      </tr>
    `
    )
    .join('');

  $('quoteEstimatorFootnote').textContent =
    `Estimator Basis: ${state.quote.setupMinutes} min setup (${formatCurrency(pricing.setupTotalCost)} lot) + ${state.quote.cycleMinutes} min/pc cycle @ $${state.shopSettings.shopHourlyRate}/hr • Raw material ${formatCurrency(state.quote.rawMaterialPerPiece)}/pc + ${state.shopSettings.materialMarkupPct}% markup.`;

  renderPricingFormulaBox(pricing);
}

function renderPricingFormulaBox(pricing) {
  const grid = $('formulaBreakdownGrid');
  const worked = $('formulaWorkedExample');
  if (!grid || !worked) return;

  const rate = state.shopSettings.shopHourlyRate;
  const markup = state.shopSettings.materialMarkupPct;
  const setupMin = parseFloat(state.quote.setupMinutes) || 0;
  const cycleMin = parseFloat(state.quote.cycleMinutes) || 0;
  const rawMat = Number(state.quote.rawMaterialPerPiece) || 0;
  const finPc = Number(state.quote.finishPerPiece) || 0;
  const finMin = Number(state.quote.finishLotMin) || 0;

  const finishFormulaText =
    finPc > 0 || finMin > 0
      ? `max(${formatCurrency(finPc)} × Qty, ${formatCurrency(finMin)} min) ÷ Qty`
      : '$0.00 (As Machined)';

  grid.innerHTML = `
    <div class="formula-item">
      <strong>Setup / pc</strong>
      <span>(${setupMin} min ÷ 60 × $${rate}/hr) ÷ Qty = ${formatCurrency(pricing.setupTotalCost)} ÷ Qty</span>
    </div>
    <div class="formula-item">
      <strong>Machining / pc</strong>
      <span>(${cycleMin} min ÷ 60) × $${rate}/hr = ${formatCurrency(pricing.machiningPerPiece)}</span>
    </div>
    <div class="formula-item">
      <strong>Material w/ Markup</strong>
      <span>${formatCurrency(rawMat)} × (1 + ${markup}%) = ${formatCurrency(pricing.materialMarkedUpPerPiece)}</span>
    </div>
    <div class="formula-item">
      <strong>Finish / pc</strong>
      <span>${finishFormulaText}</span>
    </div>
  `;

  if (pricing.rows.length > 0) {
    const r = pricing.rows[0];
    worked.textContent =
      `Live check (${r.qty} pcs): ${formatCurrency(r.setupPerPiece)} setup + ${formatCurrency(r.machiningPerPiece)} machining + ${formatCurrency(r.materialPerPiece)} material + ${formatCurrency(r.finishPerPiece)} finish = ${formatCurrency(r.unitPrice)} / ea`;
  } else {
    worked.textContent = '';
  }
}

function saveCurrentQuote() {
  const pricing = getCurrentPricing();
  const record = {
    ...state.quote,
    createdAt: new Date().toISOString(),
    shopHourlyRate: state.shopSettings.shopHourlyRate,
    materialMarkupPct: state.shopSettings.materialMarkupPct,
    pricingSummary: pricing.rows.map((r) => ({
      qty: r.qty,
      unitPrice: r.unitPrice,
      extendedTotal: r.extendedTotal,
    })),
  };
  state.history = saveQuoteToHistory(record);
  syncHeaderIndicators();
  renderHistoryLists($('inlineHistorySearch').value);
}

// ==================== QUOTE HISTORY RENDERING ====================
function renderHistoryLists(query = '') {
  const qLower = String(query || '').trim().toLowerCase();
  const filtered = state.history.filter((item) => {
    if (!qLower) return true;
    const hay = [item.id, item.partName, item.partNumber, item.customerName, item.material, item.finish]
      .join(' ')
      .toLowerCase();
    return hay.includes(qLower);
  });

  const html = filtered.length
    ? filtered.map(renderHistoryRowHtml).join('')
    : `<div class="empty-history">No saved quotes match "${escapeHtml(query)}".</div>`;

  ['inlineHistoryList', 'modalHistoryList'].forEach((containerId) => {
    const el = $(containerId);
    if (!el) return;
    el.innerHTML = html;

    el.querySelectorAll('[data-action="load"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = state.history.find((h) => h.id === btn.dataset.id);
        if (!rec) return;
        loadQuoteFromHistory(rec);
        closeModal('historyModal');
      });
    });

    el.querySelectorAll('[data-action="pdf"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = state.history.find((h) => h.id === btn.dataset.id);
        if (!rec) return;
        const pricing = calculateQuantityBreaks({
          quantities: rec.quantities || [10, 50, 100],
          setupMinutes: rec.setupMinutes,
          cycleMinutes: rec.cycleMinutes,
          shopHourlyRate: rec.shopHourlyRate || state.shopSettings.shopHourlyRate,
          rawMaterialPerPiece: rec.rawMaterialPerPiece || 0,
          materialMarkupPct: rec.materialMarkupPct ?? state.shopSettings.materialMarkupPct,
          finishPerPiece: rec.finishPerPiece || 0,
          finishLotMin: rec.finishLotMin || 0,
        });
        const fname = exportQuotePDF({
          quote: rec,
          shopSettings: state.shopSettings,
          pricing,
        });
        showToast(`Exported ${fname}`);
      });
    });

    el.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.history = deleteQuoteFromHistory(btn.dataset.id);
        syncHeaderIndicators();
        renderHistoryLists(query);
        showToast(`Deleted quote ${btn.dataset.id}.`);
      });
    });
  });
}

function renderHistoryRowHtml(item) {
  const dateStr = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : '';
  const priceBadges = (item.pricingSummary || [])
    .slice(0, 3)
    .map(
      (p) =>
        `<span class="history-price-tag">${p.qty}pc: ${formatCurrency(p.unitPrice)}</span>`
    )
    .join('');

  return `
    <div class="history-item">
      <div class="history-main">
        <div class="history-top">
          <span class="history-id">${escapeHtml(item.id)}</span>
          <span class="history-part">${escapeHtml(item.partName || 'Unnamed Part')}</span>
        </div>
        <div class="history-sub">
          ${escapeHtml(item.customerName || 'Customer')} • ${escapeHtml(item.partNumber || 'No P/N')} • ${escapeHtml(item.material || '')} ${dateStr ? `• ${dateStr}` : ''}
        </div>
      </div>
      <div class="history-right">
        <div class="history-prices">${priceBadges}</div>
        <div class="history-btns">
          <button type="button" class="btn btn-sm btn-secondary" data-action="load" data-id="${escapeHtml(item.id)}">Open</button>
          <button type="button" class="btn btn-sm btn-emerald" data-action="pdf" data-id="${escapeHtml(item.id)}">PDF</button>
          <button type="button" class="btn btn-sm btn-ghost" data-action="delete" data-id="${escapeHtml(item.id)}" title="Delete quote">✕</button>
        </div>
      </div>
    </div>
  `;
}

function loadQuoteFromHistory(rec) {
  state.blueprint = {
    fileName: `${rec.partNumber || rec.id} (Saved Quote)`,
    sourceLabel: 'Loaded from History',
    svg: '',
    previewDataUrl: '',
    warning: '',
  };
  state.quote = {
    ...state.quote,
    ...rec,
    quantities: Array.isArray(rec.quantities) ? [...rec.quantities] : [10, 50, 100],
  };
  state.maxUnlockedStep = 3;
  goToStep(3);
  showToast(`Loaded ${rec.id} (${rec.partName}).`);
}

// ==================== HEADER & MODALS ====================
function bindHeaderAndModalEvents() {
  $('brandHomeBtn').addEventListener('click', () => goToStep(1));

  // Collapsible "How it works" 3-step quick guide
  const toggleHow = (forceClose = false) => {
    const drawer = $('howItWorksDrawer');
    const btn = $('toggleHowItWorksBtn');
    const shouldHide = forceClose ? true : !drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden', shouldHide);
    btn.setAttribute('aria-expanded', String(!shouldHide));
  };
  $('toggleHowItWorksBtn').addEventListener('click', () => toggleHow(false));
  $('closeHowItWorksBtn').addEventListener('click', () => toggleHow(true));

  [1, 2, 3].forEach((n) => {
    $(`navStep${n}`).addEventListener('click', () => {
      if (n <= state.maxUnlockedStep) goToStep(n);
    });
  });

  $('openHistoryBtn').addEventListener('click', () => {
    $('modalHistorySearch').value = '';
    renderHistoryLists('');
    openModal('historyModal');
  });

  $('modalHistorySearch').addEventListener('input', (e) => {
    renderHistoryLists(e.target.value);
  });

  $('openSettingsBtn').addEventListener('click', () => {
    $('settingAiProvider').value = state.aiConfig.provider || 'openai';
    $('settingAiKey').value = state.aiConfig.apiKey || '';
    $('settingShopName').value = state.shopSettings.shopName || '';
    $('settingContactName').value = state.shopSettings.contactName || '';
    $('settingShopLocation').value = state.shopSettings.shopLocation || '';
    $('settingShopEmail').value = state.shopSettings.shopEmail || '';
    $('settingShopPhone').value = state.shopSettings.shopPhone || '';
    $('settingTerms').value = state.shopSettings.termsNote || '';
    openModal('settingsModal');
  });

  $('saveSettingsBtn').addEventListener('click', () => {
    state.aiConfig = {
      provider: $('settingAiProvider').value,
      apiKey: $('settingAiKey').value.trim(),
    };
    saveAiConfig(state.aiConfig);

    state.shopSettings = {
      ...state.shopSettings,
      shopName: $('settingShopName').value.trim() || state.shopSettings.shopName,
      contactName: $('settingContactName').value.trim(),
      shopLocation: $('settingShopLocation').value.trim(),
      shopEmail: $('settingShopEmail').value.trim(),
      shopPhone: $('settingShopPhone').value.trim(),
      termsNote: $('settingTerms').value.trim(),
    };
    saveShopSettings(state.shopSettings);

    syncHeaderIndicators();
    if (state.currentStep === 3) renderStep3UI();
    closeModal('settingsModal');
    showToast('AI & shop settings saved locally.');
  });

  $('clearAiKeyBtn').addEventListener('click', () => {
    $('settingAiKey').value = '';
    state.aiConfig.apiKey = '';
    saveAiConfig(state.aiConfig);
    syncHeaderIndicators();
    showToast('AI API key cleared.');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => closeModal(m.id));
    }
  });
}

function openModal(id) {
  $(id).classList.remove('hidden');
}

function closeModal(id) {
  $(id).classList.add('hidden');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
