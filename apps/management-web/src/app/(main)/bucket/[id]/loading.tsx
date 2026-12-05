import { getTranslations } from 'next-intl/server';

import { LoadingSpinner } from '@metaboost/ui';

import styles from './loading.module.scss';

export default async function BucketDetailLoading() {
  const t = await getTranslations('ui.loadingSpinner');
  return (
    <div className={styles.wrapper}>
      <LoadingSpinner size="lg" ariaLabel={t('ariaLabel')} />
    </div>
  );
}
