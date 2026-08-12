import { renderGraphTraversalTemplate } from './interactiveTemplates/graphTraversalTemplate.ts';
import { renderSortingVisualizerTemplate } from './interactiveTemplates/sortingVisualizerTemplate.ts';
import { renderStackQueueVisualizerTemplate } from './interactiveTemplates/stackQueueVisualizerTemplate.ts';
import type { LocalInteractiveTemplateRegistration } from './localInteractiveTemplateTypes.ts';

export const LOCAL_INTERACTIVE_TEMPLATE_ALGORITHM_REGISTRY = {
  'graph-traversal-visualizer': {
    defaultTitle: '图遍历观察台',
    example: {
      config: { preset: 'bfs' },
      subtitle: '观察队列、访问顺序和当前节点如何一起变化',
      title: '图遍历观察台',
    },
    presetHelp: '- config.preset 可选：`bfs`、`dfs`、`dijkstra`',
    render: (config) =>
      renderGraphTraversalTemplate(
        config as Parameters<typeof renderGraphTraversalTemplate>[0],
      ),
  },
  'sorting-visualizer': {
    defaultTitle: '排序过程观察台',
    example: {
      config: { preset: 'bubble' },
      subtitle: '观察比较、交换和已排序区间如何一步步推进',
      title: '排序过程观察台',
    },
    presetHelp: '- config.preset 可选：`bubble`、`selection`、`insertion`',
    render: (config) =>
      renderSortingVisualizerTemplate(
        config as Parameters<typeof renderSortingVisualizerTemplate>[0],
      ),
  },
  'stack-queue-visualizer': {
    defaultTitle: '栈与队列观察台',
    example: {
      config: { preset: 'stack' },
      subtitle: '观察先进后出和先进先出为什么会得到不同结果',
      title: '栈与队列观察台',
    },
    presetHelp: '- config.preset 可选：`stack`、`queue`',
    render: (config) =>
      renderStackQueueVisualizerTemplate(
        config as Parameters<typeof renderStackQueueVisualizerTemplate>[0],
      ),
  },
} satisfies Record<string, LocalInteractiveTemplateRegistration>;
