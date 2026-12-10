import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { useAppHeader } from '../src/hooks/shell/useAppHeader';
import { useGlobalOverlays } from '../src/hooks/shell/useGlobalOverlays';
import { useLocalCleanupPending } from '../src/hooks/shell/useLocalCleanupPending';
import { useRestTimerBar } from '../src/hooks/shell/useRestTimerBar';
import { useSidebarMenu } from '../src/hooks/shell/useSidebarMenu';
import { appStore } from '../src/store/appStore';
import {
  resetAppStore,
  seedAppStore,
  useCurrentStateAsServerSnapshot,
} from './store-test-utils';
import { AppTab } from '../src/types';
import type { AccountControls } from '../src/store/slices/accountSlice';

vi.mock('../src/hooks/useAppBootstrap', () => ({
  useAppBootstrap: vi.fn(),
}));

describe('App shell composition', () => {
  beforeEach(() => {
    resetAppStore();
    seedAppStore({
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'guest',
      hydratedScopeKey: 'guest',
    });
    useCurrentStateAsServerSnapshot();
  });

  afterEach(() => {
    appStore.getState().registerAccountControls(null);
    resetAppStore();
  });

  const renderApp = () => renderToStaticMarkup(<App />);

  const guestRoutine = {
    id: 'guest-routine',
    name: 'Guest-only routine',
    exercises: [],
    createdAt: '2026-10-15T00:00:00.000Z',
    updatedAt: '2026-10-15T00:00:00.000Z',
  };

  it('renders the tab view selected by the header action', () => {
    let headerActions: ReturnType<typeof useAppHeader>;
    const CaptureHeaderActions: React.FC = () => {
      headerActions = useAppHeader();
      return null;
    };

    renderToStaticMarkup(<CaptureHeaderActions />);
    headerActions!.onSelectTab(AppTab.EXERCISES);

    expect(renderApp()).toContain('id="exercise-catalog-page"');
  });

  it('opens backup from settings and closes the sidebar and modal', () => {
    let headerActions: ReturnType<typeof useAppHeader>;
    const CaptureHeaderActions: React.FC = () => {
      headerActions = useAppHeader();
      return null;
    };
    let sidebarActions: ReturnType<typeof useSidebarMenu>;
    const CaptureSidebarActions: React.FC = () => {
      sidebarActions = useSidebarMenu();
      return null;
    };
    let overlayActions: ReturnType<typeof useGlobalOverlays>;
    const CaptureOverlayActions: React.FC = () => {
      overlayActions = useGlobalOverlays();
      return null;
    };

    renderToStaticMarkup(<CaptureHeaderActions />);
    headerActions!.onOpenMenu();
    renderToStaticMarkup(<CaptureSidebarActions />);
    sidebarActions!.onClose();
    expect(appStore.getState().isMenuOpen).toBe(false);

    headerActions!.onOpenMenu();
    renderToStaticMarkup(<CaptureSidebarActions />);
    expect(renderApp()).not.toContain('id="sidebar-link-backup"');
    sidebarActions!.handleNav(AppTab.SETTINGS);

    expect(appStore.getState().isMenuOpen).toBe(false);
    expect(renderApp()).toContain('id="settings-link-backup"');
    appStore.getState().openBackupModal();
    expect(appStore.getState().isBackupModalOpen).toBe(true);
    expect(renderApp()).toContain('Exportar');

    renderToStaticMarkup(<CaptureOverlayActions />);
    overlayActions!.closeBackupModal();
    expect(appStore.getState().isBackupModalOpen).toBe(false);

    headerActions!.onOpenMenu();
    renderToStaticMarkup(<CaptureSidebarActions />);
    sidebarActions!.handleNav(AppTab.DIARY);
    expect(appStore.getState().activeTab).toBe(AppTab.DIARY);
    expect(appStore.getState().isMenuOpen).toBe(false);
  });

  it('renders the active rest timer and clears it through its shell action', () => {
    appStore.getState().startRestTimer({
      exerciseName: 'Sentadilla',
      initialSeconds: 60,
      key: 21,
      routineId: 'routine-1',
      setNumber: 2,
      targetEndTime: Date.now() + 60_000,
    });
    expect(renderApp()).toContain('id="floating-mini-rest-timer"');

    let timerActions: ReturnType<typeof useRestTimerBar>;
    const CaptureRestTimerActions: React.FC = () => {
      timerActions = useRestTimerBar();
      return null;
    };
    renderToStaticMarkup(<CaptureRestTimerActions />);
    timerActions!.onClose();

    expect(renderApp()).not.toContain('id="floating-mini-rest-timer"');
  });

  it('uses the compact rest timer outside a routine and while editing it', () => {
    seedAppStore({ routines: [guestRoutine] });
    appStore.getState().startRestTimer({
      exerciseName: 'Sentadilla',
      initialSeconds: 60,
      key: 22,
      routineId: guestRoutine.id,
      setNumber: 1,
      targetEndTime: Date.now() + 60_000,
    });

    expect(renderApp()).toContain('id="floating-mini-rest-timer"');
    appStore.getState().selectRoutine(guestRoutine.id, 'execute');
    expect(renderApp()).toContain('id="floating-rest-timer"');
    appStore.getState().selectRoutine(guestRoutine.id, 'edit');
    expect(renderApp()).toContain('id="floating-mini-rest-timer"');
  });

  it('renders cleanup pending and invokes the registered cleanup control on retry', () => {
    const retryLocalCleanup = vi.fn(async () => false);
    const controls: AccountControls = {
      signInWithGoogle: vi.fn(async () => {}),
      signOut: vi.fn(async () => true),
      retryLocalCleanup,
      refreshSyncEligibility: vi.fn(async () => true),
    };
    appStore.getState().registerAccountControls(controls);
    seedAppStore({ cleanupPending: true, error: 'Cleanup failed' });

    const markup = renderApp();
    expect(markup).toContain('Limpieza local incompleta');
    expect(markup).toContain('Cleanup failed');

    let cleanupActions: ReturnType<typeof useLocalCleanupPending>;
    const CaptureCleanupActions: React.FC = () => {
      cleanupActions = useLocalCleanupPending();
      return null;
    };
    renderToStaticMarkup(<CaptureCleanupActions />);
    cleanupActions!.onRetry();
    expect(retryLocalCleanup).toHaveBeenCalledOnce();
  });

  it('shows the loading screen only while signing out without an open confirmation', () => {
    seedAppStore({ isSigningOut: true, isSignOutConfirmOpen: false });
    expect(renderApp()).toContain('Iniciando RepNami...');

    seedAppStore({ isSignOutConfirmOpen: true });
    expect(renderApp()).not.toContain('Iniciando RepNami...');
    expect(renderApp()).toContain('¿Cerrar sesión?');
  });

  it.each([
    ['fresh sign-in', { isStorageLoaded: true, activeScopeKey: 'guest', hydratedScopeKey: 'guest' }],
    ['signed-in reload', { isStorageLoaded: false, activeScopeKey: 'owner:owner-1', hydratedScopeKey: null }],
  ])('hides guest records while an account hydrates after %s', (_scenario, storageState) => {
    seedAppStore({
      routines: [{
        id: 'guest-routine',
        name: 'Guest-only routine',
        exercises: [],
        createdAt: '2026-10-15T00:00:00.000Z',
        updatedAt: '2026-10-15T00:00:00.000Z',
      }],
      user: { id: 'owner-1', email: 'owner@example.test' },
      ...storageState,
    });

    const markup = renderApp();
    expect(markup).toContain('Cargando datos...');
    expect(markup).not.toContain('Guest-only routine');
  });

  it('keeps the loading gate until the first cloud sync for the owner settles', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: { id: 'owner-1', email: 'owner@example.test' },
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'owner:owner-1',
      hydratedScopeKey: 'owner:owner-1',
      isSyncEnabled: true,
      isSyncEligibilityLoading: false,
      isOnline: true,
      initialSyncSettledOwnerId: null,
    });

    const pendingMarkup = renderApp();
    expect(pendingMarkup).toContain('Cargando datos...');
    expect(pendingMarkup).not.toContain('Guest-only routine');

    seedAppStore({ initialSyncSettledOwnerId: 'owner-1' });
    const settledMarkup = renderApp();
    expect(settledMarkup).not.toContain('Cargando datos...');
    expect(settledMarkup).toContain('Guest-only routine');
  });

  it('keeps the loading gate while sync eligibility is still resolving', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: { id: 'owner-1', email: 'owner@example.test' },
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'owner:owner-1',
      hydratedScopeKey: 'owner:owner-1',
      isSyncEnabled: false,
      isSyncEligibilityLoading: true,
      isOnline: true,
      initialSyncSettledOwnerId: null,
    });

    const markup = renderApp();
    expect(markup).toContain('Cargando datos...');
    expect(markup).not.toContain('Guest-only routine');
  });

  it.each([
    ['offline', { isOnline: false, isSyncEnabled: true, isSyncEligibilityLoading: false }],
    ['sync disabled', { isOnline: true, isSyncEnabled: false, isSyncEligibilityLoading: false }],
    ['owner hydration incomplete', {
      isOnline: true,
      isSyncEnabled: true,
      isSyncEligibilityLoading: false,
      isGuestTransferComplete: false,
    }],
  ])('releases the signed-in gate when %s so local data stays usable', (_scenario, syncState) => {
    seedAppStore({
      routines: [guestRoutine],
      user: { id: 'owner-1', email: 'owner@example.test' },
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'owner:owner-1',
      hydratedScopeKey: 'owner:owner-1',
      initialSyncSettledOwnerId: null,
      ...syncState,
    });

    const markup = renderApp();
    expect(markup).not.toContain('Cargando datos...');
    expect(markup).toContain('Guest-only routine');
  });

  it('gates a signed-in account when the initial sync marker was reset', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: null,
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'guest',
      hydratedScopeKey: 'guest',
      isSyncEnabled: true,
      isSyncEligibilityLoading: false,
      isOnline: true,
      initialSyncSettledOwnerId: 'owner-1',
    });
    expect(renderApp()).not.toContain('Cargando datos...');

    seedAppStore({
      user: { id: 'owner-1', email: 'owner@example.test' },
      activeScopeKey: 'owner:owner-1',
      hydratedScopeKey: 'owner:owner-1',
      initialSyncSettledOwnerId: null,
    });
    const markup = renderApp();
    expect(markup).toContain('Cargando datos...');
    expect(markup).not.toContain('Guest-only routine');
  });

  it('waits for guest storage without showing the signed-in loading message', () => {
    seedAppStore({
      isStorageLoaded: false,
      activeScopeKey: 'guest',
      hydratedScopeKey: null,
      user: null,
    });

    const markup = renderApp();
    expect(markup).not.toContain('Cargando datos...');
    expect(markup).toContain('Iniciando RepNami...');
    expect(markup).not.toContain('id="routine-list-page"');
  });

  it('keeps resolved guest routines visible without the account loading message', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: null,
      isLoading: false,
      isStorageLoaded: true,
      activeScopeKey: 'guest',
      hydratedScopeKey: 'guest',
    });

    const markup = renderApp();
    expect(markup).toContain('Guest-only routine');
    expect(markup).not.toContain('Cargando datos...');
  });

  it('hides guest routines while an OAuth redirect is starting', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: null,
      isLoading: false,
      isSigningIn: true,
      isStorageLoaded: true,
      activeScopeKey: 'guest',
      hydratedScopeKey: 'guest',
    });

    const markup = renderApp();
    expect(markup).toContain('Cargando datos...');
    expect(markup).not.toContain('Guest-only routine');
  });

  it('hides guest routines while initial authentication is unresolved', () => {
    seedAppStore({
      routines: [guestRoutine],
      user: null,
      isLoading: true,
      isStorageLoaded: true,
      activeScopeKey: 'guest',
      hydratedScopeKey: 'guest',
    });

    const markup = renderApp();
    expect(markup).not.toContain('Guest-only routine');
  });
});
