import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface ContentShowcasePageProps {
  icon: LucideIcon;
  badge: string;
  title: string;
  subtitle: string;
  theme: 'light' | 'dark';
  isLoading: boolean;
  error: string | null;
  loadingMessage: string;
  emptyMessage?: string;
  children: React.ReactNode;
}

export const ContentShowcasePage: React.FC<ContentShowcasePageProps> = ({
  icon: Icon,
  badge,
  title,
  subtitle,
  theme,
  isLoading,
  error,
  loadingMessage,
  emptyMessage,
  children,
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={
        isDark
          ? 'min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-cyan-950'
          : 'min-h-screen bg-gradient-to-b from-white via-slate-50 to-cyan-50'
      }
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section
          className={
            isDark
              ? 'rounded-[2rem] border border-white/10 bg-white/5 px-8 py-10 text-white backdrop-blur'
              : 'rounded-[2rem] border border-slate-200 bg-white px-8 py-10 text-slate-900 shadow-xl shadow-slate-200/70'
          }
        >
          <div className="max-w-3xl">
            <div
              className={
                isDark
                  ? 'inline-flex items-center rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200'
                  : 'inline-flex items-center rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700'
              }
            >
              <Icon className="mr-2 h-3.5 w-3.5" />
              {badge}
            </div>
            <h1 className={`mt-4 text-4xl font-black sm:text-5xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {title}
            </h1>
            <p className={`mt-3 max-w-3xl text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {subtitle}
            </p>
          </div>
        </section>

        {isLoading ? (
          <section className="mt-8">
            <div
              className={
                isDark
                  ? 'rounded-[1.75rem] border border-white/10 bg-white/5 p-6 text-white backdrop-blur'
                  : 'rounded-[1.75rem] border border-slate-200 bg-white p-6 text-slate-700 shadow-lg shadow-slate-200/60'
              }
            >
              {loadingMessage}
            </div>
          </section>
        ) : error ? (
          <section className="mt-8">
            <div
              className={
                isDark
                  ? 'rounded-[1.75rem] border border-rose-300/30 bg-rose-500/10 p-6 text-rose-100'
                  : 'rounded-[1.75rem] border border-rose-200 bg-rose-50 p-6 text-rose-700'
              }
            >
              {error}
            </div>
          </section>
        ) : emptyMessage ? (
          <section className="mt-8">
            <div
              className={
                isDark
                  ? 'rounded-[1.75rem] border border-dashed border-white/15 bg-white/5 p-8 text-center text-slate-200 backdrop-blur'
                  : 'rounded-[1.75rem] border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600 shadow-lg shadow-slate-200/50'
              }
            >
              {emptyMessage}
            </div>
          </section>
        ) : (
          <section className="mt-8">{children}</section>
        )}
      </div>
    </div>
  );
};
