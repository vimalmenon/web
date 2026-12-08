import ContentPipelinePage from '../components/ContentPipelinePage';

export default function BlogWriterPage() {
  return (
    <ContentPipelinePage
      flow="blog"
      noun="blog post"
      draftLabel="Post"
      defaultLength="800-1200 words"
      anglePlaceholder="Scope (e.g. narrow to just the self-hosting cost comparison)"
    />
  );
}
