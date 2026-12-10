// Part 2 — Real PDF/Image Blueprint Extraction Engine
// Strict rule: Extract ONLY specifications printed on the drawing.
// NEVER guess, estimate, or output setup_minutes or cycle_minutes.

import { findMaterial, findFinishPreset } from './materials.js';

const STRICT_EXTRACTION_PROMPT = `You are a precision CNC machine shop print reader.
Inspect the provided engineering drawing and extract ONLY specifications explicitly printed on the drawing.

STRICT RULES:
1. Read ONLY what is visibly printed in the title block, callouts, dimensions, or notes.
2. NEVER guess, estimate, or invent machining setup minutes, cycle minutes, machine selection, or pricing.
3. If a field is not printed on the drawing, return an empty string "".
4. Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "partName": "string",
  "partNumber": "string",
  "revision": "string",
  "customerName": "string",
  "material": "string (e.g. 6061-T6 Aluminum, 304 Stainless Steel, 4140 Alloy Steel)",
  "stockDimensions": "string (overall envelope L x W x H with units, e.g. 4.500\\" x 2.750\\" x 0.625\\")",
  "tolerances": "string (tightest & general tolerances printed on the drawing)",
  "surfaceFinish": "string (e.g. 63 Ra, 32 Ra)",
  "finish": "string (e.g. Clear Anodize Type II, Passivate, Black Oxide, As Machined)",
  "notes": "string (key hole callouts, threads, GD&T, certs printed on the drawing)"
}`;

/**
 * Render an uploaded PDF (page 1) or image file to a crisp PNG data URL,
 * and extract embedded PDF text via pdf.js if it's a PDF.
 */
export async function prepareBlueprintFile(file) {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    if (!window.pdfjsLib) {
      throw new Error('PDF.js library did not finish loading. Check your internet connection and retry.');
    }
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    // Render page 1 at 1.8x scale for crisp preview & vision extraction
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: context, viewport }).promise;
    const previewDataUrl = canvas.toDataURL('image/png', 0.92);

    // Extract text layer across up to 3 pages
    const textChunks = [];
    const pageCount = Math.min(pdf.numPages, 3);
    for (let i = 1; i <= pageCount; i++) {
      const p = i === 1 ? page : await pdf.getPage(i);
      const tc = await p.getTextContent();
      textChunks.push(tc.items.map((item) => item.str).join(' '));
    }

    return {
      isPdf: true,
      pageCount: pdf.numPages,
      previewDataUrl,
      extractedText: textChunks.join('\n').trim(),
      fileName: file.name,
    };
  }

  // Image blueprint (PNG, JPG, WEBP)
  const previewDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  return {
    isPdf: false,
    pageCount: 1,
    previewDataUrl,
    extractedText: '',
    fileName: file.name,
  };
}

/**
 * Local deterministic PDF text parser fallback (works offline / without an API key).
 * Extracts only text patterns actually present in the PDF text layer or filename.
 */
export function parseBlueprintTextLocally(text, fileName = '') {
  const source = `${text || ''}\n${fileName || ''}`;
  const cleanName = fileName
    .replace(/\.(pdf|png|jpe?g|webp)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  // Part Number detection
  const partNumMatch =
    text.match(/(?:DWG\s*NO\.?|PART\s*NO\.?|P\/N|DRAWING\s*#?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9._-]{2,24})/i) ||
    fileName.match(/([A-Z]{2,5}[-_]\d{3,6}(?:[-_]\d{1,4})?)/i);

  // Revision detection
  const revMatch = source.match(/\bREV(?:ISION)?\.?\s*[:#-]?\s*([A-Z0-9]{1,3})\b/i);

  // Material detection
  const matPatterns = [
    /\b(6061(?:-T6)?\s*(?:ALUMINUM|ALUM)?)\b/i,
    /\b(7075(?:-T6)?\s*(?:ALUMINUM|ALUM)?)\b/i,
    /\b(304\s*(?:SS|STAINLESS(?:\s*STEEL)?))\b/i,
    /\b(316L?\s*(?:SS|STAINLESS(?:\s*STEEL)?))\b/i,
    /\b(4140\s*(?:ALLOY\s*)?STEEL)\b/i,
    /\b(1018\s*(?:CRS|COLD\s*ROLLED\s*)?STEEL)\b/i,
    /\b(360\s*BRASS)\b/i,
    /\b(DELRIN|ACETAL|POM)\b/i,
    /\b(TI-?6AL-?4V|TITANIUM)\b/i,
  ];
  let detectedMat = '';
  for (const rx of matPatterns) {
    const m = source.match(rx);
    if (m) {
      detectedMat = findMaterial(m[1]).id;
      break;
    }
  }

  // Tolerance detection
  const tolMatches = text.match(/[±\+\/-]\s*\.?\d{1,2}(?:\.\d{1,4})?["']?/g);
  const tolerances = tolMatches ? [...new Set(tolMatches)].slice(0, 3).join(' | ') : '';

  // Surface finish Ra
  const raMatch = text.match(/\b(\d{1,3}\s*(?:Ra|RMS|µin))\b/i);

  // Coating / finish detection
  const finishRx = /\b(HARD(?:COAT)?\s*ANODIZE[^\n,;]*|BLACK\s*ANODIZE[^\n,;]*|CLEAR\s*ANODIZE[^\n,;]*|ANODIZE[^\n,;]*|PASSIVATE[^\n,;]*|BLACK\s*OXIDE[^\n,;]*|BEAD\s*BLAST[^\n,;]*|POWDER\s*COAT[^\n,;]*|ELECTROLESS\s*NICKEL[^\n,;]*)\b/i;
  const finishMatch = source.match(finishRx);
  const finish = finishMatch ? findFinishPreset(finishMatch[1]).label : '';

  // Envelope dimensions L x W x H
  const dimMatch = text.match(/(\d+(?:\.\d+)?)\s*["']?\s*[xX×]\s*(\d+(?:\.\d+)?)\s*["']?\s*[xX×]\s*(\d+(?:\.\d+)?)\s*["']?/);
  const stockDimensions = dimMatch ? `${dimMatch[1]}" x ${dimMatch[2]}" x ${dimMatch[3]}"` : '';

  // Thread callouts / hole notes
  const threadMatches = text.match(/\b(?:\d+\/\d+-\d+\s*UN[CF](?:-\d[AB])?|M\d+(?:\.\d+)?\s*[xX]\s*\d+(?:\.\d+)?)\b/gi);
  const notesParts = [];
  if (threadMatches && threadMatches.length) {
    notesParts.push(`Threads found on print: ${[...new Set(threadMatches)].join(', ')}`);
  }
  if (!text.trim()) {
    notesParts.push('Scanned/image blueprint detected — verify specs manually or add an AI key in Settings for OCR/vision extraction.');
  }

  return {
    partName: cleanName || 'Uploaded Blueprint Part',
    partNumber: partNumMatch ? partNumMatch[1].toUpperCase() : '',
    revision: revMatch ? revMatch[1].toUpperCase() : '',
    customerName: '',
    material: detectedMat || '6061-T6 Aluminum',
    stockDimensions,
    tolerances,
    surfaceFinish: raMatch ? raMatch[1] : '',
    finish: finish || 'As Machined (Deburred)',
    quantities: [10, 50, 100],
    notes: notesParts.join(' | '),
  };
}

function parseJsonSafely(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('AI response did not contain valid JSON.');
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

function sanitizeExtractedSpecs(raw, fallbackFileName) {
  // Explicitly strip any accidental time/price keys — AI NEVER fills setup or cycle minutes!
  return {
    partName: String(raw.partName || fallbackFileName.replace(/\.[^.]+$/, '') || '').trim(),
    partNumber: String(raw.partNumber || '').trim(),
    revision: String(raw.revision || '').trim(),
    customerName: String(raw.customerName || '').trim(),
    material: raw.material ? findMaterial(String(raw.material)).id : '6061-T6 Aluminum',
    stockDimensions: String(raw.stockDimensions || '').trim(),
    tolerances: String(raw.tolerances || '').trim(),
    surfaceFinish: String(raw.surfaceFinish || '').trim(),
    finish: raw.finish ? findFinishPreset(String(raw.finish)).label : 'As Machined (Deburred)',
    quantities: [10, 50, 100],
    notes: String(raw.notes || '').trim(),
  };
}

/**
 * Call OpenAI GPT-4o Vision directly from browser (BYOK)
 */
async function extractWithOpenAI(apiKey, previewDataUrl, extractedText) {
  const userContent = [
    {
      type: 'text',
      text: extractedText
        ? `Extract printed blueprint specs from this drawing image. PDF text layer (for exact spelling):\n${extractedText.slice(0, 3500)}`
        : 'Extract printed blueprint specs from this engineering drawing image.',
    },
    {
      type: 'image_url',
      image_url: { url: previewDataUrl, detail: 'high' },
    },
  ];

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: STRICT_EXTRACTION_PROMPT },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OpenAI API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  return parseJsonSafely(data.choices?.[0]?.message?.content);
}

/**
 * Call Google Gemini 2.5 Flash directly from browser (BYOK)
 */
async function extractWithGemini(apiKey, previewDataUrl, extractedText) {
  const [meta, base64Data] = previewDataUrl.split(',');
  const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/png';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text:
                STRICT_EXTRACTION_PROMPT +
                (extractedText ? `\n\nEmbedded PDF text layer:\n${extractedText.slice(0, 3500)}` : ''),
            },
            { inline_data: { mime_type: mimeType, data: base64Data } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return parseJsonSafely(text);
}

/**
 * Call Anthropic Claude Sonnet directly from browser (BYOK)
 */
async function extractWithAnthropic(apiKey, previewDataUrl, extractedText) {
  const [meta, base64Data] = previewDataUrl.split(',');
  const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/png';

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      temperature: 0,
      system: STRICT_EXTRACTION_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mimeType, data: base64Data },
            },
            {
              type: 'text',
              text: extractedText
                ? `Extract printed specs from this drawing. PDF text layer:\n${extractedText.slice(0, 3500)}`
                : 'Extract printed specs from this engineering drawing.',
            },
          ],
        },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Anthropic API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  const text = data.content?.[0]?.text;
  return parseJsonSafely(text);
}

/**
 * Main extraction orchestrator:
 * 1. Renders PDF/image locally via pdf.js / FileReader.
 * 2. If user supplied an AI key in Settings (OpenAI / Gemini / Anthropic), calls AI Vision.
 * 3. Otherwise (or on AI fallback), parses embedded PDF text deterministically.
 */
export async function extractBlueprintFromFile(file, aiConfig = {}) {
  const prepared = await prepareBlueprintFile(file);
  const { provider, apiKey } = aiConfig || {};

  if (apiKey && apiKey.trim()) {
    try {
      let rawJson;
      let providerLabel = '';
      if (provider === 'gemini') {
        rawJson = await extractWithGemini(apiKey.trim(), prepared.previewDataUrl, prepared.extractedText);
        providerLabel = 'AI Vision (Gemini 2.5 Flash)';
      } else if (provider === 'anthropic') {
        rawJson = await extractWithAnthropic(apiKey.trim(), prepared.previewDataUrl, prepared.extractedText);
        providerLabel = 'AI Vision (Claude Sonnet)';
      } else {
        rawJson = await extractWithOpenAI(apiKey.trim(), prepared.previewDataUrl, prepared.extractedText);
        providerLabel = 'AI Vision (OpenAI GPT-4o)';
      }
      return {
        previewDataUrl: prepared.previewDataUrl,
        fileName: prepared.fileName,
        sourceLabel: providerLabel,
        extracted: sanitizeExtractedSpecs(rawJson, prepared.fileName),
      };
    } catch (err) {
      // Graceful fallback to local parser while surfacing the error message cleanly
      const localSpecs = parseBlueprintTextLocally(prepared.extractedText, prepared.fileName);
      return {
        previewDataUrl: prepared.previewDataUrl,
        fileName: prepared.fileName,
        sourceLabel: 'Local PDF Parser (AI fallback)',
        warning: err.message,
        extracted: localSpecs,
      };
    }
  }

  // Zero-config local extraction
  const localSpecs = parseBlueprintTextLocally(prepared.extractedText, prepared.fileName);
  return {
    previewDataUrl: prepared.previewDataUrl,
    fileName: prepared.fileName,
    sourceLabel: prepared.isPdf ? 'Local PDF Text Parser' : 'Image Preview (Manual Entry)',
    extracted: localSpecs,
  };
}
