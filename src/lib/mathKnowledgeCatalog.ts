import type { GradeLevel, MathLearningStage } from './authTypes';
import {
  getGradeLevelOptions,
  getGradeLevelLabel,
  getMathStageLabel,
  MATH_STAGE_OPTIONS,
} from './userPreferences.ts';

export type KnownGradeLevel = Exclude<GradeLevel, null>;
export type KnownMathStage = Exclude<MathLearningStage, null>;

export interface MathKnowledgePoint {
  description: string;
  gradeLabel: string;
  gradeLevel: KnownGradeLevel;
  id: string;
  outcomes: string[];
  prerequisites: string[];
  stage: KnownMathStage;
  stageLabel: string;
  strand: string;
  title: string;
}

interface MathKnowledgePointSeed {
  description: string;
  id: string;
  outcomes: string[];
  prerequisites: string[];
  strand: string;
  title: string;
}

export interface MathGradeOption {
  label: string;
  stage: KnownMathStage;
  stageLabel: string;
  value: KnownGradeLevel;
}

const DEFAULT_GRADE_LEVEL: KnownGradeLevel = 'grade_7';

const point = (
  id: string,
  strand: string,
  title: string,
  description: string,
  prerequisites: string[],
  outcomes: string[],
): MathKnowledgePointSeed => ({
  description,
  id,
  outcomes,
  prerequisites,
  strand,
  title,
});

export const ALL_MATH_GRADE_OPTIONS: MathGradeOption[] = MATH_STAGE_OPTIONS.flatMap(
  (stage) =>
    getGradeLevelOptions(stage.value).map((grade) => ({
      label: grade.label,
      stage: stage.value,
      stageLabel: stage.label,
      value: grade.value as KnownGradeLevel,
    })),
);

const GRADE_OPTION_BY_LEVEL = new Map(
  ALL_MATH_GRADE_OPTIONS.map((option) => [option.value, option]),
);

const KNOWLEDGE_POINT_SEEDS_BY_GRADE: Record<KnownGradeLevel, MathKnowledgePointSeed[]> = {
  grade_1: [
    point('g1-number-20', '数与运算', '20 以内数的认识与加减', '认识数量、顺序和加减含义，能用图像或实物说明算理。', ['会数数和比较多少'], ['说清加减是什么意思', '完成 20 以内加减']),
    point('g1-shapes-basic', '图形与几何', '图形初步：长方形、正方形、三角形', '观察生活中的平面图形，能按边和角的特征进行辨认。', ['能观察物体形状'], ['辨认常见图形', '用语言描述图形特征']),
    point('g1-number-100', '数与运算', '100 以内数的认识', '理解十位和个位，能读写、比较并用数轴表示 100 以内的数。', ['20 以内数的认识'], ['读写 100 以内数', '比较两数大小']),
    point('g1-time-money', '综合与应用', '认识钟表与人民币', '建立时间和钱币的初步量感，能解决简单生活问题。', ['会读数字'], ['认识整时半时', '完成简单钱币换算']),
  ],
  grade_2: [
    point('g2-add-sub-100', '数与运算', '100 以内加减法', '理解进位和退位，能用竖式完成 100 以内加减。', ['100 以内数的认识'], ['解释进位退位', '完成两位数加减']),
    point('g2-multiplication-table', '数与运算', '表内乘法', '从重复加法过渡到乘法，熟练理解乘法口诀。', ['会连加同数'], ['说清乘法含义', '用口诀解决问题']),
    point('g2-division-basic', '数与运算', '表内除法', '理解平均分和包含分，能把除法和乘法联系起来。', ['表内乘法'], ['解释除法含义', '用乘法验算除法']),
    point('g2-measure-length', '量与计量', '长度单位与简单测量', '认识厘米和米，能估测、测量并比较长度。', ['认识直线长短'], ['选择合适单位', '完成简单测量']),
  ],
  grade_3: [
    point('g3-integer-operations', '数与运算', '万以内数与四则运算', '理解大数位值和四则运算顺序，能解决两步应用题。', ['100 以内加减和表内乘除'], ['读写万以内数', '完成两步计算']),
    point('g3-fraction-intro', '数与运算', '分数初步认识', '从平均分实物理解几分之一和几分之几。', ['平均分概念'], ['画图表示分数', '比较简单分数大小']),
    point('g3-rectangle-perimeter', '图形与几何', '长方形和正方形周长', '理解周长是边线一圈的长度，并会计算长方形和正方形周长。', ['认识长方形和正方形'], ['解释周长含义', '计算基本周长题']),
    point('g3-date-statistics', '综合与应用', '年月日与简单统计', '认识时间单位和简单统计图，能读取数据并回答问题。', ['会读钟表'], ['判断日期间隔', '读懂简单统计图']),
  ],
  grade_4: [
    point('g4-big-number-laws', '数与运算', '大数认识与整数运算律', '理解更大的位值体系，掌握加法和乘法运算律。', ['万以内数与四则运算'], ['读写大数', '用运算律简算']),
    point('g4-lines-angles', '图形与几何', '角、平行与垂直', '认识角的度量，理解平行线和垂线的关系。', ['基本平面图形'], ['量角画角', '判断平行和垂直']),
    point('g4-decimal-add-sub', '数与运算', '小数的意义和加减', '从计量和位值理解小数，能完成小数加减。', ['整数位值'], ['读写小数', '完成小数加减']),
    point('g4-triangle-basic', '图形与几何', '三角形认识', '认识三角形分类、三边关系和内角和直觉。', ['角的认识'], ['按边角分类三角形', '解决基础角度题']),
  ],
  grade_5: [
    point('g5-decimal-mul-div', '数与运算', '小数乘除法', '理解小数乘除的算理和小数点位置规律。', ['小数加减'], ['解释小数点移动', '完成小数乘除']),
    point('g5-factor-fraction', '数与运算', '因数倍数与分数意义', '理解因数、倍数、质数、合数和分数基本意义。', ['整数乘除'], ['找因数倍数', '说明分数单位']),
    point('g5-polygon-area', '图形与几何', '多边形面积', '通过割补和转化理解平行四边形、三角形、梯形面积。', ['长方形面积'], ['推导面积公式', '解决组合图形面积']),
    point('g5-equation-intro', '式与方程', '方程初步', '用未知数表达数量关系，理解等式性质和简单方程。', ['四则混合运算'], ['列一元一次方程', '解释解方程步骤']),
  ],
  grade_6: [
    point('g6-fraction-mul-div', '数与运算', '分数乘除法', '理解分数乘除的意义，能解决单位 1 变化的问题。', ['分数意义和约分通分'], ['完成分数乘除', '找准单位 1']),
    point('g6-ratio-proportion', '数与运算', '比和比例', '理解比、比例和正反比例，能处理生活中的比例关系。', ['分数和除法关系'], ['化简比', '判断比例关系']),
    point('g6-circle-area', '图形与几何', '圆的周长与面积', '认识圆的半径、直径、周长和面积，理解公式来源。', ['多边形面积'], ['计算圆周长面积', '解释圆面积转化']),
    point('g6-percent-application', '综合与应用', '百分数应用', '理解百分数、折扣、增长率和简单利率问题。', ['分数小数互化'], ['解决百分数应用题', '区分比较量和单位 1']),
  ],
  grade_7: [
    point('g7-rational-number', '数与式', '有理数与数轴', '理解正负数、绝对值和有理数运算，建立数轴直觉。', ['小学整数和分数小数运算'], ['解释正负含义', '完成有理数混合运算']),
    point('g7-algebraic-expression', '数与式', '整式加减', '用字母表示数量关系，理解同类项和去括号。', ['四则运算和简单方程'], ['合并同类项', '用整式表达规律']),
    point('g7-linear-equation', '方程与不等式', '一元一次方程', '把实际问题转化为一元一次方程，并解释每一步变形。', ['方程初步'], ['列方程解决问题', '说明等式变形依据']),
    point('g7-plane-geometry', '图形与几何', '平面图形与相交线', '理解线段、角、相交线、平行线的基本关系。', ['小学角和平行垂直'], ['识别几何关系', '完成基础证明填空']),
  ],
  grade_8: [
    point('g8-linear-function', '函数', '一次函数', '理解函数关系、图像、斜率和截距，能用一次函数建模。', ['平面直角坐标系和一元一次方程'], ['画一次函数图像', '解释斜率和增减性']),
    point('g8-equation-system', '方程与不等式', '二元一次方程组', '理解两个未知量的关系，掌握代入法和加减法。', ['一元一次方程'], ['解二元一次方程组', '列方程组建模']),
    point('g8-congruent-triangle', '图形与几何', '全等三角形', '掌握全等判定，能用对应边角进行简单证明。', ['三角形基本性质'], ['选择全等判定', '写出证明思路']),
    point('g8-pythagorean-theorem', '图形与几何', '勾股定理', '理解直角三角形三边关系，并能在几何和实际问题中使用。', ['平方和三角形'], ['判断直角三角形', '用勾股定理求边长']),
  ],
  grade_9: [
    point('g9-quadratic-function', '函数', '二次函数', '理解抛物线图像、顶点、对称轴和实际建模。', ['一次函数和一元二次方程'], ['画二次函数图像', '分析最值问题']),
    point('g9-quadratic-equation', '方程与不等式', '一元二次方程', '掌握配方法、公式法和因式分解法，理解根的意义。', ['整式乘法和因式分解'], ['选择合适解法', '解释根与图像关系']),
    point('g9-similar-triangle', '图形与几何', '相似三角形', '理解比例线段和相似判定，能处理几何综合题。', ['全等三角形和比例'], ['判断三角形相似', '利用比例求长度']),
    point('g9-circle-properties', '图形与几何', '圆的性质', '掌握垂径定理、圆周角、切线性质等核心关系。', ['角度关系和三角形'], ['应用圆周角定理', '解决切线相关问题']),
  ],
  grade_10: [
    point('g10-set-logic', '集合与逻辑', '集合与常用逻辑', '理解集合表示、集合运算和充分必要条件。', ['初中数与式基础'], ['完成集合运算', '判断充分必要条件']),
    point('g10-function-basic', '函数', '函数概念与基本性质', '理解对应关系、定义域、值域、单调性和奇偶性。', ['初中函数图像'], ['判断函数性质', '用图像解释变化']),
    point('g10-exp-log', '函数', '指数函数与对数函数', '理解指数、对数互逆关系和函数图像性质。', ['函数概念和幂运算'], ['比较指数对数大小', '解决简单模型题']),
    point('g10-trigonometry-basic', '三角函数', '三角函数基础', '理解任意角、弧度制、三角函数定义和基本图像。', ['直角三角形和函数概念'], ['完成三角函数求值', '解释周期和振幅']),
  ],
  grade_11: [
    point('g11-sequence', '数列', '数列', '理解等差、等比数列和递推关系，能处理通项与求和。', ['函数和代数式基础'], ['求通项和前 n 项和', '识别递推规律']),
    point('g11-vector-plane', '向量', '平面向量', '理解向量的几何意义、坐标表示和数量积。', ['平面几何和坐标系'], ['做向量运算', '用数量积判断夹角']),
    point('g11-line-circle', '解析几何', '解析几何：直线与圆', '用坐标和方程描述直线、圆及其位置关系。', ['平面直角坐标系和方程'], ['求直线圆方程', '判断直线与圆位置']),
    point('g11-derivative-basic', '导数', '导数基础', '理解平均变化率、瞬时变化率和导数的几何意义。', ['函数概念和极限直觉'], ['解释导数含义', '求常见函数导数']),
  ],
  grade_12: [
    point('g12-conic-section', '解析几何', '圆锥曲线综合', '掌握椭圆、双曲线、抛物线定义和方程，处理综合位置关系。', ['直线与圆'], ['识别圆锥曲线模型', '处理弦长和离心率问题']),
    point('g12-derivative-application', '导数', '导数应用', '用导数研究单调性、极值、最值和恒成立问题。', ['导数基础和函数性质'], ['分析函数单调极值', '解决参数范围题']),
    point('g12-probability-statistics', '概率统计', '概率统计', '理解随机事件、条件概率、分布列和统计估计。', ['计数原理和基础概率'], ['计算常见概率', '读懂统计结论']),
    point('g12-solid-vector', '立体几何', '立体几何与空间向量', '用空间向量处理线面角、距离和位置关系。', ['平面向量和立体几何直观'], ['建立空间坐标系', '计算角度和距离']),
  ],
};

export const MATH_KNOWLEDGE_CATALOG: MathKnowledgePoint[] = Object.entries(
  KNOWLEDGE_POINT_SEEDS_BY_GRADE,
).flatMap(([gradeLevel, seeds]) => {
  const grade = gradeLevel as KnownGradeLevel;
  const gradeOption = GRADE_OPTION_BY_LEVEL.get(grade);
  const stage = gradeOption?.stage ?? 'middle';

  return seeds.map((seed) => ({
    ...seed,
    gradeLabel: getGradeLevelLabel(grade),
    gradeLevel: grade,
    stage,
    stageLabel: gradeOption?.stageLabel ?? getMathStageLabel(stage),
  }));
});

export function getMathKnowledgePointById(id: string | null | undefined) {
  if (!id) {
    return null;
  }

  return MATH_KNOWLEDGE_CATALOG.find((pointItem) => pointItem.id === id) ?? null;
}

export function getKnowledgePointsByGrade(gradeLevel: GradeLevel) {
  if (!gradeLevel) {
    return [];
  }

  return MATH_KNOWLEDGE_CATALOG.filter((pointItem) => pointItem.gradeLevel === gradeLevel);
}

export function resolveDefaultKnowledgeGrade(
  gradeLevel: GradeLevel,
  mathStage?: MathLearningStage,
): KnownGradeLevel {
  if (gradeLevel && GRADE_OPTION_BY_LEVEL.has(gradeLevel)) {
    return gradeLevel;
  }

  const stageDefault = mathStage
    ? ALL_MATH_GRADE_OPTIONS.find((option) => option.stage === mathStage)?.value
    : null;

  return stageDefault ?? DEFAULT_GRADE_LEVEL;
}

export function getDefaultKnowledgePointForGrade(
  gradeLevel: GradeLevel,
  mathStage?: MathLearningStage,
) {
  const resolvedGrade = resolveDefaultKnowledgeGrade(gradeLevel, mathStage);

  return getKnowledgePointsByGrade(resolvedGrade)[0] ?? null;
}

export function getRecommendedKnowledgePointsForGrade(
  gradeLevel: GradeLevel,
  limit = 4,
  mathStage?: MathLearningStage,
) {
  const resolvedGrade = resolveDefaultKnowledgeGrade(gradeLevel, mathStage);

  return getKnowledgePointsByGrade(resolvedGrade).slice(0, limit);
}
