import { buildInteractiveShell, toScriptValue } from './base.ts';

interface CnnOverfittingConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

type CnnIntervention = 'augmentation' | 'baseline' | 'dropout' | 'weight-decay';

const STAGE_HTML = `
  <style>
    .simulation-note {
      color: #7a4c2d;
      font-size: 12px;
      font-weight: 700;
      margin: -4px 0 12px;
    }
    .cnn-metrics {
      display: grid;
      gap: 10px;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      margin-top: 14px;
    }
    @media (max-width: 620px) {
      .cnn-metrics { grid-template-columns: 1fr; }
    }
  </style>
  <h2 class="panel-title">训练 / 验证准确率</h2>
  <div class="simulation-note">教学模拟数据 · 用于理解诊断方法，不代表真实训练结果</div>
  <svg id="cnn-chart" viewBox="0 0 720 390" aria-label="CNN 训练与验证准确率曲线"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>训练准确率</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>验证准确率</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>最佳验证轮次</span>
  </div>
  <div class="cnn-metrics">
    <div class="metric">
      <div class="metric-label">最佳验证准确率</div>
      <div class="metric-value" id="best-validation"></div>
    </div>
    <div class="metric">
      <div class="metric-label">末轮泛化间隙</div>
      <div class="metric-value" id="generalization-gap"></div>
    </div>
    <div class="metric">
      <div class="metric-label">下一步</div>
      <div class="metric-value" id="next-step"></div>
    </div>
  </div>
`;

const CHART_SCRIPT = `
  const interventionEl = document.getElementById('intervention');
  const strengthEl = document.getElementById('strength');
  const strengthValueEl = document.getElementById('strength-value');
  const chartEl = document.getElementById('cnn-chart');
  const bestValidationEl = document.getElementById('best-validation');
  const generalizationGapEl = document.getElementById('generalization-gap');
  const nextStepEl = document.getElementById('next-step');
  const width = 720;
  const height = 390;
  const left = 54;
  const right = 24;
  const chartTop = 24;
  const bottom = 46;
  const yMin = 45;
  const yMax = 100;
  const specs = {
    baseline: { label: '基线', trainPenalty: 0, validationGain: 0, next: '先核对数据隔离与 eval 模式' },
    augmentation: { label: '数据增强', trainPenalty: 4.5, validationGain: 9.5, next: '确认验证集未使用随机增强' },
    'weight-decay': { label: '权重衰减', trainPenalty: 3, validationGain: 7, next: '记录系数，并与基线单独比较' },
    dropout: { label: 'Dropout', trainPenalty: 5.5, validationGain: 8, next: '同时检查 train/eval 模式切换' },
  };

  function xToSvg(epoch) {
    return left + ((epoch - 1) / 19) * (width - left - right);
  }

  function yToSvg(value) {
    return chartTop + ((yMax - value) / (yMax - yMin)) * (height - chartTop - bottom);
  }

  function clamp(value) {
    return Math.max(yMin, Math.min(yMax, value));
  }

  function buildSeries(intervention, strength) {
    const spec = specs[intervention];
    const factor = intervention === 'baseline' ? 0 : strength / 100;
    return Array.from({ length: 20 }, (_, index) => {
      const epoch = index + 1;
      const maturity = 1 - Math.exp(-epoch / 5.2);
      const trainBase = 49 + 47 * maturity;
      const validationBase = 48 + 31 * maturity - Math.max(0, epoch - 9) * 0.82;
      return {
        epoch,
        train: clamp(trainBase - spec.trainPenalty * factor * maturity),
        validation: clamp(validationBase + spec.validationGain * factor * maturity),
      };
    });
  }

  function linePath(series, key) {
    return series.map((point, index) => {
      const command = index === 0 ? 'M' : 'L';
      return command + ' ' + xToSvg(point.epoch).toFixed(1) + ' ' + yToSvg(point[key]).toFixed(1);
    }).join(' ');
  }

  function draw() {
    const intervention = interventionEl.value;
    const strength = Number(strengthEl.value);
    const series = buildSeries(intervention, strength);
    const best = series.reduce((current, point) => point.validation > current.validation ? point : current);
    const finalPoint = series[series.length - 1];
    const gap = Math.max(0, finalPoint.train - finalPoint.validation);
    const spec = specs[intervention];
    const grid = [];

    for (let value = 50; value <= 100; value += 10) {
      const y = yToSvg(value);
      grid.push('<line x1="' + left + '" x2="' + (width - right) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(23,32,51,0.09)" />');
      grid.push('<text x="' + (left - 10) + '" y="' + (y + 4) + '" text-anchor="end" fill="#62708d" font-size="11">' + value + '%</text>');
    }
    [1, 5, 10, 15, 20].forEach((epoch) => {
      const x = xToSvg(epoch);
      grid.push('<text x="' + x + '" y="' + (height - 16) + '" text-anchor="middle" fill="#62708d" font-size="11">' + epoch + '</text>');
    });

    chartEl.innerHTML = [
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="18" fill="rgba(255,255,255,0.58)" />',
      ...grid,
      '<line x1="' + left + '" x2="' + left + '" y1="' + chartTop + '" y2="' + (height - bottom) + '" stroke="#8a94a8" />',
      '<line x1="' + left + '" x2="' + (width - right) + '" y1="' + (height - bottom) + '" y2="' + (height - bottom) + '" stroke="#8a94a8" />',
      '<text x="' + ((left + width - right) / 2) + '" y="' + (height - 2) + '" text-anchor="middle" fill="#62708d" font-size="12">Epoch</text>',
      '<path d="' + linePath(series, 'train') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />',
      '<path d="' + linePath(series, 'validation') + '" fill="none" stroke="#0f9d7a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />',
      '<line x1="' + xToSvg(best.epoch) + '" x2="' + xToSvg(best.epoch) + '" y1="' + chartTop + '" y2="' + (height - bottom) + '" stroke="#d97706" stroke-width="2" stroke-dasharray="6 5" />',
      '<circle cx="' + xToSvg(best.epoch) + '" cy="' + yToSvg(best.validation) + '" r="7" fill="#d97706" />',
      '<text x="' + (xToSvg(best.epoch) + 10) + '" y="' + (yToSvg(best.validation) - 12) + '" fill="#b35f00" font-size="12" font-weight="700">最佳轮次 ' + best.epoch + '</text>',
    ].join('');

    strengthEl.disabled = intervention === 'baseline';
    strengthValueEl.textContent = intervention === 'baseline' ? '固定' : strength + '%';
    bestValidationEl.textContent = best.validation.toFixed(1) + '% · Epoch ' + best.epoch;
    generalizationGapEl.textContent = gap.toFixed(1) + ' 个百分点';
    nextStepEl.textContent = spec.next;
  }

  interventionEl.value = initialPreset;
  interventionEl.addEventListener('change', draw);
  strengthEl.addEventListener('input', draw);
  draw();
`;

/** 将外部配置收敛到模板支持的四种方案，未知值回退到稳定基线。 */
function normalizePreset(value: string | undefined): CnnIntervention {
  if (
    value === 'augmentation' ||
    value === 'dropout' ||
    value === 'weight-decay'
  ) {
    return value;
  }
  return 'baseline';
}

/** 生成左侧诊断控制区；focus 是本轮需要保留在画布里的排查提示。 */
function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">单变量实验</h2>
    <div class="control-stack">
      <div class="field">
        <label for="intervention">本轮只改变</label>
        <select id="intervention">
          <option value="baseline">基线：不加干预</option>
          <option value="augmentation">数据增强</option>
          <option value="weight-decay">权重衰减</option>
          <option value="dropout">Dropout</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>干预强度</span>
          <span class="slider-value" id="strength-value"></span>
        </div>
        <input id="strength" max="100" min="0" step="5" type="range" value="55" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">诊断顺序</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">01 数据边界</div>
        <div class="metric-value">训练增强不能进入验证集</div>
      </div>
      <div class="metric">
        <div class="metric-label">02 运行模式</div>
        <div class="metric-value">验证前调用 model.eval()</div>
      </div>
      <div class="metric">
        <div class="metric-label">03 对照实验</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;
}

/**
 * 生成不依赖网络与第三方图表库的 CNN 过拟合教学实验。
 *
 * @param config 标题、观察任务和初始干预方案；所有字段均可省略。
 * @returns 可直接放入受限 iframe 的完整 HTML。曲线仅为确定性教学模拟，
 *          用于解释单变量实验与泛化间隙，不代表真实模型训练结果。
 */
export function renderCnnOverfittingTemplate(config: CnnOverfittingConfig) {
  const title = config.title?.trim() || 'CNN 过拟合诊断实验';
  const subtitle =
    config.subtitle?.trim() ||
    '一次只改变一个变量，比较训练曲线、验证曲线和泛化间隙。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先看基线，再分别尝试数据增强、权重衰减和 Dropout；不要同时改变多个变量。';
  const focus =
    config.focus?.trim() ||
    '先排除数据泄漏与 train/eval 模式错误，再讨论正则化强度。';
  const initialPreset = normalizePreset(config.preset);

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    eyebrow: 'Interactive AI Lab',
    footerNote,
    script: `const initialPreset = ${toScriptValue(initialPreset)};${CHART_SCRIPT}`,
    stageHtml: STAGE_HTML,
    subtitle,
    title,
  });
}
