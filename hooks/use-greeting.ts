'use client';

import { useSyncExternalStore } from 'react';

const fellowshipHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam',
  hour: 'numeric',
  hourCycle: 'h23',
});

function getGreeting() {
  const hour = Number(fellowshipHour.format(new Date()));
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function subscribe(refresh: () => void) {
  const timer = window.setInterval(refresh, 30_000);
  window.addEventListener('focus', refresh);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', refresh);
  };
}

export function useGreeting() {
  return useSyncExternalStore(subscribe, getGreeting, () => 'Hello');
}
