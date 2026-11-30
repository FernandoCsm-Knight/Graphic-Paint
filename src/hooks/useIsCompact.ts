import { useSyncExternalStore } from 'react';

/** Phones, tablets and narrow windows: docked controls instead of floating cards. */
const COMPACT_QUERY = '(max-width: 767px), (pointer: coarse)';

const subscribe = (onChange: () => void) => {
    const query = window.matchMedia(COMPACT_QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
};

export const useIsCompact = () => useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COMPACT_QUERY).matches,
    () => false,
);
