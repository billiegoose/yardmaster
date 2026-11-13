import { Moon, Pause, Play, Settings, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useHealth, usePatchSettings, useSettings } from '@/api/settings';
import { useStreamStatus } from '@/api/stream';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tip } from '@/components/ui/tooltip';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-5', className)} aria-hidden>
      <rect width="32" height="32" rx="7" className="fill-foreground/8" />
      <rect x="6" y="7" width="5" height="18" rx="1.5" className="fill-stage-running" />
      <rect x="13.5" y="7" width="5" height="12" rx="1.5" className="fill-stage-needs-input" />
      <rect x="21" y="7" width="5" height="7" rx="1.5" className="fill-stage-done" />
    </svg>
  );
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Tip content={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
      <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label="Toggle theme">
        {theme === 'dark' ? <Sun /> : <Moon />}
      </Button>
    </Tip>
  );
}

/** Global "Pause all": stops auto-run from starting anything on any board. */
export function PauseAllToggle() {
  const settings = useSettings();
  const patch = usePatchSettings();
  const paused = settings.data?.pauseAll ?? false;
  return (
    <Tip
      content={
        paused
          ? 'Auto-run is paused on every board. Running threads continue.'
          : 'Pause auto-run on every board (running threads continue)'
      }
    >
      <Button
        variant={paused ? 'warning' : 'ghost'}
        size="sm"
        disabled={!settings.data}
        onClick={() => patch.mutate({ pauseAll: !paused })}
        aria-pressed={paused}
      >
        {paused ? <Play /> : <Pause />}
        {paused ? 'Resume all' : 'Pause all'}
      </Button>
    </Tip>
  );
}

function ConnectionDot() {
  const status = useStreamStatus();
  const health = useHealth();
  if (status === 'open' && !health.data?.fake) return null;
  return (
    <div className="flex items-center gap-1.5">
      {health.data?.fake && (
        <Tip content="The server is using the scripted fake T3 client (YARDMASTER_FAKE_T3=1). No real agents run.">
          <Badge variant="outline" size="sm">
            Fake T3 mode
          </Badge>
        </Tip>
      )}
      {status !== 'open' && (
        <Tip content="Live updates are disconnected; reconnecting…">
          <span className="flex items-center gap-1 text-2xs text-muted-foreground">
            <span className="size-1.5 animate-pulse rounded-full bg-warning" />
            {status === 'connecting' ? 'connecting' : 'reconnecting'}
          </span>
        </Tip>
      )}
    </div>
  );
}

/** Top bar shared by every page: logo/breadcrumb on the left, global controls on the right. */
export function AppHeader({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-background px-3">
      <Link to="/" className="flex shrink-0 items-center gap-2 rounded-md px-1 py-1 hover:bg-accent" aria-label="All boards">
        <Logo />
        <span className="hidden text-[13px] font-semibold tracking-tight sm:inline">Yardmaster</span>
      </Link>
      {children && <span className="text-muted-foreground/50">/</span>}
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      <div className="flex shrink-0 items-center gap-1">
        <ConnectionDot />
        {actions}
        <PauseAllToggle />
        <Tip content="Settings">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link to="/settings" aria-label="Settings">
              <Settings />
            </Link>
          </Button>
        </Tip>
        <ThemeToggle />
      </div>
    </header>
  );
}
