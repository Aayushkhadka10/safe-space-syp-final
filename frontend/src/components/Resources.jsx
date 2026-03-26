import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Search, Filter, ExternalLink, Star, ChevronLeft,
  FileText, Video, Headphones, Smartphone, Book, Globe, Tag, X
} from 'lucide-react';
import './Resources.css';

const API_BASE = 'http://127.0.0.1:8000/api';

const CATEGORIES = [
  { value: '', label: 'All', icon: BookOpen },
  { value: 'article', label: 'Articles', icon: FileText },
  { value: 'video', label: 'Videos', icon: Video },
  { value: 'podcast', label: 'Podcasts', icon: Headphones },
  { value: 'app', label: 'Apps', icon: Smartphone },
  { value: 'book', label: 'Books', icon: Book },
  { value: 'website', label: 'Websites', icon: Globe },
];

const CATEGORY_COLORS = {
  article: '#3b82f6',
  video: '#ef4444',
  podcast: '#8b5cf6',
  app: '#10b981',
  book: '#f59e0b',
  website: '#06b6d4',
};

export default function Resources() {
  const navigate = useNavigate();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('');
  const [activeTag, setActiveTag] = useState('');

  useEffect(() => {
    fetchResources();
  }, [category]);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      const res = await fetch(`${API_BASE}/resources/?${params}`);
      if (res.ok) setResources(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  };

  const filtered = resources.filter(r => {
    const matchSearch = !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchTag = !activeTag ||
      (r.tags_list && r.tags_list.includes(activeTag));
    return matchSearch && matchTag;
  });

  const allTags = [...new Set(resources.flatMap(r => r.tags_list || []))].sort();

  const getCategoryIcon = (cat) => {
    const found = CATEGORIES.find(c => c.value === cat);
    return found ? found.icon : FileText;
  };

  return (
    <div className="resources-page">
      <header className="resources-header">
        <button className="resources-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="resources-header__title-row">
          <BookOpen size={28} />
          <h1>Wellness Resources</h1>
        </div>
        <p className="resources-header__sub">
          Curated articles, videos, and tools for your mental health journey
        </p>
      </header>

      <div className="resources-content">
        <div className="resources-filters">
          <div className="resources-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search resources..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="resources-categories">
            {CATEGORIES.map(c => {
              const Icon = c.icon;
              return (
                <button
                  key={c.value}
                  className={`resources-cat-btn ${category === c.value ? 'resources-cat-btn--active' : ''}`}
                  onClick={() => setCategory(c.value)}
                >
                  <Icon size={16} /> {c.label}
                </button>
              );
            })}
          </div>

          {allTags.length > 0 && (
            <div className="resources-tags">
              <Tag size={14} />
              {allTags.map(tag => (
                <button
                  key={tag}
                  className={`resources-tag ${activeTag === tag ? 'resources-tag--active' : ''}`}
                  onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
                >
                  {tag}
                  {activeTag === tag && <X size={12} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="resources-loading"><div className="resources-spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="resources-empty">
            <BookOpen size={48} />
            <h3>No resources found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="resources-grid">
            {filtered.map(r => {
              const Icon = getCategoryIcon(r.category);
              const color = CATEGORY_COLORS[r.category] || '#64748b';
              return (
                <div key={r.id} className="resource-card">
                  <div className="resource-card__icon" style={{ background: color + '15', color }}>
                    <Icon size={24} />
                  </div>
                  <div className="resource-card__body">
                    <div className="resource-card__top">
                      <span className="resource-card__cat" style={{ background: color + '15', color }}>
                        {r.category}
                      </span>
                      {r.is_free ? (
                        <span className="resource-card__free">Free</span>
                      ) : (
                        <span className="resource-card__paid">Paid</span>
                      )}
                    </div>
                    <h3 className="resource-card__title">{r.title}</h3>
                    <p className="resource-card__desc">
                      {r.description.length > 100 ? r.description.slice(0, 100) + '...' : r.description}
                    </p>
                    <div className="resource-card__footer">
                      <div className="resource-card__rating">
                        <Star size={14} fill="#f59e0b" stroke="#f59e0b" />
                        <span>{r.rating}</span>
                      </div>
                      {r.tags_list && r.tags_list.length > 0 && (
                        <div className="resource-card__tags">
                          {r.tags_list.slice(0, 2).map(t => (
                            <span key={t} className="resource-card__tag">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="resource-card__link">
                      Visit Resource <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
