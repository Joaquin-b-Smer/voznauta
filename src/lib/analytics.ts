export const GA_MEASUREMENT_ID = 'G-NTQG78DG1S';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let lastTrackedKey = '';

export function trackPageView(path: string, title?: string, lang?: string): void {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    const resolvedTitle = title || document.title;
    const key = `${path}|${resolvedTitle}|${lang || ''}`;
    if (key === lastTrackedKey) return;
    lastTrackedKey = key;

    window.gtag('event', 'page_view', {
      app_name: 'VozNauta',
      page_path: path,
      page_title: resolvedTitle,
      page_location: window.location.href,
      ...(lang ? { language: lang } : {}),
    });
  } catch {
    // Ignore analytics errors (e.g. adblockers)
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
): void {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', eventName, {
        app_name: 'VozNauta',
        ...params,
      });
    }
  } catch {
    // Ignore analytics errors
  }
}
