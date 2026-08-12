interface InteractiveShellOptions {
  controlsHtml: string;
  eyebrow?: string;
  footerNote: string;
  script: string;
  stageHtml: string;
  subtitle: string;
  title: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toScriptValue(value: unknown) {
  return JSON.stringify(value);
}

export function buildInteractiveShell({
  controlsHtml,
  eyebrow = 'Interactive Math Lab',
  footerNote,
  script,
  stageHtml,
  subtitle,
  title,
}: InteractiveShellOptions) {
  return `
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f7f5ef;
        --panel: rgba(255, 255, 255, 0.84);
        --panel-strong: #ffffff;
        --ink: #172033;
        --muted: #62708d;
        --line: rgba(29, 48, 83, 0.12);
        --accent: #2457d6;
        --accent-soft: rgba(36, 87, 214, 0.12);
        --accent-2: #0f9d7a;
        --accent-3: #d97706;
        --shadow: 0 18px 40px rgba(23, 32, 51, 0.08);
        font-family: "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 20px;
        background:
          radial-gradient(circle at top left, rgba(36, 87, 214, 0.08), transparent 34%),
          linear-gradient(180deg, #f9f8f2, #f2efe7 68%, #ece8df);
        color: var(--ink);
      }

      .shell {
        display: grid;
        gap: 16px;
      }

      .hero,
      .controls,
      .stage,
      .note {
        border: 1px solid var(--line);
        border-radius: 24px;
        background: var(--panel);
        box-shadow: var(--shadow);
      }

      .hero {
        padding: 18px 20px;
      }

      .eyebrow {
        color: var(--accent);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
      }

      h1 {
        margin: 10px 0 0;
        font-size: 28px;
        line-height: 1.2;
      }

      .subtitle {
        margin: 10px 0 0;
        color: var(--muted);
        line-height: 1.7;
        font-size: 14px;
      }

      .workspace {
        display: grid;
        gap: 16px;
        grid-template-columns: minmax(250px, 300px) minmax(0, 1fr);
      }

      .controls,
      .stage {
        padding: 18px;
      }

      .panel-title {
        margin: 0 0 14px;
        font-size: 15px;
        font-weight: 700;
      }

      .control-stack,
      .metric-stack {
        display: grid;
        gap: 12px;
      }

      .field {
        display: grid;
        gap: 8px;
      }

      .field label,
      .metric-label {
        color: var(--muted);
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.03em;
      }

      select,
      input[type="text"],
      input[type="range"] {
        width: 100%;
      }

      select,
      input[type="text"] {
        border: 1px solid rgba(36, 87, 214, 0.16);
        border-radius: 14px;
        background: var(--panel-strong);
        color: var(--ink);
        padding: 10px 12px;
        font: inherit;
      }

      input[type="range"] {
        accent-color: var(--accent);
      }

      button {
        border: 1px solid rgba(36, 87, 214, 0.14);
        border-radius: 14px;
        background: var(--panel-strong);
        color: var(--ink);
        cursor: pointer;
        font: inherit;
        font-weight: 600;
        padding: 10px 14px;
      }

      .slider-row {
        display: grid;
        gap: 8px;
      }

      .slider-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
      }

      .slider-value {
        color: var(--accent);
        font-weight: 700;
      }

      .metric {
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(36, 87, 214, 0.08);
        padding: 12px 14px;
      }

      .metric-value {
        margin-top: 6px;
        font-size: 15px;
        font-weight: 700;
        line-height: 1.5;
      }

      .stage svg {
        display: block;
        width: 100%;
        height: auto;
      }

      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 10px 14px;
        margin-top: 14px;
        color: var(--muted);
        font-size: 12px;
      }

      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      .legend-chip {
        width: 14px;
        height: 14px;
        border-radius: 999px;
      }

      .note {
        padding: 14px 18px;
        color: var(--muted);
        font-size: 13px;
        line-height: 1.7;
      }

      @media (max-width: 820px) {
        body {
          padding: 14px;
        }

        .workspace {
          grid-template-columns: 1fr;
        }

        h1 {
          font-size: 24px;
        }
      }
    </style>
  </head>
  <body>
    <div class="shell">
      <section class="hero">
        <div class="eyebrow">${escapeHtml(eyebrow)}</div>
        <h1>${escapeHtml(title)}</h1>
        <p class="subtitle">${escapeHtml(subtitle)}</p>
      </section>
      <div class="workspace">
        <section class="controls">
          ${controlsHtml}
        </section>
        <section class="stage">
          ${stageHtml}
        </section>
      </div>
      <section class="note">${escapeHtml(footerNote)}</section>
    </div>
    <script>
      ${script}
    </script>
  </body>
</html>
  `.trim();
}
