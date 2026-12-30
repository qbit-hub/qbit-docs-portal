import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useThemeConfig} from '@docusaurus/theme-common';
import {usePortal} from '../../../products';

export default function NavbarLogo() {
  const {navbar} = useThemeConfig();
  const {label} = usePortal();
  const mark = useBaseUrl(navbar.logo?.src ?? '');
  return (
    <Link className="navbar__brand portal-brand" to="/" aria-label={label(['Qbit Developer Docs', 'مستندات توسعه‌دهندگان Qbit'])}>
      <span className="navbar__logo portal-brand-mark">
        <img src={mark} width="38" height="38" alt="" />
      </span>
      <span className="portal-brand-wordmark">
        <bdi dir="ltr">Qbit</bdi>
        <span>{label(['Developer Docs', 'مستندات توسعه‌دهندگان'])}</span>
      </span>
    </Link>
  );
}
