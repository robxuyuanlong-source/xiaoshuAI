import Link from 'next/link';

export const metadata = {
  title: '隐私与 AI 使用说明 | 晓数',
};

const SECTIONS = [
  ['适用人群', '本参赛版本仅面向年满 18 周岁的成人自学者，不面向未成年人提供注册或监护服务。'],
  ['收集的数据', '系统保存账号资料、成人确认时间、学习目标、基线诊断、对话、计划、练习与测评结果、长期学习记忆和工作流运行记录。日志只保存脱敏摘要，不记录密码、API Key、完整对话或附件正文。'],
  ['AI 与第三方服务', '对话内容和你主动上传的图片、PDF 或 Word 文件会发送到管理员配置的第三方 AI 模型服务进行推理。请勿上传身份证件、金融账户、医疗记录、商业机密或其他无权处理的资料。'],
  ['附件处理', '附件只用于当前学习请求与会话回看。系统限制文件数量和大小；损坏文件、无可读文本或不支持的格式会明确报错，不会据此虚构结论。'],
  ['你的控制权', '你可以在个人资料页修改学习目标，也可以永久删除账号。删除会一并清除会话、附件解析内容、诊断、计划、测评、报告、学习记忆和工作流记录。'],
  ['教育用途边界', 'AI 输出仅用于辅助学习，可能包含错误或遗漏，不构成考试承诺、学历认证、医疗、法律、财务或职业决策建议。重要结论请查阅权威资料或咨询具备资质的专业人士。'],
] as const;

export default function PrivacyPage() {
  return (
    <main className="theme-shell-auth min-h-screen px-4 py-10 sm:px-6">
      <article className="claude-card mx-auto max-w-3xl rounded-lg p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase text-[var(--claude-accent)]">Privacy & AI</p>
        <h1 className="mt-2 text-3xl font-semibold text-[var(--claude-text-100)]">隐私与 AI 使用说明</h1>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">更新日期：2026 年 8 月 7 日</p>
        <div className="mt-7 space-y-6">
          {SECTIONS.map(([title, body]) => (
            <section key={title}>
              <h2 className="text-lg font-semibold text-[var(--claude-text-100)]">{title}</h2>
              <p className="mt-2 text-sm leading-7 text-[var(--claude-text-300)]">{body}</p>
            </section>
          ))}
        </div>
        <Link className="claude-button-secondary mt-8 inline-flex min-h-11 items-center rounded-lg px-4 text-sm" href="/">
          返回系统
        </Link>
      </article>
    </main>
  );
}
