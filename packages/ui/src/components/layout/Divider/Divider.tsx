import type { DividerProps as OrgDividerProps } from '@podverse/org-react-web';
import { Divider as OrgDivider } from '@podverse/org-react-web';

export type DividerProps = OrgDividerProps;

export function Divider({ className, ...props }: DividerProps) {
  return <OrgDivider className={className} {...props} />;
}
