import React from 'react';

import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react';
import * as motion from 'motion/react-client';

import Image from 'next/image';
import Link from 'next/link';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@components';
import { profileUrls } from '@data';

export const Home: React.FC = () => {
  const experiences = [
    {
      company: 'Société Générale (SocGen).',
      description:
        'Building the front end and the FastAPI services behind it for a platform where engineers provision, manage and retire server infrastructure. React and TypeScript, Kubernetes and GitHub Actions for deploys, with ownership through to production.',
      duration: 'Sept 2021 - Present',
      id: 1,
      impact:
        'Owns infrastructure tooling from React interface through FastAPI services and Kubernetes delivery.',
      location: 'Hong Kong',
      position: 'Senior Software Engineer',
      technologies: ['React', 'TypeScript', 'FastApi', 'Python', 'Kubernetes', 'Docker'],
      type: 'current',
    },
    {
      company: 'Luxoft Hong Kong Pte. Limited.',
      description:
        'Set the team coding standards and put the tooling behind them, built the shared component library, and restructured data flow and application state to cut wasted renders.',
      duration: '2020 - 2021',
      id: 2,
      impact:
        'Standardized team delivery through shared components, coding practices, and simpler application state.',
      location: 'Hong Kong',
      position: 'Senior Software Engineer',
      technologies: ['React', 'TypeScript', 'JavaScript'],
      type: 'previous',
    },
    {
      company: 'Capgemini Hong Kong Limited.',
      description:
        'Built responsive React applications and the component and test structure the team kept using, mentoring junior developers and settling requirements with adjacent teams.',
      duration: '2019 - 2020',
      id: 3,
      impact:
        'Improved long-term maintainability and supported consistent delivery across React application teams.',
      location: 'Hong Kong',
      position: 'Senior Software Engineer',
      technologies: ['React', 'TypeScript', 'JavaScript'],
      type: 'previous',
    },
  ];

  const certifications = [
    {
      badge: 'Professional',
      date: '2023',
      icon: Award,
      id: 1,
      issuer: 'The Linux Foundation',
      title: 'Certified Kubernetes Application Developer (CKAD)',
      url: 'https://www.cncf.io/training/certification/ckad/',
    },
    {
      badge: 'Beginner',
      date: '2024',
      icon: Award,
      id: 2,
      issuer: 'Microsoft',
      title: 'Microsoft Azure Fundamentals (AZ-900)',
      url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-12 px-4 sm:py-16 sm:px-6 lg:py-20 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Badge variant="secondary" className="mb-4">
                    Available for new opportunities
                  </Badge>
                </motion.div>

                <motion.h1
                  className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  Hello, I&apos;m <span className="text-primary">Vimal Menon</span>
                </motion.h1>

                <motion.p
                  className="text-xl text-muted-foreground max-w-2xl"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Senior Full-Stack Engineer in Hong Kong, building React and TypeScript platforms,
                  Python and FastAPI services, and Kubernetes infrastructure.
                </motion.p>
              </div>

              <motion.div
                className="flex flex-col sm:flex-row gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Button size="lg" className="group w-full sm:w-auto" asChild>
                  <Link href="/release">
                    View My Work
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
              </motion.div>

              <motion.div
                className="flex gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Button size="icon" variant="ghost" asChild>
                  <a href={profileUrls.github} target="_blank" rel="noopener noreferrer">
                    <Github className="h-5 w-5" />
                    <span className="sr-only">GitHub</span>
                  </a>
                </Button>
                <Button size="icon" variant="ghost" asChild>
                  <a href={profileUrls.linkedin} target="_blank" rel="noopener noreferrer">
                    <Linkedin className="h-5 w-5" />
                    <span className="sr-only">LinkedIn</span>
                  </a>
                </Button>
                <Button size="icon" variant="ghost" asChild>
                  <a href={profileUrls.email}>
                    <Mail className="h-5 w-5" />
                    <span className="sr-only">Email</span>
                  </a>
                </Button>
              </motion.div>
            </motion.div>

            {/* Profile Image */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="relative"
            >
              <div className="aspect-square max-w-64 sm:max-w-sm lg:max-w-md mx-auto relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-primary/5 rounded-2xl transform rotate-3"></div>
                <div className="relative bg-card border rounded-2xl overflow-hidden shadow-xl">
                  <Image
                    alt="Vimal Menon"
                    className="w-full h-full object-cover object-center"
                    height={500}
                    priority
                    sizes="(max-width: 768px) 90vw, 448px"
                    src="/profile.webp"
                    width={500}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Experience Timeline */}
      <section className="py-16 px-4 sm:py-20 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <Badge variant="outline" className="mb-4">
              <Briefcase className="h-3 w-3 mr-2" />
              Career Journey
            </Badge>
            <h2 className="text-3xl font-bold mb-4">Professional Experience</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A timeline of my career journey and the impact I&apos;ve made in various
              organizations.
            </p>
          </motion.div>

          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-4 md:left-6 top-0 bottom-0 w-px bg-border"></div>

            <div className="space-y-12">
              {experiences.map((exp, index) => (
                <motion.div
                  key={exp.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  viewport={{ once: true }}
                  className="relative flex gap-6 md:gap-8"
                >
                  {/* Timeline Dot */}
                  <div className="relative z-10 flex-shrink-0">
                    <div
                      className={`w-3 h-3 rounded-full border-2 border-background ${
                        exp.type === 'current' ? 'bg-primary' : 'bg-muted-foreground'
                      }`}
                    >
                      {exp.type === 'current' && (
                        <div className="absolute inset-0 bg-primary rounded-full animate-ping opacity-75"></div>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-8 sm:pb-12">
                    <div
                      className={`bg-card rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border ${
                        exp.type === 'current' ? 'border-primary/40 ring-1 ring-primary/20' : ''
                      }`}
                    >
                      {/* Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-lg mb-1">{exp.position}</h3>
                          <p className="text-primary font-medium">{exp.company}</p>
                        </div>
                        {exp.type === 'current' && (
                          <Badge className="mt-2 sm:mt-0 w-fit bg-primary text-primary-foreground">
                            Current
                          </Badge>
                        )}
                      </div>

                      {/* Meta Info */}
                      <div className="flex flex-col sm:flex-row gap-4 text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {exp.duration}
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {exp.location}
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-muted-foreground mb-4 leading-relaxed">
                        {exp.description}
                      </p>
                      <p className="text-sm font-medium mb-4 text-foreground/80">{exp.impact}</p>

                      {/* Technologies */}
                      <div className="flex flex-wrap gap-2">
                        {exp.technologies.map((tech) => (
                          <Badge key={tech} variant="secondary" className="text-xs">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Certifications */}
      <section className="py-16 px-4 sm:py-20 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <Badge variant="outline" className="mb-4">
              <Award className="h-3 w-3 mr-2" />
              Achievements
            </Badge>
            <h2 className="text-3xl font-bold mb-4">Certifications & Achievements</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Professional certifications that validate my expertise in various technologies and
              methodologies.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certifications.map((cert, index) => (
              <motion.div
                key={cert.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                viewport={{ once: true }}
              >
                <Card className="h-full hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <cert.icon className="h-5 w-5 text-primary" />
                      </div>
                      <Badge variant="outline">{cert.badge}</Badge>
                    </div>
                    <CardTitle className="text-lg">{cert.title}</CardTitle>
                    <CardDescription>{cert.issuer}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{cert.date}</span>
                      <Button size="sm" variant="ghost" asChild>
                        <a href={cert.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                          <span className="sr-only">View {cert.title} details</span>
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Education */}
      <section className="pb-16 px-4 sm:pb-20 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-10"
          >
            <h2 className="text-3xl font-bold mb-4">Education</h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Bachelor of Commerce</CardTitle>
                  <CardDescription>University of Mumbai</CardDescription>
                </div>
                <span className="text-sm text-muted-foreground">2004 &ndash; 2007</span>
              </CardHeader>
            </Card>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
