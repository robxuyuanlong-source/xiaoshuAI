import type { Metadata } from 'next';
import './globals.css';
import ModelReadinessBanner from '@/components/ModelReadinessBanner';
import { readAppTheme } from '@/lib/appTheme';

export const metadata: Metadata = {
  title: '晓数 AI 成人自学系统',
  description: '把诊断、计划、导学、练习、测评、记忆和报告连接成可追踪的成人自学闭环。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = readAppTheme();

  return (
    <html lang="zh-CN">
      <body data-ui-theme={theme}>
        <ModelReadinessBanner />
        {children}
      </body>
    </html>
  );
}
