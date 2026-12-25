import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyNote, PageHeader } from '../components/ui';
import SectionErrorBoundary from '../components/SectionErrorBoundary';
import { useSectionPermissions } from '../hooks/useSectionPermissions';
import AskPage from './AskPage';
import QAPage from './QAPage';
import type { IntegratedSection } from '../lib/sectionPermissions';

function parseSection(value: string | null): IntegratedSection | null {
  return value === 'sophia' || value === 'qa' ? value : null;
}

export default function SophiaQAPage() {
  const permissions = useSectionPermissions();
  const [searchParams] = useSearchParams();
  const requestedSection = parseSection(searchParams.get('section'));
  const sophiaRef = useRef<HTMLElement>(null);
  const qaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!requestedSection || !permissions[requestedSection]) return;

    const section = requestedSection === 'sophia' ? sophiaRef.current : qaRef.current;
    if (!section) return;

    if (typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ block: 'start' });
    }
    section.focus({ preventScroll: true });
  }, [permissions.qa, permissions.sophia, requestedSection]);

  const renderUnauthorized = (section: IntegratedSection) => (
    <section
      id={`${section}-section`}
      aria-label={section === 'sophia' ? 'Sophia section' : 'Q&A section'}
      className="min-w-0 break-words"
    >
      <EmptyNote>
        You do not have access to the {section === 'sophia' ? 'Sophia' : 'Q&A'} section.
      </EmptyNote>
    </section>
  );

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="Sophia & QA"
        description="Sophia automation answers and quality Q&A in one integrated workspace."
      />

      {!permissions.sophia && !permissions.qa ? (
        <EmptyNote>You do not have access to the Sophia or Q&A sections.</EmptyNote>
      ) : (
        <div className="space-y-8">
          {permissions.sophia ? (
            <section
              id="sophia-section"
              aria-label="Sophia section"
              tabIndex={-1}
              ref={sophiaRef}
              className="min-w-0 scroll-mt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <SectionErrorBoundary title="Sophia">
                <AskPage />
              </SectionErrorBoundary>
            </section>
          ) : (
            renderUnauthorized('sophia')
          )}

          {permissions.qa ? (
            <section
              id="qa-section"
              aria-label="Q&A section"
              tabIndex={-1}
              ref={qaRef}
              className="min-w-0 border-t border-border pt-6 scroll-mt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <SectionErrorBoundary title="Q&A">
                <QAPage />
              </SectionErrorBoundary>
            </section>
          ) : (
            renderUnauthorized('qa')
          )}
        </div>
      )}
    </div>
  );
}
