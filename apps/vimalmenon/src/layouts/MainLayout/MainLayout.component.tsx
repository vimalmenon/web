import { SiteShell } from '@repo/shell';
import * as motion from 'motion/react-client';

import { DynamicBreadcrumb, ThemeToggle } from '@components';

import { footerProps, headerProps } from '../../site.config';

import { IMainLayoutProps } from './MainLayout';

export const MainLayout: React.FC<IMainLayoutProps> = ({ children, navigation }) => (
  <SiteShell
    beforeMain={
      navigation.breadcrumb.length ? (
        <DynamicBreadcrumb breadcrumbs={navigation.breadcrumb} />
      ) : null
    }
    footer={footerProps}
    header={{ ...headerProps, themeSlot: <ThemeToggle /> }}
  >
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      {children}
    </motion.div>
  </SiteShell>
);
