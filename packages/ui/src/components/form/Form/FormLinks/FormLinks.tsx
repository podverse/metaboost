import { Link } from '../../../navigation/Link/index';
import type { FormLinkComponent } from '../types';

import styles from '../Form/Form.module.scss';

export type FormLinkItem = {
  href: string;
  children: React.ReactNode;
};

export type FormLinksProps = {
  LinkComponent?: FormLinkComponent;
  items: FormLinkItem[];
  separatorLabel: string;
  prefix?: React.ReactNode;
};

export function FormLinks({ LinkComponent = Link, items, separatorLabel, prefix }: FormLinksProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <p className={styles.links}>
      {prefix}
      {items.map((item, i) => (
        <span key={item.href}>
          {i > 0 ? separatorLabel : null}
          <LinkComponent href={item.href}>{item.children}</LinkComponent>
        </span>
      ))}
    </p>
  );
}
