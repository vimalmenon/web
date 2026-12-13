import FocusManagement from '../components/FocusManagement';
import { PageHeader, PONav } from '../components/ui';

export default function ProductOwnerFocusPage() {
  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Focus areas"
        description="Create and manage focus areas (categories) to steer which app or feature to target next."
      />
      <FocusManagement />
    </div>
  );
}
