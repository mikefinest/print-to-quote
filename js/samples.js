// Realistic CNC Sample Blueprints with crisp inline vector engineering drawings
// Strict rule: Samples contain ONLY values printed on the drawing — never AI-guessed setup/cycle times.

export const SAMPLE_DRAWINGS = [
  {
    id: 'brk-6061-042',
    badge: 'Featured Sample',
    shortTitle: '6061 Aluminum Mounting Bracket',
    fileName: 'BRK-6061-042_RevC_Mounting_Bracket.pdf',
    extracted: {
      partName: '6061 Aluminum Mounting Bracket',
      partNumber: 'BRK-6061-042',
      revision: 'C',
      customerName: 'Apex Robotics Systems',
      material: '6061-T6 Aluminum',
      stockDimensions: '4.500" x 2.750" x 0.625"',
      tolerances: '±0.005" general | ±0.001" Ø0.750 bore',
      surfaceFinish: '63 Ra max',
      finish: 'Clear Anodize Type II Class 1',
      quantities: [10, 50, 100],
      notes:
        '4x Ø0.257 THRU w/ Ø0.438 x 0.250 DP C-BORE; 2x 1/4-20 UNC-2B x 0.450 DP; Break all sharp edges 0.015" max.',
    },
    svg: `
      <svg viewBox="0 0 820 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Engineering Blueprint BRK-6061-042 Mounting Bracket">
        <defs>
          <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e3a5f" stroke-width="0.6" opacity="0.45"/>
          </pattern>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7dd3fc"/>
          </marker>
        </defs>
        <!-- Blueprint Dark Slate-Blue Sheet -->
        <rect x="0" y="0" width="820" height="520" fill="#0b192c"/>
        <rect x="14" y="14" width="792" height="492" fill="url(#bp-grid)" stroke="#60a5fa" stroke-width="1.8"/>
        <rect x="20" y="20" width="780" height="480" fill="none" stroke="#38bdf8" stroke-width="0.8" opacity="0.7"/>

        <!-- View Labels -->
        <text x="54" y="52" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="1.2">TOP VIEW — SCALE 1:1 (INCHES)</text>
        <text x="530" y="52" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="1.2">SIDE PROFILE</text>

        <!-- TOP VIEW: 4.500 x 2.750 Bracket -->
        <g transform="translate(80, 105)">
          <!-- Centerlines -->
          <line x1="-18" y1="100" x2="358" y2="100" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="14 4 3 4" opacity="0.65"/>
          <line x1="170" y1="-18" x2="170" y2="218" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="14 4 3 4" opacity="0.65"/>

          <!-- Outer Contour with corner fillets -->
          <rect x="0" y="0" width="340" height="200" rx="18" ry="18" fill="#102948" fill-opacity="0.65" stroke="#f8fafc" stroke-width="2.4"/>
          <!-- Pocket step -->
          <rect x="64" y="34" width="212" height="132" rx="10" ry="10" fill="none" stroke="#cbd5e1" stroke-width="1.4" stroke-dasharray="6 3"/>

          <!-- Center Precision Bore Ø0.750 ±0.001 -->
          <circle cx="170" cy="100" r="34" fill="#0b192c" stroke="#f8fafc" stroke-width="2.2"/>
          <circle cx="170" cy="100" r="41" fill="none" stroke="#93c5fd" stroke-width="1" stroke-dasharray="4 3"/>

          <!-- 4x Corner Counterbored Mounting Holes -->
          <g stroke="#f8fafc" fill="#0b192c">
            <circle cx="34" cy="34" r="14" stroke-width="1.2" stroke="#bae6fd"/>
            <circle cx="34" cy="34" r="8" stroke-width="2"/>
            <circle cx="306" cy="34" r="14" stroke-width="1.2" stroke="#bae6fd"/>
            <circle cx="306" cy="34" r="8" stroke-width="2"/>
            <circle cx="34" cy="166" r="14" stroke-width="1.2" stroke="#bae6fd"/>
            <circle cx="34" cy="166" r="8" stroke-width="2"/>
            <circle cx="306" cy="166" r="14" stroke-width="1.2" stroke="#bae6fd"/>
            <circle cx="306" cy="166" r="8" stroke-width="2"/>
          </g>

          <!-- 2x Tapped Holes 1/4-20 UNC-2B -->
          <g stroke="#34d399" fill="none">
            <circle cx="105" cy="100" r="8" stroke-width="1.8"/>
            <circle cx="105" cy="100" r="11" stroke-width="1" stroke-dasharray="3 2"/>
            <circle cx="235" cy="100" r="8" stroke-width="1.8"/>
            <circle cx="235" cy="100" r="11" stroke-width="1" stroke-dasharray="3 2"/>
          </g>

          <!-- Dimension: 4.500" Length -->
          <line x1="0" y1="-8" x2="0" y2="-34" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="340" y1="-8" x2="340" y2="-34" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="4" y1="-26" x2="336" y2="-26" stroke="#7dd3fc" stroke-width="1.1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
          <rect x="130" y="-36" width="80" height="19" fill="#0b192c"/>
          <text x="170" y="-22" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600">4.500 ±.005</text>

          <!-- Dimension: 2.750" Width -->
          <line x1="-8" y1="0" x2="-42" y2="0" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="-8" y1="200" x2="-42" y2="200" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="-34" y1="4" x2="-34" y2="196" stroke="#7dd3fc" stroke-width="1.1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
          <text x="-40" y="104" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" transform="rotate(-90 -40 104)">2.750 ±.005</text>

          <!-- Callout: Center Bore -->
          <polyline points="195,76 268,18 358,18" fill="none" stroke="#38bdf8" stroke-width="1.1"/>
          <text x="364" y="14" fill="#f0f9ff" font-family="JetBrains Mono, monospace" font-size="10.5">Ø0.750 ±.001 THRU</text>
          <text x="364" y="28" fill="#7dd3fc" font-family="JetBrains Mono, monospace" font-size="9.5">63 Ra FINISH</text>

          <!-- Callout: 4x C'Bore -->
          <polyline points="316,174 360,214 405,214" fill="none" stroke="#38bdf8" stroke-width="1.1"/>
          <text x="200" y="228" fill="#f0f9ff" font-family="JetBrains Mono, monospace" font-size="10">4X Ø0.257 THRU / C'BORE Ø0.438 X 0.250 DP</text>

          <!-- Callout: 2x Tapped -->
          <polyline points="105,112 70,248 165,248" fill="none" stroke="#34d399" stroke-width="1.1"/>
          <text x="172" y="252" fill="#6ee7b7" font-family="JetBrains Mono, monospace" font-size="10">2X 1/4-20 UNC-2B ↧ 0.450</text>
        </g>

        <!-- SIDE PROFILE: 0.625" Thick -->
        <g transform="translate(565, 130)">
          <rect x="0" y="0" width="175" height="58" fill="#102948" fill-opacity="0.65" stroke="#f8fafc" stroke-width="2.2"/>
          <!-- Hidden lines for holes/pocket -->
          <line x1="22" y1="0" x2="22" y2="24" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="36" y1="0" x2="36" y2="24" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="25" y1="24" x2="25" y2="58" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="33" y1="24" x2="33" y2="58" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="72" y1="0" x2="72" y2="58" stroke="#cbd5e1" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="103" y1="0" x2="103" y2="58" stroke="#cbd5e1" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="139" y1="0" x2="139" y2="24" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="153" y1="0" x2="153" y2="24" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="142" y1="24" x2="142" y2="58" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>
          <line x1="150" y1="24" x2="150" y2="58" stroke="#93c5fd" stroke-width="1.1" stroke-dasharray="4 3"/>

          <!-- Thickness Dimension -->
          <line x1="183" y1="0" x2="210" y2="0" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="183" y1="58" x2="210" y2="58" stroke="#7dd3fc" stroke-width="0.9"/>
          <line x1="200" y1="3" x2="200" y2="55" stroke="#7dd3fc" stroke-width="1.1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
          <text x="195" y="80" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="600">0.625"</text>

          <!-- GD&T Flatness Box -->
          <g transform="translate(0, 96)">
            <rect x="0" y="0" width="128" height="24" fill="#0f2340" stroke="#38bdf8" stroke-width="1.1"/>
            <line x1="26" y1="0" x2="26" y2="24" stroke="#38bdf8" stroke-width="1.1"/>
            <line x1="94" y1="0" x2="94" y2="24" stroke="#38bdf8" stroke-width="1.1"/>
            <text x="13" y="16" fill="#f8fafc" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12">⏥</text>
            <text x="60" y="16" fill="#f8fafc" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11">0.002</text>
            <text x="111" y="16" fill="#34d399" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11">A</text>
          </g>
        </g>

        <!-- NOTES BOX -->
        <g transform="translate(36, 390)">
          <text x="0" y="0" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">GENERAL NOTES (UNLESS OTHERWISE SPECIFIED):</text>
          <text x="0" y="17" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="9.5">1. DIMENSIONS IN INCHES. BREAK ALL SHARP EDGES 0.015 MAX.</text>
          <text x="0" y="33" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="9.5">2. SURFACE FINISH: 63 Ra MAX ALL MACHINED SURFACES.</text>
          <text x="0" y="49" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="9.5">3. FINISH: CLEAR ANODIZE MIL-A-8625 TYPE II CLASS 1.</text>
          <text x="0" y="65" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="9.5">4. TOLERANCES: .XX ±.010  |  .XXX ±.005  |  ANGLES ±0.5°</text>
        </g>

        <!-- ANSI TITLE BLOCK -->
        <g transform="translate(466, 378)">
          <rect x="0" y="0" width="326" height="114" fill="#0d2038" stroke="#60a5fa" stroke-width="1.5"/>
          <line x1="0" y1="36" x2="326" y2="36" stroke="#60a5fa" stroke-width="1"/>
          <line x1="0" y1="74" x2="326" y2="74" stroke="#60a5fa" stroke-width="1"/>
          <line x1="178" y1="36" x2="178" y2="114" stroke="#60a5fa" stroke-width="1"/>
          <line x1="264" y1="74" x2="264" y2="114" stroke="#60a5fa" stroke-width="1"/>

          <text x="10" y="14" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">PART TITLE</text>
          <text x="10" y="29" fill="#ffffff" font-family="Inter, sans-serif" font-size="12.5" font-weight="700">6061 ALUMINUM MOUNTING BRACKET</text>

          <text x="10" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">MATERIAL</text>
          <text x="10" y="65" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">6061-T6 ALUMINUM</text>

          <text x="188" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">FINISH</text>
          <text x="188" y="65" fill="#f8fafc" font-family="JetBrains Mono, monospace" font-size="10">CLEAR ANODIZE II</text>

          <text x="10" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">DWG NO.</text>
          <text x="10" y="104" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">BRK-6061-042</text>

          <text x="188" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">CUSTOMER</text>
          <text x="188" y="104" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="10">APEX ROBOTICS</text>

          <text x="274" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">REV</text>
          <text x="294" y="105" fill="#fbbf24" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">C</text>
        </g>
      </svg>
    `,
  },
  {
    id: 'hsg-304-118',
    badge: 'Stainless Sample',
    shortTitle: '304 SS Sensor Housing',
    fileName: 'HSG-304-118_RevB_Sensor_Housing.pdf',
    extracted: {
      partName: '304 Stainless Sensor Housing',
      partNumber: 'HSG-304-118',
      revision: 'B',
      customerName: 'Meridian Flow Controls',
      material: '304 Stainless Steel',
      stockDimensions: '2.500" x 2.500" x 1.750"',
      tolerances: '±0.002" critical bore | ±0.005" general',
      surfaceFinish: '32 Ra bore / 63 Ra ext',
      finish: 'Passivate (ASTM A967)',
      quantities: [10, 50, 100],
      notes:
        'O-Ring gland Ø1.625 ±.002; 1/2-14 NPT port; Passivate per ASTM A967; Cert of Conformance required.',
    },
    svg: `
      <svg viewBox="0 0 820 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Engineering Blueprint HSG-304-118 Sensor Housing">
        <defs>
          <pattern id="bp-grid-2" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e3a5f" stroke-width="0.6" opacity="0.45"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="820" height="520" fill="#0b192c"/>
        <rect x="14" y="14" width="792" height="492" fill="url(#bp-grid-2)" stroke="#60a5fa" stroke-width="1.8"/>
        <rect x="20" y="20" width="780" height="480" fill="none" stroke="#38bdf8" stroke-width="0.8" opacity="0.7"/>
        <text x="54" y="52" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="11">FRONT END VIEW — Ø2.500 BAR STOCK</text>
        <text x="450" y="52" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="11">SECTION A-A</text>

        <g transform="translate(215, 205)">
          <circle cx="0" cy="0" r="105" fill="#102948" fill-opacity="0.65" stroke="#f8fafc" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="76" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="8 4"/>
          <circle cx="0" cy="0" r="46" fill="#0b192c" stroke="#f8fafc" stroke-width="2"/>
          <circle cx="0" cy="0" r="56" fill="none" stroke="#34d399" stroke-width="1.2" stroke-dasharray="4 3"/>
          <circle cx="0" cy="-76" r="7" fill="#0b192c" stroke="#f8fafc" stroke-width="1.8"/>
          <circle cx="76" cy="0" r="7" fill="#0b192c" stroke="#f8fafc" stroke-width="1.8"/>
          <circle cx="0" cy="76" r="7" fill="#0b192c" stroke="#f8fafc" stroke-width="1.8"/>
          <circle cx="-76" cy="0" r="7" fill="#0b192c" stroke="#f8fafc" stroke-width="1.8"/>
          <line x1="-130" y1="0" x2="130" y2="0" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="14 4 3 4" opacity="0.6"/>
          <line x1="0" y1="-130" x2="0" y2="130" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="14 4 3 4" opacity="0.6"/>
          <text x="0" y="138" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5">Ø2.500 OD | BORE Ø1.625 ±.002</text>
        </g>

        <g transform="translate(465, 110)">
          <path d="M 0 0 L 180 0 L 180 42 L 235 42 L 235 148 L 180 148 L 180 190 L 0 190 Z" fill="#102948" fill-opacity="0.65" stroke="#f8fafc" stroke-width="2.2"/>
          <rect x="0" y="54" width="145" height="82" fill="#0b192c" stroke="#cbd5e1" stroke-width="1.5"/>
          <rect x="145" y="72" width="90" height="46" fill="#0b192c" stroke="#34d399" stroke-width="1.5"/>
          <text x="115" y="218" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5">OAL 1.750" | 1/2-14 NPT PORT</text>
        </g>

        <g transform="translate(466, 378)">
          <rect x="0" y="0" width="326" height="114" fill="#0d2038" stroke="#60a5fa" stroke-width="1.5"/>
          <line x1="0" y1="36" x2="326" y2="36" stroke="#60a5fa" stroke-width="1"/>
          <line x1="0" y1="74" x2="326" y2="74" stroke="#60a5fa" stroke-width="1"/>
          <line x1="178" y1="36" x2="178" y2="114" stroke="#60a5fa" stroke-width="1"/>
          <text x="10" y="14" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">PART TITLE</text>
          <text x="10" y="29" fill="#ffffff" font-family="Inter, sans-serif" font-size="12.5" font-weight="700">304 STAINLESS SENSOR HOUSING</text>
          <text x="10" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">MATERIAL</text>
          <text x="10" y="65" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">304 STAINLESS STEEL</text>
          <text x="188" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">FINISH</text>
          <text x="188" y="65" fill="#f8fafc" font-family="JetBrains Mono, monospace" font-size="10">PASSIVATE ASTM A967</text>
          <text x="10" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">DWG NO.</text>
          <text x="10" y="104" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">HSG-304-118 REV B</text>
          <text x="188" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">CUSTOMER</text>
          <text x="188" y="104" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="10">MERIDIAN FLOW</text>
        </g>
      </svg>
    `,
  },
  {
    id: 'flg-4140-209',
    badge: 'Alloy Steel Sample',
    shortTitle: '4140 Steel Drive Flange',
    fileName: 'FLG-4140-209_RevA_Drive_Flange.pdf',
    extracted: {
      partName: '4140 Alloy Steel Drive Flange',
      partNumber: 'FLG-4140-209',
      revision: 'A',
      customerName: 'Titan Automation Co.',
      material: '4140 Alloy Steel',
      stockDimensions: '3.750" x 3.750" x 1.125"',
      tolerances: '±0.001" pilot Ø | ±0.005" general',
      surfaceFinish: '63 Ra',
      finish: 'Black Oxide',
      quantities: [10, 50, 100],
      notes:
        '6x Ø0.332 bolt circle Ø3.000; 0.250" keyway broached/milled; Black Oxide per MIL-DTL-13924.',
    },
    svg: `
      <svg viewBox="0 0 820 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Engineering Blueprint FLG-4140-209 Drive Flange">
        <defs>
          <pattern id="bp-grid-3" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e3a5f" stroke-width="0.6" opacity="0.45"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="820" height="520" fill="#0b192c"/>
        <rect x="14" y="14" width="792" height="492" fill="url(#bp-grid-3)" stroke="#60a5fa" stroke-width="1.8"/>
        <text x="54" y="52" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="11">FLANGE FACE VIEW — 4140 PRE-HARDENED</text>

        <g transform="translate(235, 215)">
          <circle cx="0" cy="0" r="122" fill="#102948" fill-opacity="0.65" stroke="#f8fafc" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="94" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="8 4"/>
          <circle cx="0" cy="0" r="56" fill="none" stroke="#cbd5e1" stroke-width="1.6"/>
          <circle cx="0" cy="0" r="34" fill="#0b192c" stroke="#f8fafc" stroke-width="2.2"/>
          <!-- Keyway -->
          <rect x="-8" y="-44" width="16" height="14" fill="#0b192c" stroke="#34d399" stroke-width="1.8"/>
          <!-- 6x Bolt Circle -->
          <g fill="#0b192c" stroke="#f8fafc" stroke-width="1.8">
            <circle cx="94" cy="0" r="9"/>
            <circle cx="47" cy="81" r="9"/>
            <circle cx="-47" cy="81" r="9"/>
            <circle cx="-94" cy="0" r="9"/>
            <circle cx="-47" cy="-81" r="9"/>
            <circle cx="47" cy="-81" r="9"/>
          </g>
          <text x="0" y="152" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11">Ø3.750 OD | 6X Ø0.332 ON Ø3.000 BC | 0.250 KEYWAY</text>
        </g>

        <g transform="translate(466, 378)">
          <rect x="0" y="0" width="326" height="114" fill="#0d2038" stroke="#60a5fa" stroke-width="1.5"/>
          <line x1="0" y1="36" x2="326" y2="36" stroke="#60a5fa" stroke-width="1"/>
          <line x1="0" y1="74" x2="326" y2="74" stroke="#60a5fa" stroke-width="1"/>
          <line x1="178" y1="36" x2="178" y2="114" stroke="#60a5fa" stroke-width="1"/>
          <text x="10" y="14" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">PART TITLE</text>
          <text x="10" y="29" fill="#ffffff" font-family="Inter, sans-serif" font-size="12.5" font-weight="700">4140 ALLOY STEEL DRIVE FLANGE</text>
          <text x="10" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">MATERIAL</text>
          <text x="10" y="65" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">4140 ALLOY STEEL</text>
          <text x="188" y="50" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">FINISH</text>
          <text x="188" y="65" fill="#f8fafc" font-family="JetBrains Mono, monospace" font-size="10">BLACK OXIDE</text>
          <text x="10" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">DWG NO.</text>
          <text x="10" y="104" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">FLG-4140-209 REV A</text>
          <text x="188" y="88" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="8.5">CUSTOMER</text>
          <text x="188" y="104" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="10">TITAN AUTOMATION</text>
        </g>
      </svg>
    `,
  },
];
