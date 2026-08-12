import type { ChatRole } from './chatArtifacts';
import { AI_TRACK_GUIDANCE, CNN_OVERFITTING_TEMPLATE_DEFINITION } from './interactiveTemplateAiDefinitions.ts';
import { buildLocalInteractiveTemplateProtocolPrompt } from './localInteractiveTemplateProtocol.ts';
type InteractiveTemplateTrack = 'ai' | 'algorithm' | 'math';

export interface InteractiveTemplate {
  guidance: string[];
  id: string;
  title: string;
  track: InteractiveTemplateTrack;
}

export interface InteractiveTemplateTelemetryDetails {
  interactiveTemplateId: string | null;
  interactiveTemplateMatched: boolean;
  interactiveTemplateTrack: InteractiveTemplateTrack | null;
}
interface TemplateDefinition extends InteractiveTemplate {
  allowTopicOnly?: boolean;
  matcherMode?: 'all' | 'any';
  matchers: RegExp[];
  visualHintMatchers?: RegExp[];
}

const EXPLICIT_VISUAL_REQUEST_PATTERNS = [
  /演示/i,
  /可视化/i,
  /交互/i,
  /动画/i,
  /模拟/i,
  /网页解释/i,
  /小实验/i,
  /interactive-html/i,
  /画一下/i,
  /画出来/i,
];

const SHARED_VISUAL_GUIDANCE = [
  '1. 如果生成 interactive-html，优先使用 SVG 呈现主画面，只有在确实需要逐帧动画时再用 Canvas。',
  '2. 版式优先采用“左侧控件 + 右侧主画布 + 底部观察提示”或“上图下解释”的结构，不要堆很多装饰卡片。',
  '3. 控件数量保持精简，只保留 1 到 3 个真正影响理解的参数，并让每次调节都能立刻看到变化。',
  '4. 视觉上使用清晰留白、统一色板和稳定图例，不要把画面做成花哨仪表盘。',
  '5. interactive-html 内不要直接写 Markdown/LaTeX 分隔符 `$...$`，数学符号优先用 Unicode、<sup>、分数文本或 SVG 文本绘制。',
  '6. 保证移动端能完整显示，避免横向滚动、文字挤压和坐标轴被裁切。',
];

const TRACK_GUIDANCE = {
  ai: AI_TRACK_GUIDANCE,
  algorithm: [
    '1. 强调状态变化和因果关系，每一步都要有当前说明，避免只播放无解释动画。',
    '2. 高亮色只用于当前元素、候选元素和完成区域，颜色语义要固定。',
    '3. 页面中同步展示关键辅助结构，例如队列、栈、距离数组或当前比较区间。',
  ],
  math: [
    '1. 坐标轴、网格、刻度、公式标签和关键点标记必须清楚，不能只给一块抽象动图。',
    '2. 曲线、切线、面积、向量等对象要用固定配色，并在图例或说明中明确对应关系。',
    '3. 展示公式值时必须让数值和公式含义一致，例如“对边/斜边”应显示比值而不是原始边长。',
    '4. 除了图，还要同步显示当前参数、关键数值和一句观察提示，帮助学生把画面和概念对应起来。',
  ],
} as const;

const TEMPLATE_LIBRARY: TemplateDefinition[] = [
  CNN_OVERFITTING_TEMPLATE_DEFINITION,
  {
    id: 'function-graph-explorer',
    title: '函数图像探索器',
    track: 'math',
    matchers: [/函数/i, /图像/i],
    visualHintMatchers: [/图像/i, /曲线/i, /坐标系/i, /参数变化/i],
    guidance: [
      '1. 优先做“函数选择 + 参数滑块”的双区画布，让图像随参数平滑更新。',
      '2. 在图上标出截距、顶点、极值点或对称轴等关键点，并同步显示当前公式。',
      '3. 让用户一眼看出参数变化方向，例如用箭头、淡入淡出或局部高亮说明谁在移动。',
      '4. 底部给一个很小的观察任务，例如“把参数调到让开口变宽，再观察顶点如何移动”。',
    ],
  },
  {
    id: 'wave-equation-lab',
    title: '偏微分方程与波动方程实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/波动方程/i, /弦振动/i, /振动方程/i, /wave equation/i, /驻波/i],
    visualHintMatchers: [/振型/i, /模态/i, /振荡/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布必须同时展示弦的初始位形、当前位形和当前模态贡献，不要只写 u_tt = c²u_xx 的方程。',
      '2. 控件优先保留“初始位形 + 波速 c + 时间 t”，让学生看到不同模态怎样随着时间在正负之间往复切换。',
      '3. 同步显示当前方程、主导振型和一句关于为什么波动方程不会像热方程那样自动抹平形状的解释。',
      '4. 用一句观察提示强调“波动方程保留振荡结构，高频不会被指数衰减直接抹掉，只会在相位里来回切换”。',
    ],
  },
  {
    id: 'heat-equation-lab',
    title: '偏微分方程与热方程实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/热方程/i, /热传导/i, /扩散方程/i, /heat equation/i, /扩散过程/i],
    visualHintMatchers: [/平滑/i, /模态/i, /PDE/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布必须同时展示温度分布随时间的变化和模态强度衰减，不要只写 u_t = κu_xx 的方程。',
      '2. 控件优先保留“初始温度形状 + 扩散系数 κ + 时间 t”，让学生看到平滑速度怎样受 κ 和模态频率共同控制。',
      '3. 同步显示当前方程、主导模态以及一句关于高频为什么先被抹平的解释。',
      '4. 用一句观察提示强调“热方程不是在平移曲线，而是在优先消灭高频尖锐细节”。',
    ],
  },
  {
    id: 'complex-roots-lab',
    title: '复数单位根实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/单位根/i, /棣莫弗/i, /De Moivre/i, /复数开方/i, /复数方根/i, /n次根/i],
    visualHintMatchers: [/均匀分布/i, /复平面/i, /画布/i, /交互/i, /旋转/i],
    guidance: [
      '1. 主画布必须同时展示目标复数 w、n 个根 z_k 和它们落在的根圆，不要只写极坐标公式。',
      '2. 控件优先保留“根的个数 n + 目标模长 |w| + 目标辐角 φ”，让学生看到模长和角度如何按 n 次根被拆开。',
      '3. 同步显示根的半径 |w|^(1/n)、角度公式 (φ + 360°k)/n，以及相邻根之间的角度间隔。',
      '4. 用一句观察提示强调“n 个根不是乱分布，而是在同一个圆上等角排开”。',
    ],
  },
  {
    id: 'convergence-tests-lab',
    title: '级数收敛判别法实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/判别法/i, /比值判别/i, /根值判别/i, /积分判别/i, /比较判别/i, /收敛判别/i],
    visualHintMatchers: [/阈值/i, /极限/i, /交互/i, /画布/i, /小于 1/i],
    guidance: [
      '1. 主画布必须同时展示前几项 a_n 的衰减和判别量轨迹，不要只列出“极限小于 1 则收敛”的口号。',
      '2. 控件优先保留“判别法场景 + 观察项数 N + 参数”，让学生看到判别量怎样接近关键阈值。',
      '3. 同步显示当前级数公式、判别量在 N 处的数值和一句明确的收敛判断。',
      '4. 用一句观察提示强调“判别法看的不是单个项大小，而是尾部衰减速度是否足够快”。',
    ],
  },
  {
    id: 'inverse-laplace-lab',
    title: '逆拉普拉斯与部分分式实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/逆拉普拉斯/i, /反拉普拉斯/i, /inverse Laplace/i, /部分分式/i, /部分分式展开/i],
    visualHintMatchers: [/极点/i, /时域/i, /交互/i, /画布/i, /展开/i],
    guidance: [
      '1. 主画布必须同时展示像函数对应的极点位置和逆变换后的时域响应，不要只写表格公式。',
      '2. 控件优先保留“分解场景 + 衰减率 a + 第二参数 + 观察时长”，让学生看到不同极点类型怎样改写时间域结构。',
      '3. 同步显示当前像函数、部分分式展开或极点分解，以及一句关于时域响应形态的判断。',
      '4. 用一句观察提示强调“逆拉普拉斯不是机械查表，而是在读极点类型会生成什么样的指数、振荡或 t 因子”。',
    ],
  },
  {
    id: 'transfer-function-lab',
    title: '传递函数与系统响应实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/传递函数/i, /系统响应/i, /阶跃响应/i, /冲激响应/i, /控制系统/i, /极点/i],
    visualHintMatchers: [/s平面/i, /极点/i, /振荡/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布必须同时展示阶跃响应曲线和 s 平面极点位置，不要只写 G(s) 的代数式。',
      '2. 控件优先保留“系统类型 + 时间常数或阻尼比 + 观察时长”，让学生看到参数如何改变极点位置。',
      '3. 同步显示当前传递函数、极点坐标和一句关于快慢、振荡或超调的判断。',
      '4. 用一句观察提示强调“时间域里的快慢与振荡，本质上是在读 s 平面极点离虚轴多远、有没有虚部”。',
    ],
  },
  {
    id: 'laplace-transform-lab',
    title: '拉普拉斯变换实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/拉普拉斯/i, /Laplace/i, /像函数/i, /s域/i, /传递函数/i],
    visualHintMatchers: [/加权/i, /衰减核/i, /积分/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布必须同时展示原信号 f(t)、加权后的 e^{-st}f(t) 和积分观察上限 T，不要只写公式定义。',
      '2. 控件优先保留“信号场景 + s 的取值 + 积分观察上限 T”，让学生看到 s 和 T 如何一起影响近似 F(s)。',
      '3. 同步显示当前信号公式、数值近似 F(s)、闭式结果（如果场景有）和误差变化。',
      '4. 用一句观察提示强调“拉普拉斯变换不是神秘换元，而是先乘指数衰减，再把整段时间面积压缩成一个 s 的函数”。',
    ],
  },
  {
    id: 'direction-field-lab',
    title: '微分方程方向场实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/微分方程/i, /方向场/i, /斜率场/i, /常微分方程/i, /Euler/i, /欧拉法/i],
    visualHintMatchers: [/解曲线/i, /初值/i, /局部斜率/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布必须同时展示方向场短线、一个初值点和沿方向场前进的近似解曲线，不要只写 y\' = f(x,y) 的公式。',
      '2. 控件优先保留“方程场景 + 初值 y(0) + Euler 步长”，让学生看到初值和步长为什么会改变近似轨迹。',
      '3. 同步显示当前方程、初值点附近的局部斜率，以及一句关于解会朝哪里流动的判断。',
      '4. 用一句观察提示强调“方向场先告诉你每个位置的瞬时方向，再由初值决定到底走哪一条解曲线”。',
    ],
  },
  {
    id: 'complex-plane-lab',
    title: '复数平面与极坐标实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/复数/i, /复平面/i, /极坐标/i, /欧拉公式/i, /辐角/i, /模长/i],
    visualHintMatchers: [/旋转/i, /相位/i, /示意图/i, /交互/i, /画布/i],
    guidance: [
      '1. 主画布要同时展示复数 z、变换后的 w，以及模长和辐角的辅助线，不要只写 a+bi 和极坐标公式。',
      '2. 控件优先保留“观察模式 + 模长 r + 辐角 θ”，让学生直观看到复数位置如何由 r 和 θ 共同决定。',
      '3. 同步显示直角坐标表达、极坐标表达，以及乘以 i 或平方后模长和角度分别发生了什么变化。',
      '4. 用一句观察提示强调“复数乘法不仅在算数值，也在做平面上的旋转和缩放”。',
    ],
  },
  {
    id: 'eigenvector-lab',
    title: '特征值与特征向量实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/特征值/i, /特征向量/i, /eigenvalue/i, /eigenvector/i, /矩阵对角化/i],
    visualHintMatchers: [/线性变换/i, /不变方向/i, /画布/i, /交互/i, /示意图/i],
    guidance: [
      '1. 主画布必须同时展示两条特征方向、一个普通向量 v 以及变换后的 Av，不要只给定义和行列式计算。',
      '2. 控件优先保留“矩阵场景切换 + 探针向量角度 + 向量长度”，让学生自己把向量转到特征方向上，观察为什么那时方向不变。',
      '3. 同步显示当前矩阵、两个特征值、各自的拉伸倍数以及当前向量离最近特征方向还有多远。',
      '4. 用一句观察提示强调“特征向量不是不会变，而是只沿原方向缩放或翻转”。',
    ],
  },
  {
    id: 'newton-iteration-lab',
    title: '牛顿迭代求根实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/牛顿迭代/i, /Newton/i, /切线法/i, /迭代求根/i, /牛顿法/i],
    visualHintMatchers: [/切线/i, /求根/i, /零点/i, /交互/i, /示意图/i],
    guidance: [
      '1. 主画布必须同时展示目标函数、当前点处切线、切线与 x 轴的交点，不要只写更新公式。',
      '2. 控件优先保留“函数场景切换 + 初始猜测 x0 + 迭代步数”，让学生观察收敛速度为什么依赖起点。',
      '3. 同步显示当前估计 x_n、函数值 f(x_n)、下一步更新 x_(n+1) 和一句收敛判断，帮助学生把图像与数值更新对起来。',
      '4. 用一句观察提示强调“牛顿迭代是先在局部线性化，再用切线交点替代真实零点”。',
    ],
  },
  {
    id: 'derivative-tangent-lab',
    title: '导数与切线实验',
    track: 'math',
    matcherMode: 'any',
    matchers: [/导数/i, /切线/i, /斜率/i],
    visualHintMatchers: [/切线/i, /斜率/i, /瞬时变化率/i, /拖动点/i],
    guidance: [
      '1. 优先做“点位滑块或拖动点 + 切线实时更新”的交互实验。',
      '2. 同时展示函数曲线、切线、当前点坐标、割线到切线的过渡和斜率数值。',
      '3. 清楚解释点在移动时，切线方向与斜率符号如何变化，而不是只显示公式结果。',
      '4. 如果空间允许，补一个很小的局部放大窗，帮助学生观察“割线逼近切线”的过程。',
    ],
  },
  {
    id: 'integral-area-lab',
    title: '积分面积累积实验',
    track: 'math',
    matcherMode: 'any',
    matchers: [/积分/i, /黎曼/i, /面积/i, /累积/i],
    visualHintMatchers: [/面积/i, /黎曼/i, /小矩形/i, /累积/i],
    guidance: [
      '1. 优先展示曲线下方面积，并提供分割数量或积分上限滑块，实时看到累积过程。',
      '2. 同时显示黎曼和近似值、当前积分区间和面积填充层，帮助学生理解“和”如何逼近“积”。',
      '3. 如果出现正负面积，要用不同色彩区分，并清楚说明符号变化的意义。',
      '4. 页面底部补一句观察提示，例如“把分割数量拉大，看近似值如何稳定下来”。',
    ],
  },
  {
    id: 'vector-transform-lab',
    title: '向量与线性变换实验',
    track: 'math',
    matcherMode: 'any',
    matchers: [/向量/i, /矩阵/i, /线性变换/i, /基变换/i],
    visualHintMatchers: [/向量/i, /矩阵/i, /变换/i, /坐标/i],
    guidance: [
      '1. 主画布优先使用二维坐标平面，同时显示原向量、变换后向量和基向量。',
      '2. 提供 1 到 2 个矩阵参数或预设按钮，让用户观察旋转、拉伸、剪切等效果。',
      '3. 清楚标注变换前后坐标、长度或方向变化，不要只让箭头移动却没有说明。',
      '4. 如果涉及面积变化，可补一个单位方格或单位正方形，帮助理解行列式的直觉。',
    ],
  },
  {
    id: 'probability-distribution-lab',
    title: '概率分布实验',
    track: 'math',
    matcherMode: 'any',
    matchers: [/概率/i, /分布/i, /期望/i, /方差/i],
    visualHintMatchers: [/分布图/i, /采样/i, /随机实验/i, /概率曲线/i],
    guidance: [
      '1. 提供参数滑块并实时更新柱状图、密度曲线或频率图，不要只显示静态结果。',
      '2. 同时展示均值、方差和某个区间概率等关键统计量，让图和数字一起变化。',
      '3. 增加“重复采样/重置”按钮，让用户看到随机性和样本量变化带来的效果。',
      '4. 用一句短说明强调“参数变化如何改变分布形状”，例如更尖、更宽或更偏。',
    ],
  },
  {
    id: 'epsilon-delta-lab',
    title: 'epsilon-delta 直觉实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/epsilon/i, /delta/i, /ε/i, /δ/i, /epsilon-delta/i, /ε-δ/i, /邻域证明/i],
    visualHintMatchers: [/邻域/i, /画布/i, /交互/i, /示意图/i, /证明直觉/i],
    guidance: [
      '1. 主画布要同时展示横向 delta 邻域、纵向 epsilon 带和函数曲线，不要只写“任意 epsilon 存在 delta”的文字。',
      '2. 控件优先保留“函数切换 + epsilon + delta”，让学生亲手调出一个能让整个邻域落进带状区域的 delta。',
      '3. 同步显示邻域内最大偏差、当前命题是否成立以及 delta 调整建议，帮助学生理解为什么证明里要控制“最坏情况”。',
      '4. 用一句观察提示强调“epsilon 先给定，再去寻找足够小的 delta”。',
    ],
  },
  {
    id: 'limit-continuity-lab',
    title: '极限与连续实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/极限/i, /连续/i, /左右极限/i, /邻域/i],
    visualHintMatchers: [/逼近/i, /画布/i, /图像/i, /示意图/i, /交互/i],
    guidance: [
      '1. 主画布要同时展示左右逼近点、极限候选位置和函数在该点的真实取值，不要只写定义。',
      '2. 控件优先保留“场景切换 + 逼近距离 h + 点值调整”，让学生看到连续性是怎么被修复或破坏的。',
      '3. 同步显示左极限、右极限、f(a) 和一句连续性判断，帮助学生建立完整判定顺序。',
      '4. 用一句观察提示强调“先看左右趋势，再看点值是否对上”。',
    ],
  },
  {
    id: 'taylor-series-lab',
    title: '泰勒展开实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/泰勒/i, /Taylor/i, /麦克劳林/i, /幂级数/i, /线性近似/i, /多项式近似/i],
    visualHintMatchers: [/近似图像/i, /画布/i, /曲线/i, /交互/i, /展开/i],
    guidance: [
      '1. 主画布必须同时展示目标函数、泰勒多项式、展开中心和局部观察窗口，不要只列公式。',
      '2. 控件优先保留“目标函数切换 + 展开阶数 + 展开中心”，让学生看到近似为什么总是先在 a 附近最准确。',
      '3. 同步显示当前近似描述、局部最大误差和一句观察提示，帮助学生把“导数信息”与“局部拟合效果”对应起来。',
      '4. 用一句观察提示强调“提高阶数”和“移动展开中心”分别在修补什么误差。',
    ],
  },
  {
    id: 'vector-similarity-lab',
    title: '向量相似度与词嵌入实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/词嵌入/i, /余弦相似度/i, /点积/i, /向量相似度/i, /投影/i, /语义相似度/i],
    visualHintMatchers: [/向量/i, /嵌入/i, /相似度/i, /投影/i],
    guidance: [
      '1. 主画布优先展示两个向量、夹角和投影，不要只写公式定义。',
      '2. 同时给出余弦相似度、点积和一句语义解释，让“几何方向”和“词义接近”对上。',
      '3. 优先提供几个词对或语义场景预设，再允许用户手动调角度和长度。',
      '4. 明确说明“为什么长度变化会影响点积，但余弦相似度更关注方向”。',
    ],
  },
  {
    id: 'fourier-series-lab',
    title: '傅里叶级数实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/傅里叶/i, /傅里叶级数/i, /谐波/i, /周期函数/i, /方波/i, /锯齿波/i, /三角波/i],
    visualHintMatchers: [/波形/i, /小实验/i, /逼近/i, /可调/i, /展开/i],
    guidance: [
      '1. 优先把目标波形和部分和近似放在同一张坐标图上，不要只列谐波公式。',
      '2. 提供“目标波形选择 + 项数滑块”，让用户看到低频项先搭骨架、高频项再补细节。',
      '3. 同时显示一句观察提示，例如跳跃附近的 Gibbs 现象或尖角修补过程。',
      '4. 如果空间允许，补一个简洁误差指标，帮助学生看到“项数增加后逼近是否真的变好”。',
    ],
  },
  {
    id: 'triangle-geometry-lab',
    title: '三角形几何实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/几何/i, /三角形/i, /中线/i, /高线/i, /角平分线/i, /重心/i, /垂心/i, /内心/i],
    visualHintMatchers: [/几何图/i, /示意图/i, /画布/i, /构造/i, /交点/i],
    guidance: [
      '1. 主画布优先展示三角形本体、关键构造线和交点，不要只写几何结论。',
      '2. 给用户 1 到 2 个能直接改变三角形形状的参数，再观察重心、垂心或内心如何变化。',
      '3. 同时显示面积、周长或三角形类型，让形状变化和结论变化能对起来。',
      '4. 用一句观察提示强调“为什么三条特殊线会交于同一点”。',
    ],
  },
  {
    id: 'sequence-convergence-lab',
    title: '数列与级数收敛实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/数列/i, /级数/i, /收敛/i, /发散/i, /部分和/i, /等比数列/i, /交错级数/i, /p级数/i],
    visualHintMatchers: [/逼近/i, /收敛过程/i, /小实验/i, /观察/i, /可调/i],
    guidance: [
      '1. 同时展示数列项 a_n 和部分和 S_n，不要只看其中一条轨迹。',
      '2. 提供项数滑块和一个核心参数，让用户观察“单项趋零”和“级数收敛”是否总是同步。',
      '3. 对交错级数要清楚展示两侧摆动收紧的过程，而不是只给最终极限。',
      '4. 补一句判断说明，例如“为什么 p > 1 时级数收敛、p ≤ 1 时发散”。',
    ],
  },
  {
    id: 'confidence-interval-lab',
    title: '置信区间实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/置信区间/i, /假设检验/i, /抽样分布/i, /统计推断/i, /覆盖率/i],
    visualHintMatchers: [/抽样/i, /区间/i, /重复/i, /实验/i, /模拟/i],
    guidance: [
      '1. 主画布优先画出多条置信区间与真实均值的相对位置，不要只讲公式。',
      '2. 提供置信水平、样本量和区间条数这类真正影响理解的参数。',
      '3. 明确显示哪些区间覆盖了真实均值、哪些没有，并同步给出经验覆盖率。',
      '4. 用一句说明强调“95% 置信”描述的是方法长期覆盖率，而不是单条区间的主观概率。',
    ],
  },
  {
    id: 'conic-sections-lab',
    title: '圆锥曲线实验',
    track: 'math',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/圆锥曲线/i, /抛物线/i, /椭圆/i, /双曲线/i, /焦点/i, /准线/i],
    visualHintMatchers: [/坐标系/i, /示意图/i, /图像/i, /焦点/i, /准线/i],
    guidance: [
      '1. 在同一坐标系中同时展示曲线、焦点和准线或渐近线，不要只写标准方程。',
      '2. 提供曲线类型切换和 1 到 2 个参数滑块，让学生直观看到参数如何改变形状。',
      '3. 同步显示当前方程、焦点位置和离心率，帮助学生建立代数与几何的对应。',
      '4. 用一句观察提示强调“离心率为什么能区分抛物线、椭圆和双曲线”。',
    ],
  },
  {
    id: 'general-math-visual-lab',
    title: '通用数学可视化画布',
    track: 'math',
    matcherMode: 'any',
    matchers: [/数学/i, /几何/i, /函数/i, /概率/i, /线性代数/i, /微积分/i],
    visualHintMatchers: [/图像/i, /图形/i, /示意图/i, /画一下/i, /坐标系/i],
    guidance: [
      '1. 先确定一个主视觉对象，例如曲线、图形、向量或区域，再围绕它设计单一主画布。',
      '2. 控件要直接影响主对象，避免只改文字说明却不改图形。',
      '3. 图上至少标出一个关键对象和一个关键结论，让学生知道“现在该看哪里”。',
      '4. 页面结尾补一个很短的观察任务，帮助学生主动验证结论。',
    ],
  },
  {
    id: 'sorting-visualizer',
    title: '排序过程可视化',
    track: 'algorithm',
    allowTopicOnly: true,
    matcherMode: 'any',
    matchers: [/排序/i, /冒泡/i, /快速排序/i, /归并/i, /堆排序/i],
    guidance: [
      '1. 优先使用柱状条数组可视化，而不是纯文本数组。',
      '2. 提供“开始/暂停/单步/重置”控制，必要时可切换排序算法。',
      '3. 清楚高亮当前比较、交换和已排序区间。',
      '4. 页面上同时显示当前步骤说明与时间复杂度提示。',
    ],
  },
  {
    id: 'graph-traversal-visualizer',
    title: '图遍历可视化',
    track: 'algorithm',
    matcherMode: 'any',
    matchers: [/图遍历/i, /\bbfs\b/i, /\bdfs\b/i, /最短路/i, /拓扑/i],
    visualHintMatchers: [/图遍历/i, /搜索过程/i, /单步/i, /队列变化/i],
    guidance: [
      '1. 优先用节点连线图展示遍历，不要只显示队列文字。',
      '2. 提供“单步推进”按钮，并高亮当前节点、已访问节点和候选节点。',
      '3. 若有辅助结构，例如队列、栈或距离数组，要同步展示。',
      '4. 明确说明每一步为什么会访问下一个节点。',
    ],
  },
  {
    id: 'stack-queue-visualizer',
    title: '栈与队列操作实验',
    track: 'algorithm',
    matcherMode: 'any',
    matchers: [/栈/i, /队列/i, /入栈/i, /出栈/i, /入队/i, /出队/i],
    visualHintMatchers: [/操作过程/i, /单步/i, /动态/i, /模拟/i],
    guidance: [
      '1. 优先显示结构本体和操作按钮，而不是只显示日志。',
      '2. 提供插入、删除、重置、随机示例等控制。',
      '3. 对每次操作都显示“结构变化前后”的对比。',
      '4. 明确提示先进后出或先进先出的差别。',
    ],
  },
];

function normalizeText(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAny(value: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(value));
}

function getLatestUserMessage(messages: Array<{ content: string; role: ChatRole }>) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== 'user') {
      continue;
    }

    const normalized = normalizeText(message.content);
    if (normalized) {
      return normalized;
    }
  }

  return '';
}

function isTemplateMatch(message: string, template: TemplateDefinition) {
  if (template.matcherMode === 'any') {
    return matchesAny(message, template.matchers);
  }

  return template.matchers.every((matcher) => matcher.test(message));
}

function hasVisualIntent(message: string, template: TemplateDefinition) {
  if (template.allowTopicOnly) {
    return true;
  }

  if (matchesAny(message, EXPLICIT_VISUAL_REQUEST_PATTERNS)) {
    return true;
  }

  return template.visualHintMatchers
    ? matchesAny(message, template.visualHintMatchers)
    : false;
}

export function selectInteractiveTemplate(messages: Array<{ content: string; role: ChatRole }>) {
  const latestUserMessage = getLatestUserMessage(messages);
  if (!latestUserMessage) {
    return null;
  }

  for (const template of TEMPLATE_LIBRARY) {
    if (!isTemplateMatch(latestUserMessage, template)) {
      continue;
    }

    if (!hasVisualIntent(latestUserMessage, template)) {
      continue;
    }

    return {
      guidance: template.guidance,
      id: template.id,
      title: template.title,
      track: template.track,
    };
  }

  return null;
}

export function getInteractiveTemplateTelemetryDetails(
  template: InteractiveTemplate | null,
): InteractiveTemplateTelemetryDetails {
  return {
    interactiveTemplateId: template?.id ?? null,
    interactiveTemplateMatched: !!template,
    interactiveTemplateTrack: template?.track ?? null,
  };
}

export function buildInteractiveTemplatePrompt(template: InteractiveTemplate | null) {
  if (!template) {
    return null;
  }

  const localProtocolPrompt = buildLocalInteractiveTemplateProtocolPrompt(template);

  return [
    '当前问题命中了交互实验模板库，请优先复用稳定模板思路，而不是临时发明完全随机的界面：',
    `- 模板名称：${template.title}`,
    `- 模板 ID：${template.id}`,
    '',
    '高质量画布通用要求：',
    ...SHARED_VISUAL_GUIDANCE,
    '',
    `${{ ai: 'AI 实验', algorithm: '算法', math: '数学' }[template.track]}画布额外要求：`,
    ...TRACK_GUIDANCE[template.track],
    '',
    ...(localProtocolPrompt ? [localProtocolPrompt, ''] : []),
    '模板执行要求：',
    ...template.guidance,
    '如果本轮不需要 interactive-html，就忽略这份模板提示，不要硬凑画布。',
  ].join('\n');
}
