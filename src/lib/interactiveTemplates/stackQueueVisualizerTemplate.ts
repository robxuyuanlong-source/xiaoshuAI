import { buildInteractiveShell, toScriptValue } from './base.ts';

interface StackQueueVisualizerConfig {
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'queue' ? value : 'stack';
}

export function renderStackQueueVisualizerTemplate(
  config: StackQueueVisualizerConfig,
) {
  const title = config.title?.trim() || '栈与队列观察台';
  const subtitle =
    config.subtitle?.trim() ||
    '通过同一组操作对比先进后出和先进先出，理解为什么结构规则会直接改变结果顺序。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先在栈模式连续加入 3 个元素再删除一个，然后切到队列模式重做一遍，对比谁先离开结构。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="structure-preset">结构类型</label>
        <select id="structure-preset">
          <option value="stack">栈（LIFO）</option>
          <option value="queue">队列（FIFO）</option>
        </select>
      </div>
      <div class="field">
        <label for="structure-input">待加入元素</label>
        <input id="structure-input" maxlength="10" placeholder="例如 A" type="text" />
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="structure-add" type="button">加入结构</button>
        <button id="structure-remove" type="button">移出结构</button>
        <button id="structure-example" type="button">随机示例</button>
        <button id="structure-clear" type="button">清空</button>
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">结构变化前后</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">加入 / 移出规则</div>
        <div class="metric-value" id="structure-rule"></div>
      </div>
      <div class="metric">
        <div class="metric-label">变化前</div>
        <div class="metric-value" id="structure-before"></div>
      </div>
      <div class="metric">
        <div class="metric-label">变化后</div>
        <div class="metric-value" id="structure-after"></div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">栈与队列画布</h2>
    <div id="structure-stage" style="display:grid;gap:16px;">
      <div id="structure-canvas" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;min-height:180px;padding:18px;border-radius:20px;background:rgba(255,255,255,0.72);border:1px solid rgba(36,87,214,0.08);"></div>
      <div id="structure-status" style="padding:14px 16px;border-radius:18px;background:rgba(36,87,214,0.08);color:#62708d;font-size:13px;line-height:1.7;"></div>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('structure-preset');
    const inputEl = document.getElementById('structure-input');
    const addButton = document.getElementById('structure-add');
    const removeButton = document.getElementById('structure-remove');
    const exampleButton = document.getElementById('structure-example');
    const clearButton = document.getElementById('structure-clear');
    const ruleEl = document.getElementById('structure-rule');
    const beforeEl = document.getElementById('structure-before');
    const afterEl = document.getElementById('structure-after');
    const canvas = document.getElementById('structure-canvas');
    const statusEl = document.getElementById('structure-status');
    const initialPreset = ${toScriptValue(initialPreset)};
    const examples = ['A', 'B', 'C', 'D', 'E'];
    const state = {
      before: [],
      items: initialPreset === 'queue' ? ['A', 'B'] : ['A', 'B', 'C'],
      lastAction: '先观察当前结构，理解“哪一端进、哪一端出”。',
      mode: initialPreset,
    };

    function formatItems(items) {
      return items.length ? '[' + items.join(', ') + ']' : '[]';
    }

    function getRule(mode) {
      return mode === 'queue'
        ? '队列：新元素从尾部进入，最早进入的元素最先离开。'
        : '栈：新元素压到顶部，最后进入的元素最先离开。';
    }

    function draw() {
      ruleEl.textContent = getRule(state.mode);
      beforeEl.textContent = formatItems(state.before);
      afterEl.textContent = formatItems(state.items);
      statusEl.textContent = state.lastAction;
      const cards = state.items.map((item, index) => {
        const emphasis =
          state.mode === 'stack'
            ? index === state.items.length - 1
            : index === 0;
        const label =
          state.mode === 'stack'
            ? index === state.items.length - 1 ? '栈顶' : '下层'
            : index === 0 ? '队首' : index === state.items.length - 1 ? '队尾' : '中间';
        return '<div style="min-width:78px;padding:12px 14px;border-radius:18px;background:' +
          (emphasis ? '#d97706' : '#2457d6') +
          ';color:#fff;text-align:center;box-shadow:0 12px 24px rgba(23,32,51,0.12);">' +
          '<div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.82;">' + label + '</div>' +
          '<div style="margin-top:8px;font-size:22px;font-weight:700;">' + item + '</div>' +
          '</div>';
      });
      canvas.innerHTML = cards.length
        ? cards.join('')
        : '<div style="color:#62708d;font-size:14px;">结构为空，试试先加入一个元素。</div>';
    }

    function applyOperation(type, value) {
      state.before = state.items.slice();
      if (type === 'add') {
        if (!value) {
          state.lastAction = '还没有输入元素，先写一个再加入结构。';
          draw();
          return;
        }
        state.items = state.items.concat(value);
        state.lastAction = (state.mode === 'queue' ? '入队 ' : '入栈 ') + value + '：新元素会进入结构尾端。';
      } else if (state.items.length === 0) {
        state.lastAction = '结构已经为空，没有元素可以移出。';
      } else if (state.mode === 'queue') {
        const removed = state.items[0];
        state.items = state.items.slice(1);
        state.lastAction = '出队 ' + removed + '：最早进入的元素先离开。';
      } else {
        const removed = state.items[state.items.length - 1];
        state.items = state.items.slice(0, -1);
        state.lastAction = '出栈 ' + removed + '：最后压入的元素先离开。';
      }
      draw();
    }

    presetEl.addEventListener('change', () => {
      state.mode = presetEl.value;
      state.before = state.items.slice();
      state.lastAction = '已切换结构类型，请继续观察同一组元素如何按不同规则离开。';
      draw();
    });
    addButton.addEventListener('click', () => {
      const value = inputEl.value.trim().toUpperCase();
      applyOperation('add', value);
      inputEl.value = '';
    });
    removeButton.addEventListener('click', () => applyOperation('remove'));
    exampleButton.addEventListener('click', () => {
      state.before = state.items.slice();
      state.items = examples.slice(0, Math.floor(Math.random() * 3) + 3);
      state.lastAction = '随机示例已填入：现在可以继续做加入或移出操作。';
      draw();
    });
    clearButton.addEventListener('click', () => {
      state.before = state.items.slice();
      state.items = [];
      state.lastAction = '结构已清空，可以重新开始一轮对比。';
      draw();
    });
    presetEl.value = initialPreset;
    draw();
  `;

  return buildInteractiveShell({
    controlsHtml,
    eyebrow: 'Interactive Algorithm Lab',
    footerNote,
    script,
    stageHtml,
    subtitle,
    title,
  });
}
