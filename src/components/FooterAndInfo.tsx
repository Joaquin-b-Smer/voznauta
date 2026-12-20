import React, { useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  FileAudio,
  FileText,
  Home,
  Instagram,
  Mic,
  Music,
  Radio,
  ShieldCheck,
  Sparkles,
  Subtitles,
  Zap,
} from 'lucide-react';
import type { UILang } from '../types/transcription';
import type { TranslationDict } from '../i18n/translations';
import { SEO_ROUTES, type SeoRouteDefinition } from '../lib/seoRoutes';

interface FooterAndInfoProps {
  lang: UILang;
  t: TranslationDict;
  activeRoutePath: string;
  onNavigateRoute: (route: SeoRouteDefinition) => void;
}

export const FooterAndInfo: React.FC<FooterAndInfoProps> = ({
  lang,
  t,
  activeRoutePath,
  onNavigateRoute,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const seoShortcuts = SEO_ROUTES.filter((r) => r.lang === lang);

  const highlights =
    lang === 'es'
      ? [
          {
            icon: FileAudio,
            title: 'Notas de WhatsApp en lote',
            desc: 'Arrastrá varios audios .ogg/.opus juntos y unilos en un solo texto limpio al instante.',
          },
          {
            icon: Radio,
            title: 'Reuniones sin bots',
            desc: 'Grabá Meet, Zoom o YouTube + tu mic en estéreo y separá "Vos" vs. "Reunión" gratis.',
          },
          {
            icon: Subtitles,
            title: 'Subtítulos SRT / VTT',
            desc: 'Presets listos para Reels/TikTok (28 chars) o YouTube (42 chars) con indicador de lectura.',
          },
          {
            icon: Zap,
            title: 'VAD + Limpieza 1 clic',
            desc: 'Recorta silencios largos automáticamente, borra muletillas y aplica tu glosario propio.',
          },
        ]
      : [
          {
            icon: FileAudio,
            title: 'Batch WhatsApp Voice Notes',
            desc: 'Drop multiple .ogg/.opus voice notes at once and merge them into one clean transcript.',
          },
          {
            icon: Radio,
            title: 'Bot-Free Meetings',
            desc: 'Capture Meet, Zoom, or YouTube + your mic in stereo to split "You" vs. "Meeting" for free.',
          },
          {
            icon: Subtitles,
            title: 'SRT / VTT Subtitles',
            desc: 'Instant presets for Reels/TikTok (28 chars) or YouTube (42 chars) with CPS pacing.',
          },
          {
            icon: Zap,
            title: 'VAD + 1-Click Cleanup',
            desc: 'Automatically trims dead silence, removes filler words, and enforces your custom glossary.',
          },
        ];

  const langSuffix = lang === 'en' ? '/en' : '';
  const joappsSuite = [
    {
      name: 'StemNauta',
      url: `https://stemnauta.joapps.com.ar${langSuffix}`,
      icon: Music,
      desc:
        lang === 'es'
          ? 'Separá cualquier canción en 5 pistas reales con IA local y metrónomo inteligente.'
          : 'Split any song into 5 real stems with local AI and a smart metronome.',
    },
    {
      name: 'ConverNauta',
      url: `https://convernauta.joapps.com.ar${langSuffix}`,
      icon: FileAudio,
      desc:
        lang === 'es'
          ? 'Conversor multimedia 100% local de imágenes, video y audio sin subir archivos.'
          : '100% local image, video, and audio converter directly in your browser.',
    },
    {
      name: 'PDFNauta',
      url: `https://pdfnauta.joapps.com.ar${langSuffix}`,
      icon: FileText,
      desc:
        lang === 'es'
          ? 'Suite PDF local: OCR a Word, tablas a Excel, unir, comprimir, firmar y proteger.'
          : 'Local PDF suite: OCR to Word, tables to Excel, merge, compress, sign & protect.',
    },
    {
      name: 'VeriNauta',
      url: 'https://verinauta.joapps.com.ar/',
      icon: Instagram,
      desc:
        lang === 'es'
          ? 'Analizador de seguidores de Instagram 100% local, sin contraseñas ni bloqueos.'
          : '100% local Instagram followers analyzer without passwords or account risk.',
    },
    {
      name: 'ModiNauta',
      url: `https://modinauta.joapps.com.ar${langSuffix}`,
      icon: Home,
      desc:
        lang === 'es'
          ? 'Rediseñá espacios con IA gratis a partir de una foto, con Antes/Después y presupuesto.'
          : 'Redesign rooms with AI for free from a photo, with Before/After slider & budget.',
    },
  ];

  return (
    <>
      {/* Highlights Grid */}
      <section className="mx-auto mt-14 max-w-[1160px] px-4 sm:px-6">
        <h2 className="font-display mb-5 text-center text-xl font-extrabold tracking-tight sm:text-2xl">
          {t.featuresTitle}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="nauta-card rounded-2xl p-5">
                <span
                  className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--accent-yellow-soft)',
                    color: 'var(--accent-yellow-text)',
                    border: '1px solid var(--accent-yellow-border)',
                  }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-display text-sm font-bold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Synergy banner with StemNauta */}
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"
          style={{
            backgroundColor: 'var(--accent-yellow-soft)',
            border: '1px solid var(--accent-yellow-border)',
          }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-yellow-text)' }} />
            <span>
              {t.stemHintText}{' '}
              <a
                href={`https://stemnauta.joapps.com.ar${langSuffix}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
                style={{ color: 'var(--accent-yellow-text-strong)' }}
              >
                StemNauta by JoApps
              </a>
              .
            </span>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto mt-14 max-w-[920px] px-4 sm:px-6" id="faq">
        <h2 className="font-display mb-5 text-center text-xl font-extrabold tracking-tight sm:text-2xl">
          {t.faqTitle}
        </h2>
        <div className="space-y-2.5">
          {t.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="nauta-card overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display text-sm font-bold">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--accent-yellow-text)' }}
                  />
                </button>
                {isOpen && (
                  <div
                    className="border-t px-5 py-3.5 text-xs leading-relaxed sm:text-sm"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SEO Direct Access Shortcuts (Crawlable internal links matching PDFNauta / StemNauta) */}
      <section className="mx-auto mt-12 max-w-[1160px] px-4 sm:px-6">
        <h2 className="font-display mb-4 text-center text-base font-extrabold tracking-tight sm:text-lg">
          {lang === 'es'
            ? 'Accesos directos de VozNauta (100% locales)'
            : 'VozNauta direct tools (100% local)'}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {seoShortcuts.map((route) => {
            const active = activeRoutePath === route.path;
            return (
              <a
                key={route.path}
                href={route.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateRoute(route);
                }}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold transition"
                style={{
                  backgroundColor: active ? 'var(--accent-yellow-soft)' : 'var(--bg-card)',
                  color: active ? 'var(--accent-yellow-text-strong)' : 'var(--text-secondary)',
                  border: active
                    ? '1px solid var(--accent-yellow-border-strong)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                {route.shortLabel}
              </a>
            );
          })}
        </div>
      </section>

      {/* JoApps Nauta Ecosystem */}
      <section className="mx-auto mt-14 max-w-[1160px] px-4 sm:px-6">
        <h2 className="font-display mb-5 text-center text-lg font-extrabold tracking-tight sm:text-xl">
          {t.ecosystemTitle}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {joappsSuite.map((app) => {
            const Icon = app.icon;
            return (
              <a
                key={app.name}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="nauta-card group rounded-2xl p-4 transition hover:border-yellow-400/50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent-yellow-text)',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-display text-sm font-extrabold">
                      {app.name.replace('Nauta', '')}
                      <span style={{ color: 'var(--accent-yellow-text)' }}>Nauta</span>
                    </span>
                  </div>
                  <ExternalLink
                    className="h-3.5 w-3.5 opacity-45 transition group-hover:opacity-100"
                    style={{ color: 'var(--text-secondary)' }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {app.desc}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Footer — JoApps Nauta Parity */}
      <footer
        className="mt-16 border-t"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: 'var(--accent-yellow)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  <Mic className="h-4 w-4 stroke-[2.5]" />
                </span>
                <span className="font-display text-sm font-extrabold">
                  Voz<span style={{ color: 'var(--accent-yellow-text)' }}>Nauta</span>{' '}
                  <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                    by JoApps
                  </span>
                </span>
              </div>

              <div className="flex items-start gap-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: 'var(--status-success-icon)' }}
                />
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>{t.footerPrivacyStrong}</strong>{' '}
                  {t.footerPrivacyRest}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`https://joapps.com.ar${langSuffix}`}
                target="_blank"
                rel="noopener noreferrer"
                className="nauta-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <span>{t.footerVisitJoapps}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div
            className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <span>© {new Date().getFullYear()} JoApps · VozNauta</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <a
                href={lang === 'en' ? 'https://joapps.com.ar/en/privacy' : 'https://joapps.com.ar/privacidad'}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:underline"
              >
                {lang === 'en' ? 'Privacy Policy' : 'Privacidad'}
              </a>
              <a
                href={lang === 'en' ? 'https://joapps.com.ar/en/terms' : 'https://joapps.com.ar/terminos'}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:underline"
              >
                {lang === 'en' ? 'Terms of Use' : 'Términos'}
              </a>
              <a
                href={`https://joapps.com.ar${langSuffix}#contacto`}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:underline"
              >
                {lang === 'en' ? 'Contact' : 'Contacto'}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
