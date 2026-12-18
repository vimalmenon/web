import { Card, PageHeader } from '../components/ui';

export default function About() {
  return (
    <>
      <PageHeader
        title="About"
        description="Career, cloud certification study, homelab experiments, and systems programming with Rust and trading."
      />
      <div className="grid w-full max-w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section aria-labelledby="about-career">
          <Card as="div" className="min-w-0 h-full space-y-2 break-words">
            <h2 id="about-career" className="break-words text-base font-semibold">
              Career
            </h2>
            <p className="text-sm text-muted">
              My career in software has taken me across cloud infrastructure, automation, and
              backend services. I enjoy making systems easier to deploy and operate.
            </p>
          </Card>
        </section>
        <section aria-labelledby="about-az104">
          <Card as="div" className="min-w-0 h-full space-y-2 break-words">
            <h2 id="about-az104" className="break-words text-base font-semibold">
              AZ-104 study
            </h2>
            <p className="text-sm text-muted">
              I&apos;m studying for the Microsoft Azure Administrator (AZ-104) exam and practicing
              with virtual networks, identity in Microsoft Entra ID, storage, compute, and
              monitoring.
            </p>
          </Card>
        </section>
        <section aria-labelledby="about-homelab">
          <Card as="div" className="min-w-0 h-full space-y-2 break-words">
            <h2 id="about-homelab" className="break-words text-base font-semibold">
              Homelab
            </h2>
            <p className="text-sm text-muted">
              My self-hosted Kubernetes homelab runs the Complete Automate stack. I use it to
              practice GitOps with ArgoCD, observability, and CI/CD.
            </p>
          </Card>
        </section>
        <section aria-labelledby="about-rust-trading">
          <Card as="div" className="min-w-0 h-full space-y-2 break-words">
            <h2 id="about-rust-trading" className="break-words text-base font-semibold">
              Rust and trading
            </h2>
            <p className="text-sm text-muted">
              I&apos;m learning Rust by building trading tools and running quantitative experiments,
              with a focus on correctness and performance.
            </p>
          </Card>
        </section>
      </div>
    </>
  );
}
