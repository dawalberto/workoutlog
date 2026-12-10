/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { t } from '../utils/i18n';

interface AppLoadingScreenProps {
  message?: string;
  storageFailed?: boolean;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({
  message = 'Iniciando RepNami...',
  storageFailed = false,
}) => (
  <div className="repnami-startup" role={storageFailed ? 'alert' : 'status'}>
    <div className="repnami-startup-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 14.5A6 6 0 0 1 11 3a6 6 0 0 1 1 7c1.4 0 2.8-1 3.5-2.5a7 7 0 0 1 3.5 6c0 4-2.5 7.5-7 7.5s-7-3-7-6.5c0-1 .3-2 .8-3 .5 1.6 1.4 2.7 2.7 3Z" />
      </svg>
    </div>
    <div className="repnami-startup-status">
      {!storageFailed && <span className="repnami-startup-dot" aria-hidden="true" />}
      <span>{storageFailed ? t('No se pudieron cargar los datos locales.') : message}</span>
    </div>
    {storageFailed && (
      <button type="button" className="min-h-12 rounded-xl bg-[#00FF87] px-4 font-bold text-black" onClick={() => window.location.reload()}>
        {t('Recargar')}
      </button>
    )}
  </div>
);
