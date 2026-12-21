import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { resetAppStore, seedAppStore, seedPersistedAppStore, useCurrentStateAsServerSnapshot } from './store-test-utils';

vi.mock('../src/hooks/useAppBootstrap', () => ({ useAppBootstrap: () => undefined }));
vi.mock('../src/components/AppShell', () => ({ AppShell: () => <main>Application shell</main> }));
vi.mock('../src/components/GlobalOverlays', () => ({ GlobalOverlays: () => null }));

afterEach(resetAppStore);

const renderApp = () => renderToStaticMarkup(<App />);

describe('startup screen', () => {
  it('keeps the boot view after auth until guest data is ready', () => {
    seedAppStore({ isLoading: false, user: null, activeScopeKey: 'guest' });
    useCurrentStateAsServerSnapshot();

    const preboot = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(preboot).toContain('class="repnami-startup-icon" src="startup-logo.svg"');
    expect(preboot).toMatch(/html, body.*background-color: #0d0d0d/);
    const loading = renderApp();
    expect(loading).toContain(`src="${import.meta.env.BASE_URL}startup-logo.svg"`);
    expect(loading.match(/class="repnami-startup-icon"/g)).toHaveLength(1);
    expect(loading).toContain('Iniciando RepNami...');
    expect(loading).not.toContain('animate-');
    expect(loading).not.toContain('Application shell');

    seedPersistedAppStore({});
    expect(renderApp()).toContain('Application shell');
  });

  it('never presents empty data as loaded when local storage fails', () => {
    seedAppStore({
      isLoading: false,
      user: null,
      activeScopeKey: 'guest',
      storageHydrationFailed: true,
    });
    useCurrentStateAsServerSnapshot();

    const failed = renderApp();
    expect(failed).toContain('role="alert"');
    expect(failed).toContain('No se pudieron cargar los datos locales.');
    expect(failed).toContain('Recargar');
    expect(failed).not.toContain('Application shell');
  });
});
