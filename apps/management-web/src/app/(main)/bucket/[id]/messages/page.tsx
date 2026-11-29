import { redirect } from 'next/navigation';

import { bucketViewRoute, ROUTES } from '../../../../../lib/routes';
import { getServerUser } from '../../../../../lib/server-auth';

/**
 * Standalone messages route redirects to bucket detail (Messages tab).
 */
export default async function BucketMessagesRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getServerUser();
  if (user === null) redirect(ROUTES.LOGIN);

  const { id } = await params;
  redirect(bucketViewRoute(id));
}
