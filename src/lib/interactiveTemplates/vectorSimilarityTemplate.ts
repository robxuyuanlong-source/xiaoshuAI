import { buildInteractiveShell } from './base.ts';
import { buildVectorSimilarityTemplateScript } from './vectorSimilarityTemplateScript.ts';

interface VectorSimilarityConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'topical' || value === 'unrelated' || value === 'opposite'
    ? value
    : 'related';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">语义场景</label>
        <select id="preset">
          <option value="related">近义 / 高相似</option>
          <option value="topical">主题相关</option>
          <option value="unrelated">弱相关 / 正交</option>
          <option value="opposite">方向相反</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>夹角 θ</span>
          <span class="slider-value" id="value-angle"></span>
        </div>
        <input id="slider-angle" max="180" min="0" step="1" type="range" value="24" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>候选向量长度</span>
          <span class="slider-value" id="value-length"></span>
        </div>
        <input id="slider-length" max="1.8" min="0.6" step="0.05" type="range" value="1.15" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前词对</div>
        <div class="metric-value" id="pair-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">余弦相似度</div>
        <div class="metric-value" id="cosine-value"></div>
      </div>
      <div class="metric">
        <div class="metric-label">点积与投影</div>
        <div class="metric-value" id="dot-value"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;
}

const stageHtml = `
  <h2 class="panel-title">主画布</h2>
  <svg id="graph" viewBox="0 0 720 420" aria-label="向量相似度画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>基准向量</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>候选向量</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>投影与相似方向</span>
  </div>
`;

export function renderVectorSimilarityTemplate(config: VectorSimilarityConfig) {
  const title = config.title?.trim() || '向量相似度与词嵌入实验';
  const subtitle =
    config.subtitle?.trim() ||
    '调节夹角和向量长度，观察点积、投影长度与余弦相似度如何一起变化。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定长度，只把夹角从小拉到大，看看“方向是否接近”会怎样改变相似度判断。';
  const focus =
    config.focus?.trim() ||
    '把几何方向、点积数值和“词义是否接近”的直觉绑定在同一张图上看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildVectorSimilarityTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
