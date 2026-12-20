export type ArchitectureLayer = 'microservices' | 'infrastructure' | 'external';

export type ServiceId =
  | 'clio'
  | 'atlas'
  | 'athena'
  | 'orpheus'
  | 'iris'
  | 'angelos'
  | 'helios'
  | 'hestia'
  | 'mnemosyne'
  | 'pythia'
  | 'sophia'
  | 'horae'
  | 'agora'
  | 'argus'
  | 'kokoro';
export type InfrastructureId = 'traefik' | 'argocd' | 'authelia' | 'cloudflare-tunnel';
export type ExternalId = 's3' | 'dynamodb' | 'smtp';
export type NodeId = ServiceId | InfrastructureId | ExternalId;

export interface ArchitectureNode {
  id: NodeId;
  label: string;
  layer: ArchitectureLayer;
  description: string;
  href: string;
}

export interface ArchitectureEdge {
  from: NodeId;
  to: NodeId;
  label: string;
}

export interface ArchitectureGraph {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
}

export const architectureGraph: ArchitectureGraph = {
  nodes: [
    {
      id: 'clio',
      label: 'Clio',
      layer: 'microservices',
      description:
        'DynamoDB persistence / key-value store — single source of truth for business records',
      href: '/wiki',
    },
    {
      id: 'atlas',
      label: 'Atlas',
      layer: 'microservices',
      description: 'S3 object storage for media, documents and uploads',
      href: '/wiki',
    },
    {
      id: 'athena',
      label: 'Athena',
      layer: 'microservices',
      description: 'Wiki and knowledge base (wiki.completeautomate.com)',
      href: '/wiki',
    },
    {
      id: 'orpheus',
      label: 'Orpheus',
      layer: 'microservices',
      description: 'YouTube content processing',
      href: '/wiki',
    },
    {
      id: 'iris',
      label: 'Iris',
      layer: 'microservices',
      description: 'Email delivery',
      href: '/wiki',
    },
    {
      id: 'angelos',
      label: 'Angelos',
      layer: 'microservices',
      description: 'Contact form API (messages.completeautomate.com)',
      href: '/wiki',
    },
    {
      id: 'helios',
      label: 'Helios',
      layer: 'microservices',
      description: 'Admin dashboard SPA (admin.completeautomate.com)',
      href: '/wiki',
    },
    {
      id: 'hestia',
      label: 'Hestia',
      layer: 'microservices',
      description: 'Backend API gateway and observability hub (hestia.completeautomate.com)',
      href: '/wiki',
    },
    {
      id: 'mnemosyne',
      label: 'Mnemosyne',
      layer: 'microservices',
      description:
        'Issue store (SQLite on NFS) — stories, QA verdicts and the backlog source of truth',
      href: '/wiki',
    },
    {
      id: 'pythia',
      label: 'Pythia',
      layer: 'microservices',
      description: 'Lead oracle and LLM text generation (pythia-api)',
      href: '/wiki',
    },
    {
      id: 'sophia',
      label: 'Sophia',
      layer: 'microservices',
      description: 'Knowledge assistant Q&A — legacy /ask API proxy forwarding to Hestia',
      href: '/wiki',
    },
    {
      id: 'horae',
      label: 'Horae',
      layer: 'microservices',
      description: 'Cron-job registry — scheduled job definitions and cron validation',
      href: '/wiki',
    },
    {
      id: 'agora',
      label: 'Agora',
      layer: 'microservices',
      description: 'Authenticated API gateway in front of every upstream (not deployed yet)',
      href: '/wiki',
    },
    {
      id: 'argus',
      label: 'Argus',
      layer: 'microservices',
      description: 'Screenshot library (UX Designer) — images in Atlas S3, metadata in Clio',
      href: '/wiki',
    },
    {
      id: 'kokoro',
      label: 'Kokoro',
      layer: 'microservices',
      description: 'Self-hosted text-to-speech service (not deployed yet)',
      href: '/wiki',
    },
    {
      id: 'traefik',
      label: 'Traefik',
      layer: 'infrastructure',
      description: 'Ingress controller',
      href: '/architecture',
    },
    {
      id: 'argocd',
      label: 'ArgoCD',
      layer: 'infrastructure',
      description: 'GitOps deployment controller',
      href: '/architecture',
    },
    {
      id: 'authelia',
      label: 'Authelia',
      layer: 'infrastructure',
      description: 'Single sign-on and 2FA',
      href: '/architecture',
    },
    {
      id: 'cloudflare-tunnel',
      label: 'Cloudflare Tunnel',
      layer: 'infrastructure',
      description: 'Public access without inbound firewall ports',
      href: '/architecture',
    },
    {
      id: 's3',
      label: 'S3',
      layer: 'external',
      description: 'Object storage backend for Atlas',
      href: '/architecture',
    },
    {
      id: 'dynamodb',
      label: 'DynamoDB',
      layer: 'external',
      description: 'NoSQL data store backend for Clio',
      href: '/architecture',
    },
    {
      id: 'smtp',
      label: 'SMTP',
      layer: 'external',
      description: 'Email relay backend for Iris',
      href: '/architecture',
    },
  ],
  edges: [
    { from: 'helios', to: 'hestia', label: 'calls API' },
    { from: 'hestia', to: 'clio', label: 'persists data' },
    { from: 'athena', to: 'clio', label: 'wiki articles' },
    { from: 'angelos', to: 'clio', label: 'messages & leads' },
    { from: 'orpheus', to: 'atlas', label: 'media artifacts' },
    { from: 'clio', to: 'dynamodb', label: 'stores in' },
    { from: 'atlas', to: 's3', label: 'stores in' },
    { from: 'iris', to: 'smtp', label: 'sends via' },
    { from: 'cloudflare-tunnel', to: 'traefik', label: 'forwards to' },
    { from: 'traefik', to: 'helios', label: 'routes to' },
    { from: 'traefik', to: 'hestia', label: 'routes to' },
    { from: 'traefik', to: 'athena', label: 'routes to' },
    { from: 'traefik', to: 'angelos', label: 'routes to' },
    { from: 'argocd', to: 'helios', label: 'deploys' },
    { from: 'argocd', to: 'hestia', label: 'deploys' },
    { from: 'traefik', to: 'mnemosyne', label: 'routes to' },
    { from: 'hestia', to: 'mnemosyne', label: 'reads & writes stories' },
    { from: 'hestia', to: 'pythia', label: 'generates text' },
    { from: 'mnemosyne', to: 'clio', label: 'backlog snapshot' },
    { from: 'pythia', to: 'clio', label: 'leads & scores' },
    { from: 'horae', to: 'clio', label: 'cron-job registry' },
    { from: 'argus', to: 'clio', label: 'screenshot metadata' },
    { from: 'argus', to: 'atlas', label: 'screenshot images' },
    { from: 'sophia', to: 'hestia', label: 'proxies to' },
    { from: 'agora', to: 'clio', label: 'proxies upstream' },
  ],
};

export function getNode(id: string): ArchitectureNode | undefined {
  return architectureGraph.nodes.find((node) => node.id === id);
}

export function getEdgesFor(id: NodeId): ArchitectureEdge[] {
  return architectureGraph.edges.filter((edge) => edge.from === id || edge.to === id);
}

export function getNodesByLayer(layer: ArchitectureLayer): ArchitectureNode[] {
  return architectureGraph.nodes.filter((node) => node.layer === layer);
}
