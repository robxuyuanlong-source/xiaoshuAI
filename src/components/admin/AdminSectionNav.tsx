'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ADMIN_NAV_ITEMS = [
  {
    description: '系统指标、常用入口',
    href: '/admin',
    label: '总览',
  },
  {
    description: '建号、权限、入口偏好',
    href: '/admin/users',
    label: '用户与权限',
  },
  {
    description: '全站视觉风格切换',
    href: '/admin/theme',
    label: '外观设置',
  },
  {
    description: '模型、Base URL、API Key',
    href: '/admin/model',
    label: '模型配置',
  },
  {
    description: '套餐、卡密、用户权益',
    href: '/admin/licenses',
    label: '会员授权',
  },
  {
    description: '关键动作追踪',
    href: '/admin/audit',
    label: '审计日志',
  },
];

function isActiveAdminPath(pathname: string, href: string) {
  if (href === '/admin') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminSectionNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="后台管理分区" className="space-y-2">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = isActiveAdminPath(pathname, item.href);

        return (
          <Link
            aria-current={isActive ? 'page' : undefined}
            className={[
              'block rounded-[1.2rem] border px-4 py-3 transition-colors',
              isActive
                ? 'border-[color:var(--claude-border-strong)] bg-[var(--claude-bg-000)] shadow-[var(--claude-shadow)]'
                : 'border-transparent text-[var(--claude-text-500)] hover:border-[color:var(--claude-border)] hover:bg-[var(--claude-bg-000)]',
            ].join(' ')}
            href={item.href}
            key={item.href}
          >
            <span className="block text-sm font-semibold text-[var(--claude-text-100)]">
              {item.label}
            </span>
            <span className="mt-1 block text-xs leading-5 text-[var(--claude-text-500)]">
              {item.description}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
