import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export const DASHBOARD_VIEW_STATE_KEY = 'alpha_dashboard_view_state';

export function readDashboardViewState(storageKey = DASHBOARD_VIEW_STATE_KEY) {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read dashboard view state from sessionStorage:', e);
  }
  return null;
}

export function writeDashboardViewState(state, storageKey = DASHBOARD_VIEW_STATE_KEY) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to write dashboard view state to sessionStorage:', e);
  }
}

export function getScrollOffset() {
  const windowTop = window.scrollY || window.pageYOffset || 0;
  const docTop = document.documentElement ? document.documentElement.scrollTop : 0;
  const bodyTop = document.body ? document.body.scrollTop : 0;
  const mainEl = document.querySelector('main');
  const mainTop = mainEl ? mainEl.scrollTop : 0;

  let containerTop = 0;
  const scrollContainers = document.querySelectorAll('.overflow-y-auto, [data-scroll-container]');
  scrollContainers.forEach((el) => {
    if (el.scrollHeight > el.clientHeight && !el.closest('.card')) {
      if (el.scrollTop > containerTop) {
        containerTop = el.scrollTop;
      }
    }
  });

  return Math.max(windowTop, docTop, bodyTop, mainTop, containerTop);
}

export function setScrollOffset(offset) {
  if (typeof offset !== 'number' || offset <= 0) return;

  window.scrollTo({ top: offset, behavior: 'instant' });
  if (document.documentElement) {
    document.documentElement.scrollTop = offset;
  }
  if (document.body) {
    document.body.scrollTop = offset;
  }

  const mainEl = document.querySelector('main');
  if (mainEl) {
    mainEl.scrollTop = offset;
  }

  const scrollContainers = document.querySelectorAll('.overflow-y-auto, [data-scroll-container]');
  scrollContainers.forEach((el) => {
    if (el.scrollHeight > el.clientHeight && !el.closest('.card')) {
      el.scrollTop = offset;
    }
  });
}

export function useScrollRestoration({ loading, storageKey = DASHBOARD_VIEW_STATE_KEY } = {}) {
  const navigate = useNavigate();
  const scrollRestoredRef = useRef(false);

  const handleNavigateToClient = (clientId) => {
    const currentOffset = getScrollOffset();
    writeDashboardViewState({
      scrollY: currentOffset,
      shouldRestoreScroll: true
    }, storageKey);
    navigate(`/clients/${clientId}`, { state: { from: '/dashboard' } });
  };

  // Continuously record scroll position so the latest offset is preserved
  useEffect(() => {
    const onScroll = () => {
      const stored = readDashboardViewState(storageKey);
      if (stored) {
        const offset = getScrollOffset();
        if (offset > 0) {
          stored.scrollY = offset;
          writeDashboardViewState(stored, storageKey);
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const mainEl = document.querySelector('main');
    if (mainEl) mainEl.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (mainEl) mainEl.removeEventListener('scroll', onScroll);
    };
  }, [storageKey]);

  // Precise scroll restoration after asynchronous dashboard data render
  useEffect(() => {
    if (loading || scrollRestoredRef.current) return;

    const stored = readDashboardViewState(storageKey);
    if (stored && stored.shouldRestoreScroll && stored.scrollY > 0) {
      scrollRestoredRef.current = true;
      const targetOffset = stored.scrollY;

      const timer = setTimeout(() => {
        requestAnimationFrame(() => {
          setScrollOffset(targetOffset);

          // Verification pass after layout settling
          setTimeout(() => {
            setScrollOffset(targetOffset);
          }, 30);
        });
      }, 50);

      stored.shouldRestoreScroll = false;
      writeDashboardViewState(stored, storageKey);

      return () => clearTimeout(timer);
    }
  }, [loading, storageKey]);

  return {
    handleNavigateToClient,
    getScrollOffset,
    setScrollOffset
  };
}
