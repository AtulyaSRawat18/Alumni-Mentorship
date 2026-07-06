import { useEffect, useState } from 'react';
import { forumApi, getErrorMessage } from '../services/api';
import { PostCard } from '../components/content';
import PostForm, { categories } from '../components/PostForm';
import { Button, EmptyState, ErrorState, LoadingScreen, PageHeader, Pagination, SearchBar } from '../components/ui';

export default function ForumPage() {
  const [filters, setFilters] = useState({ keyword: '', category: '', sort: 'newest', page: 1, limit: 10 }); const [compose, setCompose] = useState(false);
  const [state, setState] = useState({ posts: [], pagination: {}, loading: true, error: null });
  const load = async () => { setState(s => ({ ...s, loading: true, error: null })); try { const { data } = await forumApi.posts(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))); setState({ posts: data.posts, pagination: data.pagination, loading: false, error: null }); } catch (error) { setState(s => ({ ...s, loading: false, error })); } };
  useEffect(() => { const timer = setTimeout(load, 250); return () => clearTimeout(timer); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);
  const set = (key, value) => setFilters(current => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }));
  return <div className="page fade-in"><PageHeader eyebrow="Community knowledge" title="Discussion forum" description="Ask thoughtful questions, share what you know, and learn in public with the NALUM community." actions={<Button onClick={() => setCompose(true)}>＋ Start a discussion</Button>} /><div className="filter-bar filter-bar--forum"><SearchBar value={filters.keyword} onChange={value => set('keyword', value)} placeholder="Search discussions" /><select value={filters.category} onChange={e => set('category', e.target.value)}><option value="">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select><select value={filters.sort} onChange={e => set('sort', e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="most commented">Most commented</option></select></div>{state.loading ? <LoadingScreen compact /> : state.error ? <ErrorState message={getErrorMessage(state.error)} retry={load} /> : state.posts.length ? <><div className="forum-list">{state.posts.map(post => <PostCard post={post} key={post.post_id} />)}</div><Pagination page={state.pagination.current_page || 1} totalPages={state.pagination.total_pages || 1} onChange={page => set('page', page)} /></> : <EmptyState title="No discussions found" description="Start the first conversation or try another search." action={<Button onClick={() => setCompose(true)}>Create a post</Button>} />}<PostForm open={compose} onClose={() => setCompose(false)} onSaved={load} /></div>;
}
