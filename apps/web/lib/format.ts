export function formatPrice(minor: number): string {
  if (minor === 0) return 'Free';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

export function formatEventWhen(iso: string) {
  const value = new Date(iso);

  return {
    day: new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(value),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(value),
    weekday: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(value),
    time: new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(value),
    long: new Intl.DateTimeFormat('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(value),
  };
}

export function hasEventStarted(iso: string, now = new Date()): boolean {
  return new Date(iso).getTime() <= now.getTime();
}
