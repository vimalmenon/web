import { useEffect, useState } from 'react';
import { Server, Activity, AlertCircle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Card, Badge, AdminPageShell } from '../components/ui';
import { API_BASE, apiHeaders } from '../lib/helios';

interface K8sService {
  name: string;
  namespace: string;
  type: string;
  clusterIP: string;
  externalIP: string;
  ports: string[];
  age: string;
}

interface K8sPod {
  name: string;
  namespace: string;
  status: string;
  ready: string;
  restarts: number;
  age: string;
  nodeName: string;
}

interface ServiceWithPods {
  service: K8sService;
  pods: K8sPod[];
  health: 'healthy' | 'degraded' | 'down';
}

export default function InfrastructureServicesPage() {
  const [services, setServices] = useState<ServiceWithPods[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchServices() {
      try {
        const headers = await apiHeaders();
        const response = await fetch(`${API_BASE}/api/v1/infrastructure/services`, {
          headers,
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch services: ${response.statusText}`);
        }

        const data = await response.json();
        setServices(data.items || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchServices();
    const interval = setInterval(fetchServices, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (health: string) => {
    switch (health) {
      case 'healthy':
        return <CheckCircle2 aria-hidden className="h-5 w-5 text-success-dark" />;
      case 'degraded':
        return <AlertCircle aria-hidden className="h-5 w-5 text-warning" />;
      case 'down':
        return <XCircle aria-hidden className="h-5 w-5 text-danger" />;
      default:
        return <Activity aria-hidden className="h-5 w-5 text-muted" />;
    }
  };

  const getHealthTone = (health: string): 'success' | 'warning' | 'danger' | 'neutral' => {
    switch (health) {
      case 'healthy':
        return 'success';
      case 'degraded':
        return 'warning';
      case 'down':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  const getPodStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('running') || statusLower === 'ready') {
      return <Badge tone="success">{status}</Badge>;
    }
    if (statusLower.includes('pending') || statusLower.includes('waiting')) {
      return <Badge tone="warning">{status}</Badge>;
    }
    if (
      statusLower.includes('error') ||
      statusLower.includes('failed') ||
      statusLower.includes('crash')
    ) {
      return <Badge tone="danger">{status}</Badge>;
    }
    return <Badge tone="neutral">{status}</Badge>;
  };

  if (loading) {
    return (
      <AdminPageShell
        title="Infrastructure Services"
        description="Kubernetes services and their health status"
        relatedLinks={[]}
      >
        <div className="flex items-center justify-center h-64">
          <Loader2 aria-hidden className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AdminPageShell>
    );
  }

  if (error) {
    return (
      <AdminPageShell
        title="Infrastructure Services"
        description="Kubernetes services and their health status"
        relatedLinks={[]}
      >
        <Card>
          <div className="p-6 flex items-center gap-3 text-destructive">
            <XCircle aria-hidden className="h-6 w-6" />
            <p>{error}</p>
          </div>
        </Card>
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title="Infrastructure Services"
      description="Kubernetes services and their health status"
      relatedLinks={[]}
    >
      <div className="grid gap-4">
        {services.length === 0 ? (
          <Card>
            <div className="p-6 text-center text-muted-foreground">No services found</div>
          </Card>
        ) : (
          services.map((item) => (
            <Card key={item.service.name}>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Server aria-hidden className="h-6 w-6 text-muted-foreground" />
                    <div>
                      <h3 className="text-lg font-semibold">{item.service.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {item.service.namespace} • {item.service.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(item.health)}
                    <Badge tone={getHealthTone(item.health)}>{item.health}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t pt-4">
                  <div>
                    <p className="text-muted-foreground">Cluster IP</p>
                    <p className="font-mono">{item.service.clusterIP}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">External IP</p>
                    <p className="font-mono">{item.service.externalIP || '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Ports</p>
                    <p className="font-mono text-xs">{item.service.ports.join(', ')}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Age</p>
                    <p>{item.service.age}</p>
                  </div>
                </div>

                {item.pods.length > 0 && (
                  <div className="border-t pt-4">
                    <p className="text-sm font-medium mb-2">Pods ({item.pods.length})</p>
                    <div className="space-y-2">
                      {item.pods.map((pod) => (
                        <div
                          key={pod.name}
                          className="flex items-center justify-between text-sm bg-muted/50 rounded px-3 py-2"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="font-mono text-xs truncate min-w-0">{pod.name}</span>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="text-xs text-muted-foreground">{pod.ready}</span>
                            {getPodStatusBadge(pod.status)}
                            {pod.restarts > 0 && (
                              <Badge tone="neutral" className="text-xs">
                                {pod.restarts} restarts
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground">{pod.age}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </AdminPageShell>
  );
}
