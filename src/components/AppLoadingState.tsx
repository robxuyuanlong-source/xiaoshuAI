interface AppLoadingStateProps {
  label?: string;
}

/**
 * Provides a stable, non-interactive shell while a route is streaming.
 * The text label remains available to assistive technology while the visual
 * blocks preserve the final page geometry and reduce layout movement.
 */
export default function AppLoadingState({
  label = '正在加载页面',
}: AppLoadingStateProps) {
  return (
    <main
      aria-busy="true"
      aria-label={label}
      className="theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8"
      role="status"
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="mx-auto max-w-6xl animate-pulse space-y-6">
        <div className="h-16 max-w-xl rounded-lg bg-[var(--claude-bg-200)]" />
        <div className="h-52 rounded-lg bg-[var(--claude-bg-200)]" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-40 rounded-lg bg-[var(--claude-bg-200)]" />
          <div className="h-40 rounded-lg bg-[var(--claude-bg-200)]" />
        </div>
      </div>
    </main>
  );
}
