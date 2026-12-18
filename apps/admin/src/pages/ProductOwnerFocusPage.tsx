import FocusManagement from '../components/FocusManagement';
import { Avatar, PageHeader, PONav } from '../components/ui';

export default function ProductOwnerFocusPage() {
  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Focus areas"
        description="Create and manage focus areas (categories) to steer which app or feature to target next."
        avatar={
          <Avatar
            src="/avatars/product-owner.jpg"
            alt="Product Owner portrait"
            initials="PO"
            size="lg"
          />
        }
      />
      <FocusManagement />
    </div>
  );
}
