import type { LearningDirection } from './learningProfile';

export interface LearningKnowledgeMatch {
  id: string;
  prerequisites: string[];
  score: number;
  sources: Array<{ label: string; url: string }>;
  summary: string;
  title: string;
}

interface KnowledgeEntry extends Omit<LearningKnowledgeMatch, 'score'> {
  directions: LearningDirection[];
  keywords: string[];
}

/**
 * 内置知识目录。按 id 排序，每条只允许引用稳定、可公开访问的一手资料
 * （官方文档、开放课程、开放教材、Wikipedia 词条），不编造来源链接。
 * 覆盖范围对齐产品定位：成人数学 / 统计 / 算法 / 计算机科学自学。
 */
const KNOWLEDGE_ENTRIES: KnowledgeEntry[] = [
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-binary-search',
    keywords: ['二分查找', '二分搜索', 'binarysearch', '有序数组', '边界条件', '循环不变式', 'bisect'],
    prerequisites: ['数组与索引', '循环与终止条件', '对数复杂度的含义'],
    sources: [
      { label: 'Wikipedia：Binary search', url: 'https://en.wikipedia.org/wiki/Binary_search' },
      { label: 'Python bisect 模块文档', url: 'https://docs.python.org/3/library/bisect.html' },
    ],
    summary: '二分查找的难点不是思路而是边界：先写下区间定义（闭区间还是左闭右开）和循环不变式，再决定 mid、收缩方式与终止条件，用长度 0/1/2 的输入逐个验证。',
    title: '二分查找与边界不变式',
  },
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-complexity-analysis',
    keywords: ['复杂度', '时间复杂度', '空间复杂度', '大o', 'bigo', '渐进', '算法效率'],
    prerequisites: ['基本循环与递归', '对数与指数的直观理解'],
    sources: [
      { label: 'Wikipedia：Time complexity', url: 'https://en.wikipedia.org/wiki/Time_complexity' },
      { label: 'MIT 6.006 Introduction to Algorithms（OCW）', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/' },
    ],
    summary: '复杂度分析先明确输入规模 n 指什么、统计哪种基本操作，再区分最坏 / 平均情况；练习时要能把估算结果与实际计时对照，解释常数因子造成的差异。',
    title: '复杂度分析与渐进记号',
  },
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-dynamic-programming',
    keywords: ['动态规划', 'dp', '状态转移', '记忆化', '最优子结构', '背包', '子问题'],
    prerequisites: ['递归与调用栈', '复杂度分析', '数组与二维表'],
    sources: [
      { label: 'Wikipedia：Dynamic programming', url: 'https://en.wikipedia.org/wiki/Dynamic_programming' },
      { label: 'MIT 6.006 Introduction to Algorithms（OCW）', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/' },
    ],
    summary: '动态规划的可检查步骤是固定的：定义状态含义、写出转移方程、确认边界值、确定计算顺序、核对时间与空间复杂度。卡住时通常是状态定义不足以支撑转移，而不是代码写错。',
    title: '动态规划的状态定义与转移',
  },
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-graph-traversal',
    keywords: ['图', '广度优先', '深度优先', 'bfs', 'dfs', '最短路', 'dijkstra', '邻接表', '拓扑排序'],
    prerequisites: ['队列与栈', '邻接表 / 邻接矩阵表示', '复杂度分析'],
    sources: [
      { label: 'Wikipedia：Breadth-first search', url: 'https://en.wikipedia.org/wiki/Breadth-first_search' },
      { label: 'Wikipedia：Dijkstra 算法', url: 'https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm' },
    ],
    summary: '遍历类算法要分清三件事：图的表示、访问标记的时机、以及「取出下一个节点」的容器（队列、栈还是优先队列）。无权最短路用 BFS，带非负权用 Dijkstra，选错会得到看似正确的错误答案。',
    title: '图的遍历与最短路选择',
  },
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-hash-tables',
    keywords: ['哈希表', '散列', 'hashtable', '哈希冲突', '负载因子', '字典', 'dict', '集合去重'],
    prerequisites: ['数组与索引', '复杂度分析', '可变与不可变类型的区别'],
    sources: [
      { label: 'Wikipedia：Hash table', url: 'https://en.wikipedia.org/wiki/Hash_table' },
      { label: 'Python 映射类型 dict 文档', url: 'https://docs.python.org/3/library/stdtypes.html#dict' },
    ],
    summary: '哈希表的平均 O(1) 依赖良好的哈希函数与受控的负载因子，最坏情况会退化为线性。使用时要注意键必须可哈希且不可变，以及迭代顺序不应被当作排序依据。',
    title: '哈希表、冲突与使用边界',
  },
  {
    directions: ['algorithms', 'computer_science'],
    id: 'algorithms-sorting-and-stability',
    keywords: ['排序', '快速排序', '归并排序', '插入排序', '堆排序', '稳定性', 'quicksort', 'mergesort'],
    prerequisites: ['数组操作', '递归', '复杂度分析'],
    sources: [
      { label: 'Wikipedia：Sorting algorithm', url: 'https://en.wikipedia.org/wiki/Sorting_algorithm' },
      { label: 'Python 排序指南（Sorting HOW TO）', url: 'https://docs.python.org/3/howto/sorting.html' },
    ],
    summary: '比较排序的下界是 O(n log n)；选择算法时要同时看平均 / 最坏复杂度、额外空间和是否稳定。工程中多数场景直接用标准库排序，只在需要自定义键或稳定性时才手写。',
    title: '排序算法的取舍与稳定性',
  },
  {
    directions: ['computer_science'],
    id: 'cnn-convolution-foundations',
    keywords: ['cnn', '卷积神经网络', '卷积核', '图像分类', '特征图', '感受野'],
    prerequisites: ['Python 与张量基础', '矩阵乘法和形状', '监督学习基本概念'],
    sources: [
      { label: 'PyTorch CIFAR-10 分类教程', url: 'https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html' },
      { label: 'Stanford CS231n 卷积网络笔记', url: 'https://cs231n.github.io/convolutional-networks/' },
    ],
    summary: '卷积层通过局部连接和权重共享提取空间特征，学习时需要持续核对通道数、步幅、填充和输出尺寸。',
    title: '卷积、特征图与张量形状',
  },
  {
    directions: ['computer_science'],
    id: 'cnn-training-validation',
    keywords: ['训练', '验证', '过拟合', 'dropout', 'batchnorm', '正则化', '学习率', 'cifar'],
    prerequisites: ['可运行的 CNN 前向传播', '交叉熵与反向传播', '训练集和验证集划分'],
    sources: [
      { label: 'PyTorch 保存与加载模型教程', url: 'https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html' },
      { label: 'PyTorch Dropout 文档', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.Dropout.html' },
    ],
    summary: '训练与验证必须明确区分 model.train() 和 model.eval()，并用固定数据划分、随机种子和单变量实验解释泛化变化。',
    title: 'CNN 训练、验证与过拟合诊断',
  },
  {
    directions: ['computer_science'],
    id: 'cnn-transfer-learning',
    keywords: ['迁移学习', '微调', 'resnet', '冻结', '预训练', '分类头'],
    prerequisites: ['理解卷积特征层与分类头', '能够读取训练与验证指标'],
    sources: [
      { label: 'PyTorch 迁移学习教程', url: 'https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html' },
    ],
    summary: '迁移学习应比较冻结骨干和全量微调，并记录分类头替换、学习率分组、数据规模和验证指标。',
    title: '迁移学习与可复现实验',
  },
  {
    directions: ['computer_science'],
    id: 'cs-git-version-control',
    keywords: ['git', '版本控制', '分支', '合并', 'merge', 'rebase', '提交', 'commit', '冲突'],
    prerequisites: ['命令行基本操作', '文件与目录概念'],
    sources: [
      { label: 'Pro Git（官方开放电子书）', url: 'https://git-scm.com/book/en/v2' },
      { label: 'git rebase 官方文档', url: 'https://git-scm.com/docs/git-rebase' },
    ],
    summary: 'Git 的心智模型是「提交是快照、分支是指针」。先把 add / commit / log / diff 练成条件反射，再学分支与合并；rebase 会改写历史，只在自己的未共享分支上使用。',
    title: 'Git 版本控制与分支协作',
  },
  {
    directions: ['computer_science'],
    id: 'cs-python-data-structures',
    keywords: ['python', '列表', '切片', '元组', '推导式', 'collections', '可变对象', '引用'],
    prerequisites: ['能运行 Python 脚本', '变量与函数基础'],
    sources: [
      { label: 'Python 官方教程：数据结构', url: 'https://docs.python.org/3/tutorial/datastructures.html' },
      { label: 'Python collections 模块文档', url: 'https://docs.python.org/3/library/collections.html' },
    ],
    summary: '列表、元组、字典、集合的选择取决于是否需要可变、是否需要按键查找、是否需要去重。默认参数与嵌套结构的共享引用是最常见的隐蔽错误来源，要用小例子亲手验证。',
    title: 'Python 内置数据结构与可变性',
  },
  {
    directions: ['computer_science'],
    id: 'cs-sql-query-foundations',
    keywords: ['sql', '查询', 'join', '连接', 'group by', '聚合', '子查询', '索引', '数据库'],
    prerequisites: ['表、行、列与主键概念', '基本集合运算的直觉'],
    sources: [
      { label: 'PostgreSQL 官方教程', url: 'https://www.postgresql.org/docs/current/tutorial.html' },
      { label: 'PostgreSQL 索引文档', url: 'https://www.postgresql.org/docs/current/indexes.html' },
    ],
    summary: 'SQL 要按逻辑执行顺序理解（FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY）。JOIN 类型选错会静默改变行数，聚合前后过滤的位置决定结果是否正确。',
    title: 'SQL 查询、连接与聚合',
  },
  {
    directions: ['mathematics'],
    id: 'math-calculus-derivatives-gradients',
    keywords: ['导数', '微积分', '偏导', '梯度', '链式法则', '极限', '泰勒'],
    prerequisites: ['函数与图像', '代数变形', '极限的直观含义'],
    sources: [
      { label: 'MIT 18.01 Single Variable Calculus（OCW）', url: 'https://ocw.mit.edu/courses/18-01-single-variable-calculus-fall-2006/' },
      { label: '3Blue1Brown：微积分的本质', url: 'https://www.3blue1brown.com/topics/calculus' },
    ],
    summary: '导数是局部线性近似，梯度是多元情形下上升最快的方向。链式法则是把复合函数拆成可求导片段，这也是反向传播的全部数学内容，值得先用二三层的手算例子确认。',
    title: '导数、偏导与梯度',
  },
  {
    directions: ['mathematics'],
    id: 'math-linear-algebra-foundations',
    keywords: ['线性代数', '向量', '矩阵', '矩阵乘法', '线性变换', '基', '秩', '线性方程组'],
    prerequisites: ['中学代数', '坐标与函数图像'],
    sources: [
      { label: 'MIT 18.06 Linear Algebra（OCW）', url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/' },
      { label: '3Blue1Brown：线性代数的本质', url: 'https://www.3blue1brown.com/topics/linear-algebra' },
    ],
    summary: '把矩阵理解为线性变换，而不只是数字表格：矩阵乘法是变换复合，秩是输出空间的维数，解方程组就是判断目标向量是否落在列空间里。形状对不上的报错几乎都源于这一层没打通。',
    title: '向量、矩阵与线性变换',
  },
  {
    directions: ['mathematics', 'statistics'],
    id: 'math-matrix-decomposition',
    keywords: ['特征值', '特征向量', '对角化', 'svd', '奇异值', 'pca', '主成分', '降维'],
    prerequisites: ['矩阵乘法与线性变换', '基与坐标变换', '内积与正交'],
    sources: [
      { label: 'Wikipedia：奇异值分解', url: 'https://en.wikipedia.org/wiki/Singular_value_decomposition' },
      { label: 'scikit-learn 矩阵分解与 PCA 文档', url: 'https://scikit-learn.org/stable/modules/decomposition.html' },
    ],
    summary: '特征值刻画变换在特定方向上的缩放，SVD 把任意矩阵拆成旋转—缩放—旋转，PCA 则是把 SVD 用在中心化数据上。用降维前一定要先想清楚是否需要标准化，以及主成分是否可解释。',
    title: '特征值、SVD 与 PCA',
  },
  {
    directions: ['mathematics', 'statistics'],
    id: 'math-probability-random-variables',
    keywords: ['概率', '随机变量', '期望', '方差', '条件概率', '贝叶斯', '分布', '正态分布', '独立'],
    prerequisites: ['集合与计数', '基本代数运算'],
    sources: [
      { label: 'OpenStax Introductory Statistics 2e', url: 'https://openstax.org/details/books/introductory-statistics-2e' },
      { label: 'Wikipedia：随机变量', url: 'https://en.wikipedia.org/wiki/Random_variable' },
    ],
    summary: '先分清样本空间、事件与随机变量三个层次，再谈分布、期望与方差。条件概率与独立性最容易出错，建议用两三个具体列联表把贝叶斯公式手算一遍，而不是只记公式。',
    title: '概率、随机变量与分布',
  },
  {
    directions: ['computer_science', 'mathematics'],
    id: 'ml-gradient-descent-optimization',
    keywords: ['梯度下降', '学习率', '优化器', 'sgd', 'adam', '损失函数', '收敛', '动量'],
    prerequisites: ['偏导与梯度', '损失函数的含义', '能读取训练曲线'],
    sources: [
      { label: 'Stanford CS231n 优化笔记', url: 'https://cs231n.github.io/optimization-1/' },
      { label: 'PyTorch torch.optim 文档', url: 'https://docs.pytorch.org/docs/stable/optim.html' },
    ],
    summary: '学习率是最需要先调的超参数：过大导致损失震荡或发散，过小表现为长期不下降。诊断顺序建议是先看损失曲线形状，再检查数据与标签，最后才怀疑优化器选择。',
    title: '梯度下降、学习率与优化器',
  },
  {
    directions: ['statistics'],
    id: 'statistics-linear-regression',
    keywords: ['线性回归', '最小二乘', '残差', '回归系数', '多元回归', 'r2', '共线性'],
    prerequisites: ['描述统计', '向量与矩阵基础', '相关与因果的区别'],
    sources: [
      { label: 'scikit-learn 线性模型文档', url: 'https://scikit-learn.org/stable/modules/linear_model.html' },
      { label: 'OpenStax Introductory Statistics 2e', url: 'https://openstax.org/details/books/introductory-statistics-2e' },
    ],
    summary: '回归系数只能在给定模型和数据范围内解读，且必须检查残差图、异常点与共线性。R² 高不代表模型正确，回归结果本身也不构成因果结论。',
    title: '线性回归与系数解读',
  },
  {
    directions: ['statistics', 'computer_science'],
    id: 'statistics-model-validation',
    keywords: ['交叉验证', 'kfold', '训练集', '测试集', '数据泄漏', '泛化', '调参', '基线'],
    prerequisites: ['训练与验证的区别', '评价指标的选择', '随机性与随机种子'],
    sources: [
      { label: 'scikit-learn 交叉验证文档', url: 'https://scikit-learn.org/stable/modules/cross_validation.html' },
    ],
    summary: '划分数据要先想清楚预测场景：有时间顺序就不能随机划分，同一实体的样本不能跨集合出现。所有基于全量数据的预处理都必须放进折内，否则会出现数据泄漏导致的虚高指标。',
    title: '数据划分、交叉验证与数据泄漏',
  },
  {
    directions: ['statistics', 'mathematics'],
    id: 'statistics-experiment-foundations',
    keywords: ['统计', 'ab测试', 'a/b', '置信区间', '假设检验', '显著性', '样本量'],
    prerequisites: ['描述统计', '概率与随机变量', '抽样分布'],
    sources: [
      { label: 'OpenStax Introductory Statistics 2e', url: 'https://openstax.org/details/books/introductory-statistics-2e' },
    ],
    summary: '实验解读需要同时检查效应量、置信区间、样本量、检验假设和业务意义，不能只看 p 值。',
    title: '统计推断与 A/B 测试解读',
  },
];

function normalizeQuery(value: string) {
  return value.toLowerCase().replace(/\s+/g, '');
}

/**
 * 对内置、可披露来源的知识条目执行确定性关键词检索。
 * 该实现不声称语义向量能力，适合 Demo 的可复现路径，并为无命中场景返回明确回退说明。
 */
export function searchLearningKnowledge(input: {
  direction: LearningDirection | null;
  goal: string;
  knowledgePointTitle?: string | null;
}) {
  const query = normalizeQuery(`${input.goal} ${input.knowledgePointTitle ?? ''}`);
  const matches = KNOWLEDGE_ENTRIES.map((entry) => {
    const keywordScore = entry.keywords.filter((keyword) => query.includes(normalizeQuery(keyword))).length;
    const directionScore = input.direction && entry.directions.includes(input.direction) ? 1 : 0;
    return { entry, score: keywordScore * 2 + directionScore };
  })
    .filter((candidate) => candidate.score > 1)
    // 目录扩容后同分条目变多，用 id 兜底排序，保证同一输入永远返回同一组结果。
    .sort((left, right) => right.score - left.score || left.entry.id.localeCompare(right.entry.id))
    .slice(0, 3)
    .map(({ entry, score }): LearningKnowledgeMatch => ({
      id: entry.id,
      prerequisites: entry.prerequisites,
      score,
      sources: entry.sources,
      summary: entry.summary,
      title: entry.title,
    }));

  return {
    citationSummary: matches.length
      ? matches.flatMap((match) => match.sources.map((source) => source.label)).join('；')
      : '未命中内置知识目录，将依据学习者输入生成校准阶段。',
    matched: matches.length > 0,
    matches,
    query: input.goal,
    strategy: 'local-keyword-v1',
  };
}

export type LearningKnowledgeSearchResult = ReturnType<typeof searchLearningKnowledge>;

/** 目录规模，用于在埋点里区分「命中率低」是策略问题还是覆盖面问题。 */
export function getLearningKnowledgeEntryCount() {
  return KNOWLEDGE_ENTRIES.length;
}

/**
 * 把一次检索压成可上报的指标字段。
 *
 * 本地关键词检索唯一可量化的质量信号就是命中率，而命中率只有在所有调用点
 * 上报同一组字段时才能聚合。字段里只包含条目 id 与分数，不含学习者输入。
 */
export function summarizeKnowledgeSearchTelemetry(result: LearningKnowledgeSearchResult) {
  return {
    knowledgeEntryCount: KNOWLEDGE_ENTRIES.length,
    knowledgeMatchCount: result.matches.length,
    knowledgeMatched: result.matched,
    knowledgeMatchedIds: result.matches.map((match) => match.id),
    knowledgeStrategy: result.strategy,
    knowledgeTopScore: result.matches[0]?.score ?? 0,
  };
}

export function formatLearningKnowledgeContext(result: LearningKnowledgeSearchResult) {
  if (!result.matched) return `知识检索：${result.citationSummary}`;

  return [
    '知识检索结果（只能作为规划依据，不能替代学习者实际诊断）：',
    ...result.matches.flatMap((match) => [
      `- ${match.title}：${match.summary}`,
      `  前置知识：${match.prerequisites.join('；')}`,
      `  来源：${match.sources.map((source) => `${source.label} ${source.url}`).join('；')}`,
    ]),
  ].join('\n');
}
