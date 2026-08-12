import { buildInteractiveShell, toScriptValue } from './base.ts';

interface GraphTraversalConfig {
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'dfs' || value === 'dijkstra' ? value : 'bfs';
}

export function renderGraphTraversalTemplate(config: GraphTraversalConfig) {
  const title = config.title?.trim() || '图遍历观察台';
  const subtitle =
    config.subtitle?.trim() ||
    '把图结构、当前节点、访问顺序和辅助结构放在一起看，理解为什么下一步会走到那个节点。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：切换 BFS、DFS 和最短路，比较“下一步选择规则”如何改写整个访问顺序。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="graph-preset">遍历模式</label>
        <select id="graph-preset">
          <option value="bfs">广度优先 BFS</option>
          <option value="dfs">深度优先 DFS</option>
          <option value="dijkstra">最短路 Dijkstra</option>
        </select>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="graph-play" type="button">开始 / 暂停</button>
        <button id="graph-step" type="button">单步推进</button>
        <button id="graph-reset" type="button">回到起点</button>
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">辅助结构</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前节点</div>
        <div class="metric-value" id="graph-current"></div>
      </div>
      <div class="metric">
        <div class="metric-label">辅助结构</div>
        <div class="metric-value" id="graph-frontier"></div>
      </div>
      <div class="metric">
        <div class="metric-label">访问说明</div>
        <div class="metric-value" id="graph-description"></div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">图遍历画布</h2>
    <svg id="graph-canvas" viewBox="0 0 720 400" aria-label="图遍历画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>候选节点</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前节点</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>已访问</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('graph-preset');
    const playButton = document.getElementById('graph-play');
    const stepButton = document.getElementById('graph-step');
    const resetButton = document.getElementById('graph-reset');
    const currentEl = document.getElementById('graph-current');
    const frontierEl = document.getElementById('graph-frontier');
    const descriptionEl = document.getElementById('graph-description');
    const canvas = document.getElementById('graph-canvas');
    const nodes = {
      A: { x: 110, y: 110 }, B: { x: 280, y: 80 }, C: { x: 280, y: 220 },
      D: { x: 450, y: 80 }, E: { x: 450, y: 220 }, F: { x: 610, y: 150 },
    };
    const edges = [
      ['A', 'B', 2], ['A', 'C', 1], ['B', 'D', 3],
      ['B', 'E', 4], ['C', 'E', 2], ['D', 'F', 2], ['E', 'F', 1],
    ];
    const adjacency = {
      A: ['B', 'C'], B: ['D', 'E'], C: ['E'], D: ['F'], E: ['F'], F: [],
    };
    const state = { index: 0, playing: false, steps: [], timer: null };
    const initialPreset = ${toScriptValue(initialPreset)};

    function pushStep(steps, description, current, frontier, visited, distances, order) {
      steps.push({
        current,
        description,
        distances: { ...distances },
        frontier: frontier.slice(),
        order: order.slice(),
        visited: visited.slice(),
      });
    }

    function buildBfsSteps() {
      const steps = [];
      const queue = ['A'];
      const seen = new Set(['A']);
      const visited = [];
      pushStep(steps, '起点 A 先入队，BFS 会按层展开。', null, queue, visited, {}, []);
      while (queue.length) {
        const current = queue.shift();
        visited.push(current);
        pushStep(steps, '出队一个节点，先访问它，再把下一层邻居依次放到队尾。', current, queue, visited, {}, visited);
        adjacency[current].forEach((neighbor) => {
          if (seen.has(neighbor)) {
            return;
          }
          seen.add(neighbor);
          queue.push(neighbor);
          pushStep(steps, '把未访问邻居入队，保持“谁先进入队列谁先扩张”。', current, queue, visited, {}, visited);
        });
      }
      pushStep(steps, '队列清空，BFS 已把所有能到达的节点按层访问完。', null, [], visited, {}, visited);
      return steps;
    }

    function buildDfsSteps() {
      const steps = [];
      const stack = ['A'];
      const seen = new Set(['A']);
      const visited = [];
      pushStep(steps, '起点 A 先入栈，DFS 会优先沿着一条路走深。', null, stack, visited, {}, []);
      while (stack.length) {
        const current = stack.pop();
        visited.push(current);
        pushStep(steps, '弹出栈顶节点，继续优先探索它最新压入的分支。', current, stack, visited, {}, visited);
        adjacency[current].slice().reverse().forEach((neighbor) => {
          if (seen.has(neighbor)) {
            return;
          }
          seen.add(neighbor);
          stack.push(neighbor);
          pushStep(steps, '把邻居压栈，后压入的节点会先被访问。', current, stack, visited, {}, visited);
        });
      }
      pushStep(steps, '栈清空，DFS 已沿不同分支依次回溯完成。', null, [], visited, {}, visited);
      return steps;
    }

    function buildDijkstraSteps() {
      const steps = [];
      const queue = [{ node: 'A', dist: 0 }];
      const distances = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity, F: Infinity };
      const settled = [];
      pushStep(steps, '起点距离记为 0，优先队列里先放入 A。', null, ['A(0)'], settled, distances, []);
      while (queue.length) {
        queue.sort((left, right) => left.dist - right.dist);
        const next = queue.shift();
        if (settled.includes(next.node)) {
          continue;
        }
        settled.push(next.node);
        pushStep(steps, '每一步都取当前距离最小的候选点，把它的最短路先固定下来。', next.node, queue.map((item) => item.node + '(' + item.dist + ')'), settled, distances, settled);
        edges.forEach(([from, to, weight]) => {
          if (from !== next.node) {
            return;
          }
          const candidate = next.dist + weight;
          if (candidate >= distances[to]) {
            return;
          }
          distances[to] = candidate;
          queue.push({ node: to, dist: candidate });
          pushStep(steps, '用当前节点松弛邻边，看看能不能把邻居距离再缩短。', next.node, queue.map((item) => item.node + '(' + item.dist + ')'), settled, distances, settled);
        });
      }
      pushStep(steps, '所有候选点都处理完，最短路距离已经稳定。', null, [], settled, distances, settled);
      return steps;
    }

    function buildSteps(preset) {
      if (preset === 'dfs') {
        return buildDfsSteps();
      }
      if (preset === 'dijkstra') {
        return buildDijkstraSteps();
      }
      return buildBfsSteps();
    }

    function stopPlayback() {
      state.playing = false;
      playButton.textContent = '开始 / 暂停';
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
    }

    function draw() {
      const step = state.steps[Math.min(state.index, state.steps.length - 1)];
      currentEl.textContent = step.current || '等待下一步';
      frontierEl.textContent = step.frontier.length ? step.frontier.join(' → ') : '辅助结构已清空';
      const distanceText = Object.entries(step.distances)
        .filter(([, value]) => value !== Infinity)
        .map(([node, value]) => node + ':' + value)
        .join(' · ');
      descriptionEl.textContent = step.description + (distanceText ? ' 当前最短路：' + distanceText : '');
      const edgeMarks = edges.map(([from, to, weight]) => {
        const start = nodes[from];
        const end = nodes[to];
        return [
          '<line x1="' + start.x + '" y1="' + start.y + '" x2="' + end.x + '" y2="' + end.y + '" stroke="rgba(23,32,51,0.18)" stroke-width="4" />',
          '<text x="' + ((start.x + end.x) / 2) + '" y="' + ((start.y + end.y) / 2 - 10) + '" fill="#62708d" font-size="12" text-anchor="middle">' + weight + '</text>',
        ].join('');
      });
      const nodeMarks = Object.entries(nodes).map(([name, point]) => {
        const isVisited = step.visited.includes(name);
        const isFrontier = step.frontier.some((value) => value.startsWith(name));
        const fill = step.current === name ? '#d97706' : isVisited ? '#0f9d7a' : isFrontier ? '#2457d6' : '#ffffff';
        const textFill = fill === '#ffffff' ? '#172033' : '#ffffff';
        return [
          '<circle cx="' + point.x + '" cy="' + point.y + '" r="34" fill="' + fill + '" stroke="rgba(23,32,51,0.16)" stroke-width="2" />',
          '<text x="' + point.x + '" y="' + (point.y + 5) + '" fill="' + textFill + '" font-size="20" font-weight="700" text-anchor="middle">' + name + '</text>',
        ].join('');
      });
      canvas.innerHTML = [
        '<rect x="0" y="0" width="720" height="400" rx="22" fill="rgba(255,255,255,0.52)" />',
        ...edgeMarks,
        ...nodeMarks,
        '<text x="40" y="360" fill="#62708d" font-size="13">访问顺序：' + (step.order.length ? step.order.join(' → ') : '还没开始') + '</text>',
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
      state.timer = setInterval(stepForward, 900);
    }

    function rebuild() {
      stopPlayback();
      state.index = 0;
      state.steps = buildSteps(presetEl.value);
      draw();
    }

    presetEl.value = initialPreset;
    presetEl.addEventListener('change', rebuild);
    playButton.addEventListener('click', togglePlayback);
    stepButton.addEventListener('click', stepForward);
    resetButton.addEventListener('click', rebuild);
    rebuild();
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
