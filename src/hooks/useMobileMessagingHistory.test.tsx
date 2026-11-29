import React, { useCallback, useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import {
  useMobileMessagingHistory,
  type MobileMessagingView,
} from './useMobileMessagingHistory';

interface HarnessApi {
  setView: React.Dispatch<React.SetStateAction<MobileMessagingView>>;
  goBack: () => void;
  closeAll: () => void;
  nativeNavigate: (deltaOrPath: number | string) => void;
  getLocation: () => { pathname: string; state: unknown };
  getView: () => MobileMessagingView;
}

function viewLabel(view: MobileMessagingView): string {
  if (view.kind === 'chat') {
    return `chat:${view.conversationId}:${Boolean(view.groupDetails)}`;
  }
  return view.kind;
}

const TestHarness: React.FC<{
  enabled: boolean;
  onReady: (api: HarnessApi) => void;
}> = ({ enabled, onReady }) => {
  const [view, setView] = useState<MobileMessagingView>({ kind: 'closed' });
  const location = useLocation();
  const navigate = useNavigate();

  const handleApplyView = useCallback((next: MobileMessagingView) => {
    setView(next);
  }, []);

  const { goBack, closeAll } = useMobileMessagingHistory({
    enabled,
    currentView: view,
    onApplyView: handleApplyView,
  });

  onReady({
    setView,
    goBack,
    closeAll,
    nativeNavigate: (deltaOrPath) => {
      if (typeof deltaOrPath === 'number') {
        navigate(deltaOrPath);
      } else {
        navigate(deltaOrPath);
      }
    },
    getLocation: () => ({ pathname: location.pathname, state: location.state }),
    getView: () => view,
  });

  return (
    <div>
      <div data-testid="path">{location.pathname}</div>
      <div data-testid="view">{viewLabel(view)}</div>
    </div>
  );
};

function setup(enabled = true) {
  let api!: HarnessApi;
  render(
    <MemoryRouter initialEntries={['/projects', '/project-tracker']} initialIndex={1}>
      <TestHarness
        enabled={enabled}
        onReady={(nextApi) => {
          api = nextApi;
        }}
      />
    </MemoryRouter>
  );
  return {
    getApi: () => api,
  };
}

describe('useMobileMessagingHistory', () => {
  it('navigates closed -> list -> chat -> Back -> list -> Back -> closed -> Back -> previous route', () => {
    const { getApi } = setup(true);

    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');
    expect(screen.getByTestId('view')).toHaveTextContent('closed');

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1', title: 'Alice' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c1:false');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');

    // Native Back from chat -> list
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');

    // Native Back from list -> closed
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');

    // Native Back from closed -> previous route (/projects)
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('path')).toHaveTextContent('/projects');
  });

  it('supports native Forward after native Back', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');

    act(() => {
      getApi().nativeNavigate(1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().nativeNavigate(1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c1:false');
  });

  it('synchronizes in-app goBack() so a single subsequent native Back closes the drawer', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });

    act(() => {
      getApi().goBack();
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    // Single native Back should close drawer without needing a second back press
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');
  });

  it('synchronizes closeAll() to pop all messaging entries at once', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });

    act(() => {
      getApi().closeAll();
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');

    // Next native Back leaves /project-tracker for /projects
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('path')).toHaveTextContent('/projects');
  });

  it('steps back through group details -> chat -> list -> closed', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'g1', groupDetails: false });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'g1', groupDetails: true });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:g1:true');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:g1:false');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
  });

  it('returns to group details when pressing Back after jumping from group details to a DM', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'g1', groupDetails: false });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'g1', groupDetails: true });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'dm1', groupDetails: false });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:dm1:false');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:g1:true');
  });

  it('replaces new-message entry when a conversation starts so Back returns to list', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'new' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('new');

    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c2', groupDetails: false });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c2:false');

    // Back should return directly to list, skipping the composer
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');
  });

  it('handles direct chat open (depth 1): native Back closes, while in-app goBack goes to list', () => {
    const { getApi } = setup(true);

    // Direct open -> native Back closes directly
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c1:false');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');

    // Direct open -> in-app goBack goes to list, then native Back closes
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });
    act(() => {
      getApi().goBack();
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
  });

  it('pops history automatically on downward UI drop without goBack (e.g. markAsUnread)', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });

    // Simulate markAsUnread dropping view from chat -> list directly
    act(() => {
      getApi().setView({ kind: 'list' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    // First native Back should close the drawer
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
    expect(screen.getByTestId('path')).toHaveTextContent('/project-tracker');
  });

  it('closes the drawer when navigating to a different route pathname', () => {
    const { getApi } = setup(true);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('list');

    act(() => {
      getApi().nativeNavigate('/other');
    });
    expect(screen.getByTestId('path')).toHaveTextContent('/other');
    expect(screen.getByTestId('view')).toHaveTextContent('closed');
  });

  it('does not push history entries when disabled (desktop mode)', () => {
    const { getApi } = setup(false);

    act(() => {
      getApi().setView({ kind: 'list' });
    });
    act(() => {
      getApi().setView({ kind: 'chat', conversationId: 'c1' });
    });
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c1:false');

    // Native Back should immediately navigate to /projects without popping messaging layers
    act(() => {
      getApi().nativeNavigate(-1);
    });
    expect(screen.getByTestId('path')).toHaveTextContent('/projects');
    expect(screen.getByTestId('view')).toHaveTextContent('chat:c1:false');
  });
});
