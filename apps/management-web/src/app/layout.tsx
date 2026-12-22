import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';

import {
  AppView,
  DOCUMENT_THEME,
  getThemeFromSettingsCookieValue,
  NavigationProvider,
  ThemeWrapper,
} from '@metaboost/ui';

import { AuthWrapper } from '../components/AuthWrapper';
import { RuntimeConfigScript } from '../components/Head/RuntimeConfigScript';
import { fetchManagementWebRuntimeConfigFromSidecar } from '../config/runtime-config.server';
import { getRuntimeConfig, setRuntimeConfig } from '../config/runtime-config-store';
import { getServerUser } from '../lib/server-auth';

import '@fortawesome/fontawesome-free/css/all.min.css';
import '../styles/globals.scss';

const SETTINGS_COOKIE_NAME = 'management-settings';

export const metadata: Metadata = {
  title: 'metaboost-management-web',
  description: 'metaboost-management-web app',
  icons: { icon: '/icon.svg' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  let runtimeConfig = getRuntimeConfig();
  if (process.env.RUNTIME_CONFIG_URL) {
    try {
      runtimeConfig = await fetchManagementWebRuntimeConfigFromSidecar();
      setRuntimeConfig(runtimeConfig);
    } catch {
      runtimeConfig = getRuntimeConfig();
    }
  }
  const cookieStore = await cookies();
  const initialTheme = getThemeFromSettingsCookieValue(
    cookieStore.get(SETTINGS_COOKIE_NAME)?.value
  );
  const initialUser = await getServerUser();
  const tSpinner = await getTranslations('ui.loadingSpinner');

  return (
    <html lang={locale} data-ui-theme={DOCUMENT_THEME}>
      <head>
        <RuntimeConfigScript runtimeConfig={runtimeConfig} />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeWrapper initialTheme={initialTheme} settingsCookieName={SETTINGS_COOKIE_NAME}>
            <AuthWrapper initialUser={initialUser}>
              <NavigationProvider loadingAriaLabel={tSpinner('ariaLabel')}>
                <AppView>{children}</AppView>
              </NavigationProvider>
            </AuthWrapper>
          </ThemeWrapper>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
