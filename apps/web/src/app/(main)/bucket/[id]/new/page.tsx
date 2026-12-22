import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import type { BreadcrumbItem } from '@metaboost/ui';
import { Breadcrumbs, Container, Link, SectionWithHeading } from '@metaboost/ui';

import { canCreateChildBuckets } from '../../../../../lib/bucket-authz';
import { fetchBucket } from '../../../../../lib/buckets';
import {
  bucketDetailRoute,
  bucketDetailRssNetworkAfterAddCancelRoute,
  ROUTES,
} from '../../../../../lib/routes';
import { getServerUser } from '../../../../../lib/server-auth';
import { MbChildForm } from '../../../buckets/MbChildForm';
import { RssChannelForm } from '../../../buckets/RssChannelForm';

function BreadcrumbLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default async function NewChildBucketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getServerUser();
  if (user === null) {
    redirect(ROUTES.LOGIN);
  }

  const { id: bucketId } = await params;
  const { bucket } = await fetchBucket(bucketId);
  if (bucket === null) {
    notFound();
  }
  const canCreate =
    (bucket.type === 'rss-network' || bucket.type === 'mb-root' || bucket.type === 'mb-mid') &&
    (await canCreateChildBuckets(bucket.id, bucket.ownerId, user));
  if (!canCreate) {
    notFound();
  }

  const t = await getTranslations('buckets');
  const tCommon = await getTranslations('common');
  const bucketHref =
    bucket.type === 'rss-network'
      ? bucketDetailRssNetworkAfterAddCancelRoute(bucketId)
      : bucketDetailRoute(bucketId);
  const addTitle = bucket.type === 'rss-network' ? t('addRssChannel') : t('addNestedCustomBucket');
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: bucket.name, href: bucketHref },
    { label: addTitle, href: undefined },
  ];

  return (
    <Container>
      <Breadcrumbs
        items={breadcrumbItems}
        LinkComponent={BreadcrumbLink}
        ariaLabel={tCommon('buckets')}
      />
      <SectionWithHeading title={addTitle}>
        {bucket.type === 'rss-network' ? (
          <RssChannelForm parentBucketId={bucketId} cancelHref={bucketHref} />
        ) : (
          <MbChildForm
            parentBucketId={bucketId}
            parentType={bucket.type === 'mb-root' ? 'mb-root' : 'mb-mid'}
            cancelHref={bucketDetailRoute(bucketId)}
          />
        )}
      </SectionWithHeading>
    </Container>
  );
}
