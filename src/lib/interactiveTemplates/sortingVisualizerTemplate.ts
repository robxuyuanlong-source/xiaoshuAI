import { buildInteractiveShell, toScriptValue } from './base.ts';

interface SortingVisualizerConfig {
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'selection' || value === 'insertion' ? value : 'bubble';
}

export function renderSortingVisualizerTemplate(config: SortingVisualizerConfig) {
  const title = config.title?.trim() || '排序过程观察台';
  const subtitle =
    config.subtitle?.trim() ||
    '单步查看比较、交换和已排序区间，理解排序不是魔法，而是很多次局部决策累积出来的。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先看同一组数据在不同算法下，谁更早锁定最小值，谁更依赖局部交换。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="sorting-preset">排序算法</label>
        <select id="sorting-preset">
          <option value="bubble">冒泡排序</option>
          <option value="selection">选择排序</option>
          <option value="insertion">插入排序</option>
        </select>
      </div>
      <div class="field">
        <label for="sorting-speed">播放速度</label>
        <input id="sorting-speed" max="1200" min="250" step="50" type="range" value="700" />
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="sorting-play" type="button">开始 / 暂停</button>
        <button id="sorting-step" type="button">单步推进</button>
        <button id="sorting-reset" type="button">重置本轮</button>
        <button id="sorting-shuffle" type="button">换一组数组</button>
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">排序信息</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">算法复杂度</div>
        <div class="metric-value" id="sorting-complexity"></div>
      </div>
      <div class="metric">
        <div class="metric-label">当前数组</div>
        <div class="metric-value" id="sorting-array"></div>
      </div>
      <div class="metric">
        <div class="metric-label">当前动作</div>
        <div class="metric-value" id="sorting-description"></div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">排序过程画布</h2>
    <svg id="sorting-canvas" viewBox="0 0 720 360" aria-label="排序过程画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>未处理</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前比较</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>已确定位置</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('sorting-preset');
    const speedEl = document.getElementById('sorting-speed');
    const playButton = document.getElementById('sorting-play');
    const stepButton = document.getElementById('sorting-step');
    const resetButton = document.getElementById('sorting-reset');
    const shuffleButton = document.getElementById('sorting-shuffle');
    const complexityEl = document.getElementById('sorting-complexity');
    const arrayEl = document.getElementById('sorting-array');
    const descriptionEl = document.getElementById('sorting-description');
    const canvas = document.getElementById('sorting-canvas');
    const width = 720;
    const height = 360;
    const padding = 34;
    const presets = {
      bubble: { label: '冒泡排序', complexity: '时间 O(n²) · 空间 O(1)' },
      selection: { label: '选择排序', complexity: '时间 O(n²) · 空间 O(1)' },
      insertion: { label: '插入排序', complexity: '时间 O(n²) · 空间 O(1)' },
    };
    const seedArrays = [
      [7, 3, 9, 2, 5, 8, 1, 6],
      [4, 10, 2, 9, 1, 7, 6, 3],
      [8, 1, 5, 3, 9, 2, 7, 4],
    ];
    const state = { index: 0, playing: false, steps: [], values: seedArrays[0].slice(), timer: null };
    const initialPreset = ${toScriptValue(initialPreset)};

    function cloneStep(values, description, active, sorted) {
      return { values: values.slice(), description, active: active.slice(), sorted: sorted.slice() };
    }

    function buildBubbleSteps(values) {
      const arr = values.slice();
      const steps = [cloneStep(arr, '先观察原始数组，未排序区间还没有开始收缩。', [], [])];
      for (let end = arr.length - 1; end > 0; end -= 1) {
        for (let index = 0; index < end; index += 1) {
          steps.push(cloneStep(arr, '比较相邻元素，较大的值会继续向右冒。', [index, index + 1], []));
          if (arr[index] > arr[index + 1]) {
            const current = arr[index];
            arr[index] = arr[index + 1];
            arr[index + 1] = current;
            steps.push(cloneStep(arr, '发生交换：把更大的元素往右推一格。', [index, index + 1], []));
          }
        }
        const sorted = [];
        for (let index = end; index < arr.length; index += 1) {
          sorted.push(index);
        }
        steps.push(cloneStep(arr, '本轮结束，最右侧元素已经落到最终位置。', [], sorted));
      }
      return steps.concat(cloneStep(arr, '全部比较完成，整个数组已经有序。', [], arr.map((_, index) => index)));
    }

    function buildSelectionSteps(values) {
      const arr = values.slice();
      const steps = [cloneStep(arr, '先固定左端边界，再去未排序区间里找最小值。', [], [])];
      for (let start = 0; start < arr.length - 1; start += 1) {
        let minIndex = start;
        steps.push(cloneStep(arr, '把当前位置先当作候选最小值。', [start], arr.slice(0, start).map((_, index) => index)));
        for (let scan = start + 1; scan < arr.length; scan += 1) {
          steps.push(cloneStep(arr, '继续扫描未排序区间，更新当前最小值候选。', [minIndex, scan], arr.slice(0, start).map((_, index) => index)));
          if (arr[scan] < arr[minIndex]) {
            minIndex = scan;
            steps.push(cloneStep(arr, '找到更小的元素，刷新候选最小值位置。', [start, minIndex], arr.slice(0, start).map((_, index) => index)));
          }
        }
        if (minIndex !== start) {
          const current = arr[start];
          arr[start] = arr[minIndex];
          arr[minIndex] = current;
          steps.push(cloneStep(arr, '把本轮最小值交换到左侧边界。', [start, minIndex], arr.slice(0, start).map((_, index) => index)));
        }
        steps.push(cloneStep(arr, '左侧已排序区间向右扩张了一格。', [], arr.slice(0, start + 1).map((_, index) => index)));
      }
      return steps.concat(cloneStep(arr, '全部比较完成，整个数组已经有序。', [], arr.map((_, index) => index)));
    }

    function buildInsertionSteps(values) {
      const arr = values.slice();
      const steps = [cloneStep(arr, '默认把第一个元素看成已排序区间。', [], [0])];
      for (let index = 1; index < arr.length; index += 1) {
        const current = arr[index];
        let position = index - 1;
        steps.push(cloneStep(arr, '取出当前元素，尝试把它插入左侧有序区间。', [index], arr.slice(0, index).map((_, itemIndex) => itemIndex)));
        while (position >= 0 && arr[position] > current) {
          arr[position + 1] = arr[position];
          steps.push(cloneStep(arr, '当前元素比左侧小，需要把较大元素整体右移。', [position, position + 1], arr.slice(0, index).map((_, itemIndex) => itemIndex)));
          position -= 1;
        }
        arr[position + 1] = current;
        steps.push(cloneStep(arr, '把当前元素插入空出来的位置。', [position + 1], arr.slice(0, index + 1).map((_, itemIndex) => itemIndex)));
      }
      return steps.concat(cloneStep(arr, '全部插入完成，整个数组已经有序。', [], arr.map((_, index) => index)));
    }

    function buildSteps(preset, values) {
      if (preset === 'selection') {
        return buildSelectionSteps(values);
      }
      if (preset === 'insertion') {
        return buildInsertionSteps(values);
      }
      return buildBubbleSteps(values);
    }

    function randomizeValues() {
      return seedArrays[Math.floor(Math.random() * seedArrays.length)].slice();
    }

    function stopPlayback() {
      state.playing = false;
      playButton.textContent = '开始 / 暂停';
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
    }

    function rebuild(keepValues) {
      stopPlayback();
      if (!keepValues) {
        state.values = randomizeValues();
      }
      state.index = 0;
      state.steps = buildSteps(presetEl.value, state.values);
      draw();
    }

    function draw() {
      const step = state.steps[Math.min(state.index, state.steps.length - 1)];
      const preset = presets[presetEl.value];
      const maxValue = Math.max(...step.values, 1);
      complexityEl.textContent = preset.label + ' · ' + preset.complexity;
      arrayEl.textContent = '[' + step.values.join(', ') + ']';
      descriptionEl.textContent = '第 ' + (Math.min(state.index, state.steps.length - 1) + 1) + ' / ' + state.steps.length + ' 步：' + step.description;
      const barWidth = (width - padding * 2) / step.values.length - 10;
      const bars = step.values.map((value, index) => {
        const barHeight = ((height - padding * 2) * value) / maxValue;
        const x = padding + index * (barWidth + 10);
        const y = height - padding - barHeight;
        const fill = step.sorted.includes(index) ? '#0f9d7a' : step.active.includes(index) ? '#d97706' : '#2457d6';
        return [
          '<rect x="' + x + '" y="' + y + '" width="' + barWidth + '" height="' + barHeight + '" rx="14" fill="' + fill + '" opacity="0.92" />',
          '<text x="' + (x + barWidth / 2) + '" y="' + (y - 10) + '" fill="#172033" font-size="13" font-weight="700" text-anchor="middle">' + value + '</text>',
          '<text x="' + (x + barWidth / 2) + '" y="' + (height - padding + 20) + '" fill="#62708d" font-size="12" text-anchor="middle">' + index + '</text>',
        ].join('');
      });
      canvas.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="22" fill="rgba(255,255,255,0.52)" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + (height - padding) + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.16)" stroke-width="2" />',
        ...bars,
      ].join('');
    }

    function stepForward() {
      if (state.index >= state.steps.length - 1) {
        stopPlayback();
        draw();
        return;
      }
      state.index += 1;
      draw();
    }

    function togglePlayback() {
      if (state.playing) {
        stopPlayback();
        return;
      }
      state.playing = true;
      playButton.textContent = '暂停播放';
      state.timer = setInterval(stepForward, Number(speedEl.value));
    }

    presetEl.value = initialPreset;
    presetEl.addEventListener('change', () => rebuild(true));
    speedEl.addEventListener('input', () => {
      if (state.playing) {
        stopPlayback();
        togglePlayback();
      }
    });
    playButton.addEventListener('click', togglePlayback);
    stepButton.addEventListener('click', stepForward);
    resetButton.addEventListener('click', () => rebuild(true));
    shuffleButton.addEventListener('click', () => rebuild(false));
    rebuild(true);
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
