import ArchitectureDiagram from '../components/ArchitectureDiagram';
import { PageHeader } from '../components/ui';

export default function SystemArchitecturePage() {
  return (
    <>
      <PageHeader
        title="System Architecture"
        description="Interactive architecture diagram of the Complete Automate stack — micro-army services, cluster infrastructure, and external integrations."
      />
      <ArchitectureDiagram />
    </>
  );
}
