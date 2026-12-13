import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  Textarea,
} from '../components/ui';
import {
  getWikiArticle,
  listWikiArticles,
  searchWikiArticles,
  updateWikiArticle,
} from '../lib/helios';
import type { WikiArticle, WikiArticleSummary } from '../lib/helios';

export default function WikiPage() {
  const [articles, setArticles] = useState<WikiArticleSummary[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [article, setArticle] = useState<WikiArticle | null>(null);
  const [query, setQuery] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);

  const loadArticles = useCallback(async (value: string) => {
    setLoadingList(true);
    setError(false);

    try {
      setArticles(value.trim() ? await searchWikiArticles(value.trim()) : await listWikiArticles());
    } catch {
      setError(true);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadArticles('');
  }, [loadArticles]);

  const selectArticle = async (id: string) => {
    setSelectedId(id);
    setArticle(null);
    setEditing(false);
    setLoadingArticle(true);
    setError(false);

    try {
      setArticle(await getWikiArticle(id));
    } catch {
      setError(true);
    } finally {
      setLoadingArticle(false);
    }
  };

  const handleSearch = (value: string) => {
    setQuery(value);
    void loadArticles(value);
  };

  return (
    <div className="mx-auto w-full">
      <PageHeader title="Wiki" description="Browse and edit the knowledge base" />

      <ClearableInput
        value={query}
        onChange={handleSearch}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void loadArticles(query);
        }}
        placeholder="Search wiki"
        aria-label="Search wiki"
        wrapperClassName="mb-6"
      />

      {error && <ErrorNote>Could not reach the wiki backend.</ErrorNote>}

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <section className="min-w-0 flex-1" aria-label="Wiki articles">
          {loadingList ? (
            <Card>
              <Skeleton rows={5} />
            </Card>
          ) : articles?.length ? (
            <div className="space-y-2">
              {articles.map((item) => (
                <Card key={item.id} className={selectedId === item.id ? 'border-primary' : ''}>
                  <div
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void selectArticle(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        void selectArticle(item.id);
                      }
                    }}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 break-words">
                        <h3 className="font-semibold">{item.title}</h3>
                        <p className="break-words text-xs text-muted">{item.id}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {item.tags.map((tag) => (
                          <Badge key={tag}>{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyNote>No wiki articles found.</EmptyNote>
          )}
        </section>

        <section className="min-w-0 flex-1" aria-label="Wiki article details">
          {loadingArticle ? (
            <Card>
              <Skeleton rows={6} />
            </Card>
          ) : article ? (
            <ArticleDetail
              article={article}
              editing={editing}
              saving={saving}
              onEdit={() => setEditing(true)}
              onCancel={() => setEditing(false)}
              onSave={async (update) => {
                setSaving(true);
                setError(false);

                try {
                  await updateWikiArticle(article.id, update);
                  setArticle(await getWikiArticle(article.id));
                  setEditing(false);
                } catch {
                  setError(true);
                } finally {
                  setSaving(false);
                }
              }}
            />
          ) : (
            <EmptyNote>Select an article to view it.</EmptyNote>
          )}
        </section>
      </div>
    </div>
  );
}

function ArticleDetail({
  article,
  editing,
  saving,
  onEdit,
  onCancel,
  onSave,
}: {
  article: WikiArticle;
  editing: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (update: { title: string; content: string; tags: string[] }) => Promise<void>;
}) {
  const [title, setTitle] = useState(article.title);
  const [content, setContent] = useState(article.content);
  const [tags, setTags] = useState(article.tags.join(', '));

  useEffect(() => {
    setTitle(article.title);
    setContent(article.content);
    setTags(article.tags.join(', '));
  }, [article]);

  return (
    <Card>
      {editing ? (
        <div className="space-y-4">
          <ClearableInput value={title} onChange={setTitle} aria-label="Article title" />
          <ClearableInput value={tags} onChange={setTags} aria-label="Article tags" />
          <Textarea value={content} onChange={setContent} aria-label="Article content" />

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() =>
                void onSave({
                  title,
                  content,
                  tags: tags
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                })
              }
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 break-words">
              <h2 className="text-xl font-semibold">{article.title}</h2>
              <p className="break-words text-xs text-muted">{article.id}</p>
            </div>
            <Button variant="outline" className="w-full sm:w-auto" onClick={onEdit}>
              Edit
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-1">
            {article.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>

          <div className="mt-6 whitespace-pre-wrap break-words text-sm text-foreground">
            {article.content}
          </div>
        </>
      )}
    </Card>
  );
}
