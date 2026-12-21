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
    <img className="repnami-startup-icon" src={`${import.meta.env.BASE_URL}startup-logo.svg`} width={64} height={64} alt="" />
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
