'use client';

import { Dropdown } from '../Dropdown/index';
import { Link } from '../Link/index';

import styles from './NavBar.module.scss';

export type NavBarLabels = {
  logout: string;
  logIn: string;
  userMenuAria: string;
  emptyUserLabel: string;
};

export type NavBarUser = {
  displayName: string | null;
  /** Optional; main app may use email, management app uses username only. */
  email?: string | null;
  /** Optional; management app uses username; display fallback is displayName ?? username ?? email. */
  username?: string | null;
};

export type NavBarLinkComponentProps = {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  role?: string;
};

export type NavBarProps = {
  title: React.ReactNode;
  homeHref: string;
  user: NavBarUser | null;
  onLogout: () => void;
  navItems: { href: string; label: string }[];
  labels: NavBarLabels;
  loginHref?: string;
  LinkComponent?: React.ComponentType<NavBarLinkComponentProps>;
};

export function NavBar({
  title,
  homeHref,
  user,
  onLogout,
  navItems,
  labels,
  loginHref,
  LinkComponent = Link,
}: NavBarProps) {
  const items = [
    ...navItems.map((item) => ({ type: 'link' as const, href: item.href, label: item.label })),
    { type: 'button' as const, label: labels.logout, onClick: onLogout },
  ];

  return (
    <header className={styles.navBar}>
      <LinkComponent href={homeHref} className={styles.brandWrapper}>
        <span className={styles.brand}>{title}</span>
      </LinkComponent>
      <div className={styles.actions}>
        {user !== null ? (
          <Dropdown
            aria-label={labels.userMenuAria}
            LinkComponent={LinkComponent}
            items={items}
            trigger={
              <>
                <i className="fa-solid fa-user" aria-hidden />
                <span className={styles.userLabel}>
                  {user.displayName ?? user.username ?? user.email ?? labels.emptyUserLabel}
                </span>
                <i className={`${styles.chevron} fa-solid fa-chevron-down`} aria-hidden />
              </>
            }
          />
        ) : loginHref !== undefined ? (
          <LinkComponent href={loginHref}>
            <span className={styles.loginLink}>{labels.logIn}</span>
          </LinkComponent>
        ) : null}
      </div>
    </header>
  );
}
