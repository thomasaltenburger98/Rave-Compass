const AMSTERDAM_TZ = 'Europe/Amsterdam';

export const formatDate = (iso?: string, locale: string = 'en-GB') => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale, {
    timeZone: AMSTERDAM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
};

export const formatTime = (iso?: string, locale: string = 'en-GB') => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale, {
    timeZone: AMSTERDAM_TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
};

export const formatDateTime = (iso?: string, locale: string = 'en-GB') => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale, {
    timeZone: AMSTERDAM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
};

export const formatDayKey = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  // Build YYYY-MM-DD in Amsterdam timezone
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: AMSTERDAM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const year = parts.find(p => p.type === 'year')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  return `${year}-${month}-${day}`;
};

