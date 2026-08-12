import Link from 'next/link';
import styles from '../../app/page.module.css';
import { CAPABILITIES, JOURNEY, METRICS, NAV_ITEMS, buildPortals } from './productHomeData';

interface ProductHomeProps {
  studentHref: string;
  studioHref: string;
}

function SectionIntro({
  description,
  eyebrow,
  title,
}: {
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--claude-accent)]">
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--claude-text-100)] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-sm leading-7 text-[var(--claude-text-300)] sm:text-base">
        {description}
      </p>
    </div>
  );
}

function CapabilityIcon({ index }: { index: number }) {
  const labels = ['导', '练', '报', '台', '忆', '统'];
  return <span className={styles.capabilityIcon}>{labels[index] ?? '学'}</span>;
}

export default function ProductHome({ studentHref, studioHref }: ProductHomeProps) {
  const portals = buildPortals({ studentHref, studioHref });

  return (
    <main className={`theme-shell-home ${styles.page}`}>
      <nav className={styles.nav}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark}>晓</span>
            <span className={styles.brandText}>晓数学习系统</span>
          </Link>
          <div className="hidden items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => (
              <Link className={styles.navLink} href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link className={styles.navGhost} href="/login">登录</Link>
            <Link className={styles.navPrimary} href={studentHref}>免费开始</Link>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1fr_0.95fr]">
          <div>
            <div className={styles.heroBadge}>
              <span className={styles.heroBadgeDot} />
              AI 成人自学伙伴
            </div>
            <h1 className={`${styles.heroTitle} mt-6`}>
              <span className={styles.heroTitleLine}>
                把能力目标
                <span className={styles.accentText}>变成计划</span>
              </span>
              <span className={styles.heroTitleLine}>
                让每次进步
                <span className={styles.accentText}>有据可循</span>
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--claude-text-300)] sm:text-lg">
              晓数用 AI 校准学习起点、规划学习路径，把导学、练习、答疑和报告串成一条可执行的成人自学闭环。
              从目标诊断到阶段复盘，打开就知道当前该学什么、怎么练、哪里还要补。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={styles.heroPrimary} href={studentHref}>
                免费开启学习计划
              </Link>
              <Link className={styles.heroSecondary} href={studioHref}>
                体验智能答疑
              </Link>
              <Link className={styles.textLink} href="#proof">
                查看成长闭环
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-4 text-sm text-[var(--claude-text-500)]">
              <span className={styles.heroProof}>打开即学</span>
              <span className={styles.heroProof}>薄弱点精准补强</span>
              <span className={styles.heroProof}>个人报告可追溯</span>
              <span className={styles.heroProof}>难题讲到懂</span>
            </div>
          </div>

          <div className={styles.heroCanvas}>
            <div className={styles.previewShell}>
              <div className={styles.previewTopBar}>
                <span />
                <span />
                <span />
              </div>
              <div className={styles.previewFrame}>
                <div className={styles.previewHeroCard}>
                  <p className={styles.previewLabel}>Adult Learning</p>
                  <p className={styles.previewTitle}>把当前最重要的一步直接放到学习首页。</p>
                </div>
                <div className={styles.previewStageRail}>
                  <span className={`${styles.previewStageChip} ${styles.previewStageChipActive}`}>
                    智能导学进行中
                  </span>
                  <span className={styles.previewStageChip}>精准练习</span>
                  <span className={styles.previewStageChip}>报告复盘</span>
                </div>
                <div className={styles.previewGrid}>
                  <div className={styles.previewCard}>
                    <p className={styles.previewLabel}>导学</p>
                    <ul className={styles.previewList}>
                      <li>先讲透概念</li>
                      <li>追问关键卡点</li>
                    </ul>
                  </div>
                  <div className={styles.previewCard}>
                    <p className={styles.previewLabel}>练习</p>
                    <ul className={styles.previewList}>
                      <li>薄弱点强化</li>
                      <li>练后再复盘</li>
                    </ul>
                  </div>
                </div>
                <div className={styles.previewStudio}>
                  <div>
                    <p className={styles.previewLabel}>AI Studio</p>
                    <p className={styles.previewStudioText}>
                      难题不止给答案，还能拆步骤、画图示并通过追问检查理解。
                    </p>
                  </div>
                  <div className={styles.previewStudioTag}>AI Interactive Tutor</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8" id="proof">
        <SectionIntro
          description="不靠感觉判断学习效果。每次导学、练习和复盘都会沉淀成可追踪的学习证据，让你知道下一步。"
          eyebrow="Growth Feedback"
          title="把每一次学习，变成自己看得见的进步"
        />
        <div className={styles.metricStrip}>
          {METRICS.map((metric) => (
            <article className={styles.metricCard} key={metric.label}>
              <p className={styles.metricLabel}>{metric.label}</p>
              <p className={styles.metricValue}>{metric.value}</p>
              <p className={styles.metricDetail}>{metric.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8" id="capabilities">
        <SectionIntro
          description="从阶段导学到练习测评，再到个人报告和深度答疑，晓数把成人自学的关键动作整合在一起。"
          eyebrow="Core Features"
          title="让学、练、问、看报告一站完成"
        />
        <div className={styles.capabilityGrid}>
          {CAPABILITIES.map((capability, index) => (
            <article className={styles.capabilityCard} key={capability.title}>
              <CapabilityIcon index={index} />
              <p className="mt-5 text-xl font-semibold text-[var(--claude-text-100)]">
                {capability.title}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--claude-text-300)]">
                {capability.summary}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {capability.tags.map((tag) => (
                  <span className={styles.capabilityTag} key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8" id="journey">
        <SectionIntro
          description="不是学完就散，而是从诊断开始，一路带到练习、测评和复盘，让每一次学习都自然接上下一步。"
          eyebrow="Learning Journey"
          title="从诊断到复盘，持续推动能力目标落地"
        />
        <div className={styles.loopPanel}>
          {JOURNEY.map((step) => (
            <article className={styles.loopCard} key={step.step}>
              <span className={styles.loopStep}>{step.step}</span>
              <p className="mt-4 text-lg font-semibold text-[var(--claude-text-100)]">
                {step.title}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--claude-text-300)]">
                {step.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8" id="portals">
        <SectionIntro
          description="日常推进走自学平台，复杂问题进入 AI 工作台。一个账号打通学习路径、答疑记录和个人反馈。"
          eyebrow="Two Entry Points"
          title="学习任务不同，入口也更高效"
        />
        <div className={styles.portalGrid}>
          {portals.map((portal, index) => (
            <article
              className={[
                styles.portalCard,
                index === 0 ? styles.portalPrimary : styles.portalSecondary,
              ].join(' ')}
              key={portal.title}
            >
              <p className={styles.portalKicker}>{portal.kicker}</p>
              <h3 className="mt-4 text-2xl font-semibold text-[var(--claude-text-100)]">
                {portal.title}
              </h3>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--claude-text-300)]">
                {portal.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {portal.features.map((feature) => (
                  <span className={styles.portalTag} key={feature}>
                    {feature}
                  </span>
                ))}
              </div>
              <Link className={styles.portalButton} href={portal.href}>
                {portal.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-18 pt-8 sm:px-6 lg:px-8">
        <div className={styles.ctaSection}>
          <p className={styles.ctaEyebrow}>
            Start Learning
          </p>
          <h2 className={styles.ctaTitle}>
            现在开始，建立你的 AI 自学闭环
          </h2>
          <p className={styles.ctaCopy}>
            先从真实能力目标出发，让 AI 帮你校准起点、讲透难点并持续复盘。
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className={styles.ctaPrimary} href={studentHref}>
              免费开启学习计划
            </Link>
            <Link className={styles.ctaSecondary} href={studioHref}>
              体验智能答疑
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
