import React, { useState } from 'react';
import { History, Menu, Mic, Moon, Sparkles, Sun, X } from 'lucide-react';
import type { ThemeMode, UILang } from '../types/transcription';
import type { TranslationDict } from '../i18n/translations';
import { SupportPill } from './SupportPrompt';

interface HeaderProps {
  lang: UILang;
  theme: ThemeMode;
  t: TranslationDict;
  historyCount: number;
  onToggleLang: (lang: UILang) => void;
  onToggleTheme: () => void;
  onOpenHistory: () => void;
  onResetBrand: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  theme,
  t,
  historyCount,
  onToggleLang,
  onToggleTheme,
  onOpenHistory,
  onResetBrand,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const joappsUrl = lang === 'en' ? 'https://joapps.com.ar/en' : 'https://joapps.com.ar';

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Back to JoApps */}
        <div className="flex items-center">
          <a
            href={joappsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t.backToJoapps}
            aria-label={t.backToJoapps}
            className="group relative flex items-center rounded-lg px-2 py-1.5 transition hover:opacity-90"
            style={{ backgroundColor: 'transparent' }}
          >
            <img
              src="/joapps-logo.png"
              alt="JoApps"
              className="h-6 w-auto object-contain sm:h-7"
              style={{
                filter: theme === 'light' ? 'invert(1) contrast(1.1)' : 'none',
              }}
            />
            <span
              className="pointer-events-none absolute -bottom-8 left-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {t.backToJoapps}
            </span>
          </a>
        </div>

        {/* Center: VozNauta by JoApps */}
        <button
          type="button"
          onClick={onResetBrand}
          className="flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-95"
          aria-label="VozNauta by JoApps"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm"
            style={{
              backgroundColor: 'var(--accent-yellow)',
              color: 'var(--text-on-accent)',
            }}
          >
            <Mic className="h-5 w-5 stroke-[2.5]" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="flex items-center gap-1.5">
              <span className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                Voz<span style={{ color: 'var(--accent-yellow-text)' }}>Nauta</span>
              </span>
              <span
                className="rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                style={{
                  backgroundColor: 'var(--accent-yellow-soft)',
                  color: 'var(--accent-yellow-text-strong)',
                  border: '1px solid var(--accent-yellow-border)',
                }}
              >
                V1.0
              </span>
              <span
                className="hidden text-xs sm:inline"
                style={{ color: 'var(--text-muted)' }}
              >
                by <strong style={{ color: 'var(--text-secondary)' }}>JoApps</strong>
              </span>
            </span>
            <span
              className="hidden text-[11px] md:block"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.headerTagline}
            </span>
          </span>
        </button>

        {/* Right: Desktop controls */}
        <div className="flex items-center gap-2">
          <SupportPill lang={lang} appName="VozNauta" className="hidden md:inline-flex" />
          <div className="hidden items-center gap-2 lg:flex">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                color: 'var(--accent-yellow-text-strong)',
                border: '1px solid var(--accent-yellow-border)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.headerFreePill}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            className="nauta-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            title={t.historyTitle}
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.historyBtn}</span>
            {historyCount > 0 && (
              <span
                className="rounded-full px-1.5 py-0.2 text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--accent-yellow)',
                  color: 'var(--text-on-accent)',
                }}
              >
                {historyCount}
              </span>
            )}
          </button>

          {/* Language toggle */}
          <div
            className="hidden items-center rounded-xl p-0.5 sm:flex"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
            role="group"
            aria-label="Language"
          >
            {(['es', 'en'] as UILang[]).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onToggleLang(code)}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold uppercase transition"
                  style={{
                    backgroundColor: active ? 'var(--accent-yellow)' : 'transparent',
                    color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                  }}
                >
                  {code}
                </button>
              );
            })}
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="nauta-btn-secondary hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl sm:inline-flex"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="nauta-btn-secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl sm:hidden"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Slim mobile bar with Donate */}
      <div
        className="flex items-center justify-between gap-2 border-t px-4 py-1.5 md:hidden"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span className="truncate text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          {lang === 'en' ? '100% free · No sign-up' : '100% gratis · Sin registro'}
        </span>
        <SupportPill lang={lang} appName="VozNauta" placement="mobile_header_pill" />
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div
          className="border-t px-4 py-3 sm:hidden"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                color: 'var(--accent-yellow-text-strong)',
                border: '1px solid var(--accent-yellow-border)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              {t.headerFreePill}
            </span>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center rounded-xl p-0.5"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {(['es', 'en'] as UILang[]).map((code) => {
                  const active = lang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onToggleLang(code)}
                      className="rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase"
                      style={{
                        backgroundColor: active ? 'var(--accent-yellow)' : 'transparent',
                        color: active ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                      }}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                className="nauta-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-xl"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="mt-2.5">
            <SupportPill
              lang={lang}
              appName="VozNauta"
              variant="mobile"
              placement="mobile_menu_pill"
              onAfterClick={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}
    </header>
  );
};
