
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search as SearchIcon, X } from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import { fetchArticles, fetchSources } from '@/lib/firebase';
import { articleContainsKeyword } from '@/lib/utils';
import { trackEvent } from '@/lib/firebase';

const SearchPage = () => {
  const { userData, isLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [articles, setArticles] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [sources, setSources] = useState<any>({});
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Fetch sources
  useEffect(() => {
    const loadSources = async () => {
      try {
        const sourcesData = await fetchSources();
        setSources(sourcesData);
      } catch (error) {
        console.error('Error fetching sources:', error);
      }
    };

    loadSources();
  }, []);

  // Fetch articles when userData changes
  useEffect(() => {
    const loadArticles = async () => {
      if (!userData?.sources || Object.keys(userData.sources).length === 0) {
        return;
      }

      try {
        const sourceIds = Object.keys(userData.sources);
        const fetchedArticles = await fetchArticles(sourceIds, 100); // Fetch more articles for search
        setArticles(fetchedArticles);
      } catch (error) {
        console.error('Error loading articles:', error);
      }
    };

    if (userData && !isLoading) {
      loadArticles();
    }
  }, [userData, isLoading]);

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setHasSearched(true);
    
    // Track search event
    trackEvent('search', { search_term: searchQuery });
    
    // Filter articles that contain the search query
    const results = articles.filter(article => 
      articleContainsKeyword(article, searchQuery)
    );
    
    // Sort by dateReceived (newest first)
    results.sort((a, b) => b.dateReceived - a.dateReceived);
    
    setSearchResults(results);
    setIsSearching(false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Search News</h1>
        
        <div className="mb-8">
          <div className="flex gap-2">
            <div className="relative flex-grow">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Search for news, topics, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              {searchQuery && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute right-1 top-1/2 transform -translate-y-1/2"
                  onClick={clearSearch}
                >
                  <X size={16} />
                </Button>
              )}
            </div>
            <Button onClick={handleSearch} disabled={!searchQuery.trim() || isSearching}>
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Search across titles, content, authors, and categories.
          </p>
        </div>
        
        {hasSearched && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold">
              {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'} for "{searchQuery}"
            </h2>
            
            {searchResults.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                <h3 className="text-xl font-medium mb-2">No results found</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Try different keywords or check your spelling.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {searchResults.map(article => (
                  <div key={`${article.sourceId}-${article.id}`}>
                    <NewsCard 
                      article={article} 
                      sourceInfo={sources[article.sourceId]} 
                      variant="compact"
                      highlightKeyword={searchQuery}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {!hasSearched && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
            <h3 className="text-xl font-medium mb-2">Start searching</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Enter a search term above to find news articles.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default SearchPage;
