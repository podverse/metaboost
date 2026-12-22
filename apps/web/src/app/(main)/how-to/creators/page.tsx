import { getTranslations } from 'next-intl/server';

import { ContentPageLayout, Link, SectionWithHeading, Stack, Text } from '@metaboost/ui';

import { getMbrssV1OpenApiSpecUrl, getWebBrandName } from '../../../../config/env';
import { ROUTES } from '../../../../lib/routes';

export default async function HowToCreatorsPage() {
  const t = await getTranslations('howToCreators');
  const tCommon = await getTranslations('common');
  const tDevelopers = await getTranslations('howToDevelopers');
  const brandName = getWebBrandName() ?? 'metaboost-web';
  const mbrssV1OpenApiSpecUrl = getMbrssV1OpenApiSpecUrl();

  return (
    <ContentPageLayout title={t('title')} contentMaxWidth="readable">
      <Stack>
        <Text>{t('intro', { brand_name: brandName })}</Text>

        <SectionWithHeading title={t('step1Title')}>
          <Text>{t('step1Body')}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('step2Title')}>
          <Text>{t('step2Body', { brand_name: brandName })}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('step3Title')}>
          <Text>{t('step3Body')}</Text>
        </SectionWithHeading>

        <SectionWithHeading title={t('policyTitle')}>
          <Text>
            {t('policyPrefix')} <Link href={ROUTES.TERMS}>{tCommon('termsOfService')}</Link>{' '}
            {t('policyMiddle')} <Link href={ROUTES.HOW_TO_DEVELOPERS}>{tDevelopers('title')}</Link>
            {t('policyAnd')} <Link href={mbrssV1OpenApiSpecUrl}>{tCommon('mbrssV1OpenApi')}</Link>
            {t('policySuffix')}
          </Text>
        </SectionWithHeading>
      </Stack>
    </ContentPageLayout>
  );
}
