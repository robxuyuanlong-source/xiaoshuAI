import { buildInteractiveShell } from './base.ts';
import { buildTransferFunctionTemplateScript } from './transferFunctionTemplateScript.ts';

interface TransferFunctionConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'underdamped' || value === 'overdamped' ? value : 'first-order';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">系统类型</label>
        <select id="preset">
          <option value="first-order">一阶系统</option>
          <option value="underdamped">欠阻尼二阶系统</option>
          <option value="overdamped">过阻尼二阶系统</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="parameter-label">时间常数 τ</span>
          <span class="slider-value" id="value-parameter"></span>
        </div>
        <input id="slider-parameter" max="3" min="0.3" step="0.05" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察时长 T</span>
          <span class="slider-value" id="value-horizon"></span>
        </div>
        <input id="slider-horizon" max="12" min="3" step="0.2" type="range" value="8" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前传递函数</div>
        <div class="metric-value" id="transfer-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">极点位置</div>
        <div class="metric-value" id="pole-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">阶跃响应判断</div>
        <div class="metric-value" id="response-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="传递函数响应画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>单位阶跃输入</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>系统输出 y(t)</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>s 平面极点</span>
  </div>
`;

export function renderTransferFunctionTemplate(config: TransferFunctionConfig) {
  const title = config.title?.trim() || '传递函数与系统响应实验';
  const subtitle =
    config.subtitle?.trim() ||
    '把传递函数的极点位置和阶跃响应曲线放在同一张图里，看 s 平面里的点为什么会决定时间域里的快慢与振荡。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定系统类型，只调参数，看看极点往左还是往右、有没有虚部，分别会怎样改变响应速度和振荡。';
  const focus =
    config.focus?.trim() ||
    '把传递函数、极点位置和阶跃响应曲线如何互相对应放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildTransferFunctionTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
