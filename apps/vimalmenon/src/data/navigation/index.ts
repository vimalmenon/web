import { INavigationItem } from '@types';

export const Home: INavigationItem = {
  breadcrumb: [],
  exact: true,
  icon: 'Home',
  name: 'Home',
  segments: ['/'],
  url: '/',
};

export const blogs: INavigationItem = {
  breadcrumb: [
    { icon: 'Home', name: 'Home', url: '/' },
    { icon: 'BookOpen', name: 'Blogs', url: '' },
  ],
  exact: false,
  icon: 'BookOpen',
  name: 'Blogs',
  segments: ['/blogs'],
  url: '/blogs',
};

export const Release: INavigationItem = {
  breadcrumb: [
    { icon: 'Home', name: 'Home', url: '/' },
    { icon: 'Package', name: 'Projects', url: '' },
  ],
  exact: true,
  icon: 'Package',
  name: 'Projects',
  segments: ['/release'],
  url: '/release',
};

export const Contact: INavigationItem = {
  breadcrumb: [
    { icon: 'Home', name: 'Home', url: '/' },
    { icon: 'Mail', name: 'Contact', url: '' },
  ],
  exact: true,
  icon: 'Mail',
  name: 'Contact',
  segments: ['/contact'],
  url: '/contact',
};

export const admin: INavigationItem = {
  breadcrumb: [
    {
      icon: 'Home',
      name: 'Home',
      url: '/',
    },
    {
      icon: 'Settings',
      name: 'Admin',
      url: '/admin',
    },
  ],
  exact: true,
  icon: 'Settings',
  name: 'Admin',
  segments: ['/admin'],
  url: '/admin',
};

export const workflows: INavigationItem = {
  breadcrumb: [
    { icon: 'Home', name: 'Home', url: '/' },
    {
      icon: 'Settings',
      // Icon: Icons.Settings,
      name: 'Admin',
      url: '/admin',
    },
    {
      icon: 'Settings',
      name: 'Workflows',
      url: '/admin/workflows',
    },
  ],
  exact: true,
  icon: 'Settings',
  name: 'Workflows',
  segments: ['/admin', '/workflows'],
  url: '/admin/workflows',
};
export const adminNavigation: INavigationItem[] = [admin, workflows];

export const mainNavigation: INavigationItem[] = [Home, blogs, Release, Contact];

export const footerNavigation: INavigationItem[] = [Home, blogs, Release, Contact];

export const navigationMap = {
  admin,
  blogs,
  Contact,
  Home,
  Release,
  workflows,
};
