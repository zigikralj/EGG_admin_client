import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

export const MOBILE_MESSAGING_STATE_KEY = '__mobileMessaging';

export type MobileMessagingView =
  | { kind: 'closed' }
  | { kind: 'list' }
  | { kind: 'new' }
  | { kind: 'chat'; conversationId: string; title?: string; groupDetails?: boolean };

export type ActiveMobileMessagingView = Exclude<MobileMessagingView, { kind: 'closed' }>;

export interface MobileMessagingHistoryEntry {
  view: ActiveMobileMessagingView;
  /** Number of mobile messaging history entries above the base route (>= 1). */
  depth: number;
}

export interface UseMobileMessagingHistoryOptions {
  enabled: boolean;
  currentView: MobileMessagingView;
  onApplyView: (view: MobileMessagingView) => void;
}

export interface UseMobileMessagingHistoryResult {
  goBack: () => void;
  closeAll: () => void;
}

function isSameMobileView(a: MobileMessagingView, b: MobileMessagingView): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'chat' && b.kind === 'chat') {
    return (
      a.conversationId === b.conversationId &&
      Boolean(a.groupDetails) === Boolean(b.groupDetails)
    );
  }
  return true;
}

function getHistoryEntry(state: unknown): MobileMessagingHistoryEntry | null {
  if (!state || typeof state !== 'object') return null;
  const raw = (state as Record<string, unknown>)[MOBILE_MESSAGING_STATE_KEY];
  if (!raw || typeof raw !== 'object') return null;

  const entry = raw as Partial<MobileMessagingHistoryEntry>;
  if (typeof entry.depth !== 'number' || !Number.isFinite(entry.depth) || entry.depth < 1) {
    return null;
  }

  const view = entry.view;
  if (!view || typeof view !== 'object') return null;

  if (view.kind === 'list' || view.kind === 'new') {
    return { view: { kind: view.kind }, depth: entry.depth };
  }

  if (view.kind === 'chat' && typeof view.conversationId === 'string' && view.conversationId) {
    return {
      view: {
        kind: 'chat',
        conversationId: view.conversationId,
        title: typeof view.title === 'string' ? view.title : undefined,
        groupDetails: Boolean(view.groupDetails),
      },
      depth: entry.depth,
    };
  }

  return null;
}

function buildLocationState(
  existingState: unknown,
  entry: MobileMessagingHistoryEntry | null
): Record<string, unknown> | null {
  const base: Record<string, unknown> =
    existingState && typeof existingState === 'object' && !Array.isArray(existingState)
      ? { ...(existingState as Record<string, unknown>) }
      : {};

  if (entry) {
    base[MOBILE_MESSAGING_STATE_KEY] = entry;
    return base;
  }

  delete base[MOBILE_MESSAGING_STATE_KEY];
  return Object.keys(base).length > 0 ? base : null;
}

function getSafeBackSteps(desiredSteps: number): number {
  if (desiredSteps <= 0) return 0;
  if (typeof window !== 'undefined' && window.history.state && typeof window.history.state.idx === 'number') {
    return Math.min(desiredSteps, window.history.state.idx);
  }
  return desiredSteps;
}

function getViewSignature(view: MobileMessagingView): string {
  if (view.kind === 'chat') {
    return `chat:${view.conversationId}:${Boolean(view.groupDetails)}`;
  }
  return view.kind;
}

function normalizeActiveView(view: ActiveMobileMessagingView): ActiveMobileMessagingView {
  if (view.kind === 'chat') {
    return {
      kind: 'chat',
      conversationId: view.conversationId,
      title: view.title,
      groupDetails: Boolean(view.groupDetails),
    };
  }
  return { kind: view.kind };
}

/**
 * Synchronizes mobile messaging drawer views with React Router history state
 * so native mobile Back/Forward navigation steps cleanly through messaging layers.
 */
export function useMobileMessagingHistory({
  enabled,
  currentView,
  onApplyView,
}: UseMobileMessagingHistoryOptions): UseMobileMessagingHistoryResult {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  const onApplyViewRef = useRef(onApplyView);
  onApplyViewRef.current = onApplyView;

  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;

  const locationRef = useRef(location);
  locationRef.current = location;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const prevLocationKeyRef = useRef<string>(location.key);
  const prevPathnameRef = useRef<string>(location.pathname);
  const pendingPopTargetRef = useRef<{ key: string; view: MobileMessagingView } | null>(null);
  const lastDispatchedNavRef = useRef<{ fromKey: string; signature: string } | null>(null);

  const dispatchNavigate = useCallback((fromKey: string, signature: string, fn: () => void) => {
    if (
      lastDispatchedNavRef.current?.fromKey === fromKey &&
      lastDispatchedNavRef.current?.signature === signature
    ) {
      return;
    }
    lastDispatchedNavRef.current = { fromKey, signature };
    fn();
  }, []);

  useEffect(() => {
    const locationChanged = location.key !== prevLocationKeyRef.current;
    const pathnameChanged = location.pathname !== prevPathnameRef.current;
    prevLocationKeyRef.current = location.key;
    prevPathnameRef.current = location.pathname;

    if (locationChanged) {
      lastDispatchedNavRef.current = null;
      pendingPopTargetRef.current = null;
    }

    if (!enabled) {
      return;
    }

    const historyEntry = getHistoryEntry(location.state);
    const historyView: MobileMessagingView = historyEntry?.view ?? { kind: 'closed' };
    const currentUrl = `${location.pathname}${location.search}${location.hash}`;

    // 1. Native Back/Forward or completed navigate(-k)
    if (locationChanged && navigationType === 'POP') {
      if (!isSameMobileView(currentView, historyView)) {
        pendingPopTargetRef.current = { key: location.key, view: historyView };
        onApplyViewRef.current(historyView);
      }
      return;
    }

    // 2. Route pathname changed via PUSH/REPLACE (e.g. user navigated to another page)
    if (pathnameChanged && navigationType !== 'POP' && !historyEntry && currentView.kind !== 'closed') {
      pendingPopTargetRef.current = { key: location.key, view: { kind: 'closed' } };
      onApplyViewRef.current({ kind: 'closed' });
      return;
    }

    // 3. Wait for in-flight POP state application to flush
    if (pendingPopTargetRef.current && pendingPopTargetRef.current.key === location.key) {
      if (isSameMobileView(currentView, pendingPopTargetRef.current.view)) {
        pendingPopTargetRef.current = null;
      } else {
        return;
      }
    }

    // 4. Already synchronized
    if (isSameMobileView(currentView, historyView)) {
      return;
    }

    // 5. Sync UI change -> Router history
    // Case A: UI closed while history still holds messaging entries
    if (currentView.kind === 'closed') {
      if (historyEntry) {
        const steps = getSafeBackSteps(historyEntry.depth);
        if (steps > 0) {
          dispatchNavigate(location.key, `go:${-steps}`, () => navigate(-steps));
        } else {
          dispatchNavigate(location.key, 'replace:closed', () =>
            navigate(currentUrl, {
              replace: true,
              state: buildLocationState(location.state, null),
            })
          );
        }
      }
      return;
    }

    // Case B: Downward transition to list from chat or new
    if (
      currentView.kind === 'list' &&
      historyEntry &&
      (historyEntry.view.kind === 'chat' || historyEntry.view.kind === 'new')
    ) {
      if (historyEntry.depth > 1 && getSafeBackSteps(1) >= 1) {
        dispatchNavigate(location.key, 'go:-1', () => navigate(-1));
      } else {
        dispatchNavigate(location.key, 'replace:list:1', () =>
          navigate(currentUrl, {
            replace: true,
            state: buildLocationState(location.state, {
              view: { kind: 'list' },
              depth: 1,
            }),
          })
        );
      }
      return;
    }

    // Case C: Downward transition from chat(A, groupDetails: true) to chat(A, groupDetails: false)
    if (
      currentView.kind === 'chat' &&
      !currentView.groupDetails &&
      historyEntry?.view.kind === 'chat' &&
      historyEntry.view.conversationId === currentView.conversationId &&
      Boolean(historyEntry.view.groupDetails)
    ) {
      if (historyEntry.depth > 1 && getSafeBackSteps(1) >= 1) {
        dispatchNavigate(location.key, 'go:-1', () => navigate(-1));
      } else {
        const nextView = normalizeActiveView(currentView);
        const depth = historyEntry.depth;
        dispatchNavigate(location.key, `replace:${getViewSignature(nextView)}:${depth}`, () =>
          navigate(currentUrl, {
            replace: true,
            state: buildLocationState(location.state, {
              view: nextView,
              depth,
            }),
          })
        );
      }
      return;
    }

    // Case D: Composer completion transition new -> chat (replace so Back returns to list)
    if (historyEntry?.view.kind === 'new' && currentView.kind === 'chat') {
      const nextView = normalizeActiveView(currentView);
      const depth = historyEntry.depth;
      dispatchNavigate(location.key, `replace:${getViewSignature(nextView)}:${depth}`, () =>
        navigate(currentUrl, {
          replace: true,
          state: buildLocationState(location.state, {
            view: nextView,
            depth,
          }),
        })
      );
      return;
    }

    // Case E: Forward transition
    const nextDepth = (historyEntry?.depth ?? 0) + 1;
    const nextView = normalizeActiveView(currentView);
    dispatchNavigate(location.key, `push:${getViewSignature(nextView)}:${nextDepth}`, () =>
      navigate(currentUrl, {
        state: buildLocationState(location.state, {
          view: nextView,
          depth: nextDepth,
        }),
      })
    );
  }, [
    enabled,
    location.key,
    location.pathname,
    location.search,
    location.hash,
    location.state,
    navigationType,
    currentView,
    navigate,
    dispatchNavigate,
  ]);

  const goBack = useCallback(() => {
    if (!enabledRef.current) return;
    const loc = locationRef.current;
    const view = currentViewRef.current;
    const historyEntry = getHistoryEntry(loc.state);

    if (historyEntry && historyEntry.depth > 1 && getSafeBackSteps(1) >= 1) {
      dispatchNavigate(loc.key, 'go:-1', () => navigate(-1));
      return;
    }

    if (view.kind === 'chat' && view.groupDetails) {
      onApplyViewRef.current({ ...view, groupDetails: false });
    } else if (view.kind === 'chat' || view.kind === 'new') {
      onApplyViewRef.current({ kind: 'list' });
    } else {
      onApplyViewRef.current({ kind: 'closed' });
    }
  }, [navigate, dispatchNavigate]);

  const closeAll = useCallback(() => {
    if (!enabledRef.current) {
      onApplyViewRef.current({ kind: 'closed' });
      return;
    }

    const loc = locationRef.current;
    const historyEntry = getHistoryEntry(loc.state);
    if (historyEntry && historyEntry.depth > 0) {
      const steps = getSafeBackSteps(historyEntry.depth);
      if (steps > 0) {
        dispatchNavigate(loc.key, `go:${-steps}`, () => navigate(-steps));
        return;
      }
    }

    onApplyViewRef.current({ kind: 'closed' });
  }, [navigate, dispatchNavigate]);

  return { goBack, closeAll };
}
