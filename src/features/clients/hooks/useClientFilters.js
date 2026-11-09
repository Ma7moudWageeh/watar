import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';

export const CLIENTS_VIEW_STATE_KEY = 'alpha_clients_view_state';

export function readStoredViewState() {
  try {
    const raw = sessionStorage.getItem(CLIENTS_VIEW_STATE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read clients view state from sessionStorage:', e);
  }
  return null;
}

export function writeStoredViewState(state) {
  try {
    sessionStorage.setItem(CLIENTS_VIEW_STATE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to write clients view state to sessionStorage:', e);
  }
}

export function useClientFilters({ isOwner } = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const storedState = useMemo(() => readStoredViewState(), []);

  const initialFilter = (() => {
    let filter = 'all';
    if (location.state?.initialTab) filter = location.state.initialTab.toLowerCase();
    else if (searchParams.get('status')) filter = searchParams.get('status').toLowerCase();
    else if (storedState?.activeTab) filter = storedState.activeTab.toLowerCase();

    if (!isOwner && filter === 'active') {
      filter = 'all';
    }
    return filter;
  })();

  const [statusFilter, setStatusFilter] = useState(initialFilter);

  const initialSearch = (() => {
    if (!location.state?.initialTab && !searchParams.get('status') && storedState?.searchQuery) {
      return storedState.searchQuery;
    }
    return '';
  })();

  const [searchQuery, setSearchQuery] = useState(initialSearch);

  const scrollRestoredRef = useRef(false);

  const getScrollOffset = useCallback(() => {
    const windowTop = window.scrollY || window.pageYOffset || 0;
    const docTop = document.documentElement ? document.documentElement.scrollTop : 0;
    const bodyTop = document.body ? document.body.scrollTop : 0;
    const mainEl = document.querySelector('main');
    const mainTop = mainEl ? mainEl.scrollTop : 0;

    let containerTop = 0;
    const scrollContainers = document.querySelectorAll('.overflow-y-auto, [data-scroll-container]');
    scrollContainers.forEach((el) => {
      if (el.scrollTop > containerTop) {
        containerTop = el.scrollTop;
      }
    });

    return Math.max(windowTop, docTop, bodyTop, mainTop, containerTop);
  }, []);

  const setScrollOffset = useCallback((offset) => {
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
      if (el.scrollHeight > el.clientHeight) {
        el.scrollTop = offset;
      }
    });
  }, []);

  const handleOpenClient = useCallback((clientId) => {
    const currentOffset = getScrollOffset();
    const state = {
      activeTab: statusFilter,
      searchQuery: searchQuery || '',
      scrollOffset: currentOffset,
      shouldRestoreScroll: true,
    };
    writeStoredViewState(state);
    navigate(`/clients/${clientId}`);
  }, [getScrollOffset, statusFilter, searchQuery, navigate]);

  const setActiveTab = useCallback((tab) => {
    const lower = tab.toLowerCase();
    setStatusFilter(lower);
    scrollRestoredRef.current = true;
    setScrollOffset(0);
    const stored = readStoredViewState() || {};
    stored.activeTab = lower;
    stored.scrollOffset = 0;
    stored.shouldRestoreScroll = false;
    writeStoredViewState(stored);
  }, [setScrollOffset]);

  const handleSearchChange = useCallback((val) => {
    setSearchQuery(val);
    const stored = readStoredViewState() || {};
    stored.searchQuery = val;
    writeStoredViewState(stored);
  }, []);

  useEffect(() => {
    if (location.state?.initialTab) {
      const tab = location.state.initialTab.toLowerCase();
      setStatusFilter(tab);
      scrollRestoredRef.current = true;
      const stored = readStoredViewState() || {};
      stored.activeTab = tab;
      stored.shouldRestoreScroll = false;
      stored.scrollOffset = 0;
      writeStoredViewState(stored);
    } else if (searchParams.get('status')) {
      const tab = searchParams.get('status').toLowerCase();
      setStatusFilter(tab);
      scrollRestoredRef.current = true;
      const stored = readStoredViewState() || {};
      stored.activeTab = tab;
      stored.shouldRestoreScroll = false;
      stored.scrollOffset = 0;
      writeStoredViewState(stored);
    }
  }, [location.state, searchParams]);

  // Continuously record scroll position so the latest offset is preserved
  useEffect(() => {
    const onScroll = () => {
      const stored = readStoredViewState();
      if (stored) {
        const offset = getScrollOffset();
        if (offset > 0) {
          stored.scrollOffset = offset;
          writeStoredViewState(stored);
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
  }, [getScrollOffset]);

  // Precise scroll restoration after asynchronous client list render
  const restoreScroll = useCallback((loading, clients) => {
    if (loading || !clients || clients.length === 0 || scrollRestoredRef.current) return;

    const stored = readStoredViewState();
    if (stored && stored.shouldRestoreScroll && stored.scrollOffset > 0) {
      scrollRestoredRef.current = true;
      const targetOffset = stored.scrollOffset;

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
      writeStoredViewState(stored);

      return () => clearTimeout(timer);
    }
  }, [setScrollOffset]);

  const activeTab = (statusFilter || 'all').toUpperCase();

  useEffect(() => {
    if (!isOwner && activeTab === 'ACTIVE') {
      setActiveTab('ALL');
    }
  }, [isOwner, activeTab, setActiveTab]);

  return {
    statusFilter,
    setStatusFilter,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    handleSearchChange,
    handleOpenClient,
    restoreScroll,
  };
}

export default useClientFilters;
