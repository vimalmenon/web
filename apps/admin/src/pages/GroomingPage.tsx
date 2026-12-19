import { EmptyNote, PageHeader, StoriesNav } from '../components/ui';

export default function GroomingPage() {
  return (
    <div className="mx-auto w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title="Grooming"
        description="Stories awaiting grooming before they are ready for planning."
      />
      <EmptyNote>No stories awaiting grooming right now.</EmptyNote>
    </div>
  );
}
