import { Card, PageHeader } from '../components/ui';

export default function Analytics() {
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Business analytics for leads, response time, and portfolio value."
      />
      <Card as="section" className="min-w-0 break-words">
        <h2 className="break-words wrap-anywhere text-base font-semibold">Business analytics</h2>
        <p className="mt-1 break-words text-sm text-muted">
          Analytics data is loaded from the Hestia business analytics endpoint.
        </p>
      </Card>
    </>
  );
}
