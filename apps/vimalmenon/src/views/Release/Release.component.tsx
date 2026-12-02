'use client';

import { type ElementType, JSX } from 'react';

import { motion, Variants } from 'framer-motion';
import { Calendar, Code, ExternalLink, Github, Globe, Package, Rocket, Star } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ImageWithFallback,
} from '@components';

// `toLocaleDateString()` formats in the *runtime's* locale: the build machine
// produced one string and the visitor's browser another, so React logged
// "hydration failed because the server rendered text didn't match" (error #418)
// on this page. A fixed locale and time zone make the output identical on both.
const formatDate = (value: string): string =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(new Date(value));

export function Release(): JSX.Element {
  const projects = [
    {
      date: '2026-11-29',
      demo: null,
      description:
        'GitOps repository for my k3s homelab cluster on Raspberry Pis: ArgoCD applications, manifests, and the Cloudflare tunnel reference config, all reconciled from git.',
      id: 1,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/homelab-army',
      language: 'Python',
      name: 'homelab-army',
      stars: '1',
      status: 'Active',
      tags: ['Kubernetes', 'k3s', 'ArgoCD', 'GitOps'],
      type: 'major',
      url: 'https://github.com/vimalmenon/homelab-army',
    },
    {
      date: '2026-11-28',
      demo: null,
      description:
        'Backend services running on the homelab cluster: FastAPI applications deployed through the same GitOps pipeline, with secrets pulled from Infisical.',
      id: 2,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/micro-army',
      language: 'Python',
      name: 'micro-army',
      stars: '1',
      status: 'Active',
      tags: ['FastAPI', 'Python', 'Kubernetes'],
      type: 'major',
      url: 'https://github.com/vimalmenon/micro-army',
    },
    {
      date: '2026-11-29',
      demo: 'https://vimalmenon.com',
      description:
        'This site. Next.js and TypeScript, statically exported and deployed to GitHub Pages on every push that passes lint, type-check and build.',
      id: 3,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/vimalmenon.github.io',
      language: 'TypeScript',
      name: 'vimalmenon.github.io',
      stars: '0',
      status: 'Active',
      tags: ['Next.js', 'TypeScript', 'Tailwind'],
      type: 'minor',
      url: 'https://github.com/vimalmenon/vimalmenon.github.io',
    },
    {
      date: '2024-05-19',
      demo: 'https://krishivmenon.com',
      description:
        'Static site built with Next.js and React, deployed to S3 through GitHub Actions, with CloudFront in front of it.',
      id: 4,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/krishivmenon.com',
      language: 'TypeScript',
      name: 'krishivmenon.com',
      stars: '1',
      status: 'Stable',
      tags: ['Next.js', 'React', 'AWS S3'],
      type: 'minor',
      url: 'https://github.com/vimalmenon/krishivmenon.com',
    },
    {
      date: '2023-07-08',
      demo: null,
      description:
        'The API layer behind krishivmenon.com: TypeScript handlers backing the site content.',
      id: 5,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/api.krishivmenon.com',
      language: 'TypeScript',
      name: 'api.krishivmenon.com',
      stars: '1',
      status: 'Stable',
      tags: ['TypeScript', 'API'],
      type: 'patch',
      url: 'https://github.com/vimalmenon/api.krishivmenon.com',
    },
    {
      date: '2026-09-07',
      demo: null,
      description:
        'Working through Rust the slow way: exercises, notes and small programs, kept public so the progress is visible.',
      id: 6,
      image: 'https://opengraph.githubassets.com/1/vimalmenon/learn-rust',
      language: 'Rust',
      name: 'learn-rust',
      stars: '0',
      status: 'Active',
      tags: ['Rust', 'Learning'],
      type: 'patch',
      url: 'https://github.com/vimalmenon/learn-rust',
    },
  ];

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case 'latest':
        return 'bg-gradient-to-r from-green-500 to-emerald-500 text-white';
      case 'new':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      case 'beta':
        return 'bg-gradient-to-r from-orange-500 to-yellow-500 text-white';
      case 'active':
        return 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white';
      case 'stable':
        return 'bg-gradient-to-r from-gray-500 to-gray-600 text-white';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getTypeIcon = (type: string): ElementType => {
    switch (type) {
      case 'major':
        return Rocket;
      case 'minor':
        return Package;
      case 'patch':
        return Code;
      default:
        return Package;
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.2,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      transition: { duration: 0.6, ease: 'easeOut' },
      y: 0,
    },
  };

  return (
    <motion.div
      className="container mx-auto px-6 py-12 max-w-6xl"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Hero Section */}
      <motion.div variants={itemVariants} className="text-center mb-16">
        <motion.div
          className="inline-flex items-center space-x-2 bg-gradient-to-r from-primary/10 to-purple-500/10 px-6 py-3 rounded-full border border-primary/20 mb-6"
          whileHover={{ scale: 1.05 }}
        >
          <Package className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Open Source Projects</span>
        </motion.div>

        <h1 className="mb-6 bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent text-4xl md:text-6xl font-bold">
          Projects & Releases
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
          Explore my open source projects, tools, and libraries. Each project is built with care and
          designed to solve real-world problems for developers.
        </p>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12 max-w-2xl mx-auto">
          {[
            { icon: Code, label: 'Public Repositories', value: '38' },
            { icon: Star, label: 'GitHub Stars', value: '4' },
            { icon: Globe, label: 'Languages', value: '9' },
            { icon: Rocket, label: 'Years in Software', value: '16' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              className="text-center p-4 rounded-2xl bg-gradient-to-br from-card/50 to-accent/20 backdrop-blur-sm border border-white/10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
              whileHover={{ scale: 1.05, y: -2 }}
            >
              <stat.icon className="h-6 w-6 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Projects Grid */}
      <motion.div variants={containerVariants} className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {projects.map((project) => {
          const TypeIcon = getTypeIcon(project.type);

          return (
            <motion.div
              key={project.id}
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="h-full overflow-hidden border-0 shadow-xl bg-gradient-to-br from-card/80 via-card to-accent/5 backdrop-blur-sm group cursor-pointer">
                {/* Project Image */}
                <div className="relative">
                  <motion.div
                    className="aspect-[16/10] overflow-hidden"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.4 }}
                  >
                    <ImageWithFallback
                      src={project.image}
                      alt={project.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  </motion.div>

                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    <Badge className={`${getStatusColor(project.status)} font-semibold`}>
                      {project.status}
                    </Badge>
                  </div>

                  {/* Version with Icon */}
                  <div className="absolute bottom-4 left-4 flex items-center space-x-2">
                    <div className="bg-black/20 backdrop-blur-sm rounded-full p-2">
                      <TypeIcon className="h-4 w-4 text-white" />
                    </div>
                    <Badge className="bg-black/20 backdrop-blur-sm text-white border-white/30 font-semibold">
                      {project.language}
                    </Badge>
                  </div>
                </div>

                <CardHeader className="space-y-4">
                  <div className="space-y-2">
                    <CardTitle as="h2" className="group-hover:text-primary transition-colors">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="text-base leading-relaxed">
                      {project.description}
                    </CardDescription>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs rounded-full">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Stats */}
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <Star className="h-3 w-3" />
                        <span>{project.stars} stars</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(project.date)}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center space-x-3 pt-2">
                    <a
                      className="flex-1"
                      href={project.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Button variant="outline" size="sm" className="w-full rounded-xl">
                        <Github className="h-4 w-4 mr-2" />
                        Code
                      </Button>
                    </a>
                    {project.demo ? (
                      <a
                        className="flex-1"
                        href={project.demo}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <Button
                          size="sm"
                          className="w-full rounded-xl bg-gradient-to-r from-primary to-purple-500"
                        >
                          <Globe className="h-4 w-4 mr-2" />
                          Live
                        </Button>
                      </a>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Call to Action */}
      <motion.div variants={itemVariants} className="mt-20">
        <Card className="border-0 shadow-2xl bg-gradient-to-br from-primary/5 via-card to-purple-500/5 backdrop-blur-sm text-center p-12">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-primary to-purple-500 rounded-3xl flex items-center justify-center">
              <Github className="h-10 w-10 text-white" />
            </div>

            <h2 className="text-3xl font-bold mb-4">Want to Collaborate?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              I&apos;m always excited to work on new projects and collaborate with fellow
              developers. Feel free to reach out if you have an idea or want to contribute to any of
              these projects.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 rounded-2xl"
              >
                <Github className="h-5 w-5 mr-2" />
                View All on GitHub
              </Button>
              <Button size="lg" variant="outline" className="rounded-2xl">
                <ExternalLink className="h-5 w-5 mr-2" />
                Get in Touch
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
