import { getTranslations } from 'next-intl/server';

import { ContentPageLayout, Link, SectionWithHeading, Stack, Text } from '@metaboost/ui';

import { getMbrssV1OpenApiSpecUrl, getMbV1OpenApiSpecUrl } from '../../../../config/env';
import { ROUTES } from '../../../../lib/routes';

export default async function HowToDevelopersPage() {
  const t = await getTranslations('howToDevelopers');
  const tCommon = await getTranslations('common');
  const tCreators = await getTranslations('howToCreators');
  const mbrssV1OpenApiSpecUrl = getMbrssV1OpenApiSpecUrl();
  const mbV1OpenApiSpecUrl = getMbV1OpenApiSpecUrl();

  return (
    <ContentPageLayout title={t('title')} contentMaxWidth="readable">
      <Stack>
        <Text>{t('intro')}</Text>

        <SectionWithHeading title={t('step1Title')}>
          <Text>{t('step1Body')}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('step2Title')}>
          <Text>{t('step2Body')}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('step3Title')}>
          <Text>{t('step3Body')}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('policyTitle')}>
          <Text>
            {t('policyPrefix')} <Link href={ROUTES.TERMS}>{tCommon('termsOfService')}</Link>{' '}
            {t('policyMiddle')} <Link href={ROUTES.HOW_TO_CREATORS}>{tCreators('title')}</Link>
            {t('policyAnd')} <Link href={mbrssV1OpenApiSpecUrl}>{tCommon('mbrssV1OpenApi')}</Link>{' '}
            {t('policyBetweenSpecs')}{' '}
            <Link href={mbV1OpenApiSpecUrl}>{tCommon('mbV1OpenApi')}</Link>
            {t('policySuffix')}
          </Text>
        </SectionWithHeading>
      </Stack>
    </ContentPageLayout>
  );
}
