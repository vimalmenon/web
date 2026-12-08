import ContentPipelinePage from '../components/ContentPipelinePage';

export default function ScriptWriterPage() {
  return (
    <ContentPipelinePage
      flow="script"
      noun="YouTube script"
      draftLabel="Script"
      defaultLength="8-10 minutes"
      anglePlaceholder="Angle / focus (e.g. a hands-on Kubernetes demo)"
    />
  );
}
