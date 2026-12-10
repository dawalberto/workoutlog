/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { t } from './utils/i18n';
import { AppLoadingScreen } from './components/AppLoadingScreen';
import { AppShell } from './components/AppShell';
import { GlobalOverlays } from './components/GlobalOverlays';
import { LocalCleanupPendingScreen } from './components/LocalCleanupPendingScreen';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { useAppStore } from './store/appStore';
import { selectHasStorageHydrationFailed, selectIsInitialSyncSettled, selectIsStorageReady } from './store/selectors';

export default function App() {
  useAppBootstrap();
  const language = useAppStore((state) => state.language);
  const weightUnit = useAppStore((state) => state.weightUnit);
  void language;
  void weightUnit;
  const cleanupPending = useAppStore((state) => state.cleanupPending);
  const isLoading = useAppStore((state) => state.isLoading);
  const isSignedIn = useAppStore((state) => Boolean(state.user?.id));
  const isStorageLoaded = useAppStore(selectIsStorageReady);
  const storageFailed = useAppStore(selectHasStorageHydrationFailed);
  const isSigningIn = useAppStore((state) => state.isSigningIn);
  const isSigningOut = useAppStore((state) => state.isSigningOut);
  const isSignOutConfirmOpen = useAppStore((state) => state.isSignOutConfirmOpen);
  const isOnline = useAppStore((state) => state.isOnline);
  const isSyncEnabled = useAppStore((state) => state.isSyncEnabled);
  const isSyncEligibilityLoading = useAppStore((state) => state.isSyncEligibilityLoading);
  const isOwnerHydrationComplete = useAppStore((state) => state.isGuestTransferComplete);
  const isInitialSyncSettled = useAppStore(selectIsInitialSyncSettled);
  const isAwaitingCloudData =
    isSignedIn &&
    isOnline &&
    (isSyncEligibilityLoading ||
      (isSyncEnabled && isOwnerHydrationComplete && !isInitialSyncSettled));

  if (cleanupPending) return <LocalCleanupPendingScreen />;
  if (!isLoading && !isSigningIn && !isSigningOut && storageFailed) {
    return <AppLoadingScreen storageFailed />;
  }
  if (isLoading || isSigningIn || !isStorageLoaded || isAwaitingCloudData || (isSigningOut && !isSignOutConfirmOpen)) {
    return (
      <AppLoadingScreen
        message={(isSignedIn && !isStorageLoaded) || isAwaitingCloudData || isSigningIn ? t('Cargando datos...') : undefined}
      />
    );
  }

  return (
    <AppShell>
      <GlobalOverlays />
    </AppShell>
  );
}
