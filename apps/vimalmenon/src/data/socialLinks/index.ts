import { Icons } from '@data';

export const profileUrls = {
  email: 'mailto:realvimalmenon@proton.me',
  emailAddress: 'realvimalmenon@proton.me',
  github: 'https://github.com/vimalmenon',
  instagram: 'https://www.instagram.com/i_am_vimalmenon/',
  linkedin: 'https://www.linkedin.com/in/real-vimal-menon/',
} as const;

export const socialLinks = [
  {
    color: 'hover:text-gray-600',
    href: profileUrls.github,
    icon: Icons.Github,
    name: 'GitHub',
    type: 'link',
  },
  {
    color: 'hover:text-blue-600',
    href: profileUrls.linkedin,
    icon: Icons.Linkedin,
    name: 'LinkedIn',
    type: 'link',
  },
  {
    color: 'hover:text-green-600',
    href: profileUrls.email,
    icon: Icons.Mail,
    name: 'Email',
    type: 'function',
  },
];
