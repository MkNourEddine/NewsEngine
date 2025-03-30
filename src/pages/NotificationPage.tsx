
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { fetchArticles, fetchSources } from '@/lib/firebase';
import { AlertTriangle, RefreshCw, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { articleContainsKeyword } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const NotificationPage = () => {
  const { userData, isLoading } = useAuth();
  const [articles, setArticles] = useState<any[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<Record<string, any[]>>({});
  const [sources, setSources] = useState<any>({});
  const [isLoadingArticles, setIsLoadingArticles] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeKeyword, setActiveKeyword] = useState<string | 'all'>('all');

  // Fetch sources
  useEffect(() => {
    const loadSources = async () => {
      try {
        const sourcesData = await fetchSources();
        setSources(sourcesData);
      } catch (error) {
        console.error('Error fetching sources:', error);
        setError('Failed to load news sources. Please try again later.');
      }
    };

    loadSources();
  }, []);

  // Fetch articles when userData changes
  useEffect(() => {
    const loadArticles = async () => {
      if (!userData?.sources || Object.keys(userData.sources).length === 0) {
        setIsLoadingArticles(false);
        return;
      }

      setIsLoadingArticles(true);
      setError(null);

      try {
        const sourceIds = Object.keys(userData.sources);
        const fetchedArticles = await fetchArticles(sourceIds, 100); // Fetch more articles for notifications
        setArticles(fetchedArticles);
        setIsLoadingArticles(false);
      } catch (error) {
        console.error('Error loading articles:', error);
        setError('Failed to load articles. Please try again later.');
        setIsLoadingArticles(false);
      }
    };

    if (userData && !isLoading) {
      loadArticles();
    }
  }, [userData, isLoading]);

  // Filter articles by keywords when articles or userData changes
  useEffect(() => {
    if (!userData?.keywords || !articles.length) {
      return;
    }

    const keywordFilters: Record<string, any[]> = { all: [] };

    // For each keyword, filter articles that contain it
    Object.entries(userData.keywords).forEach(([keywordId, keywordData]: [string, any]) => {
      const matchingArticles = articles.filter(article => 
        articleContainsKeyword(article, keywordData.keyword)
      );
      
      keywordFilters[keywordId] = matchingArticles;
      keywordFilters.all = [...keywordFilters.all, ...matchingArticles];
    });

    // Remove duplicates from 'all' category
    keywordFilters.all = Array.from(new Map(
      keywordFilters.all.map(article => [`${article.sourceId}-${article.id}`, article])
    ).values());

    // Sort by dateReceived
    Object.keys(keywordFilters).forEach(key => {
      keywordFilters[key].sort((a, b) => b.dateReceived - a.dateReceived);
    });

    setFilteredArticles(keywordFilters);
  }, [articles, userData?.keywords]);

  // Loading State
  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-10 w-24" />
          </div>
          
          <Skeleton className="h-12 w-full" />
          
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  // Check if user has keywords
  const hasKeywords = userData?.keywords && Object.keys(userData.keywords).length > 0;
  const displayArticles = activeKeyword === 'all' 
    ? filteredArticles.all || [] 
    : filteredArticles[activeKeyword] || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold flex items-center">
            <Bell className="mr-2" size={20} />
            Notifications
          </h1>
          {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20} />}
        </div>
        
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {!hasKeywords ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">No Keywords Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You don't have any keywords set up. Add keywords to receive notifications about specific topics.
            </p>
            <Button asChild>
              <a href="/settings">Add Keywords</a>
            </Button>
          </div>
        ) : (
          <>
            <Tabs defaultValue="all" value={activeKeyword} onValueChange={(value) => setActiveKeyword(value)}>
              <TabsList className="mb-4 w-full overflow-x-auto flex-nowrap">
                <TabsTrigger value="all">All Notifications</TabsTrigger>
                {userData?.keywords && Object.entries(userData.keywords).map(([id, data]: [string, any]) => (
                  <TabsTrigger key={id} value={id}>
                    {data.keyword}
                  </TabsTrigger>
                ))}
              </TabsList>
              
              <TabsContent value={activeKeyword}>
                {displayArticles.length === 0 ? (
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                    <p className="text-gray-600 dark:text-gray-400">
                      No articles found for {activeKeyword === 'all' ? 'any keywords' : `"${userData?.keywords[activeKeyword]?.keyword}"`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {displayArticles.map(article => (
                      <div key={`${article.sourceId}-${article.id}`}>
                        {activeKeyword !== 'all' ? (
                          <NewsCard 
                            article={article} 
                            sourceInfo={sources[article.sourceId]} 
                            variant="compact"
                            highlightKeyword={userData?.keywords[activeKeyword]?.keyword}
                          />
                        ) : (
                          <div>
                            {/* Find which keyword(s) matched this article */}
                            <div className="mb-1 px-3 text-sm">
                              <span className="font-medium">Matched keywords: </span>
                              {Object.entries(userData?.keywords || {})
                                .filter(([, data]: [string, any]) => 
                                  articleContainsKeyword(article, (data as any).keyword)
                                )
                                .map(([, data]: [string, any], index, arr) => (
                                  <span key={(data as any).keyword} className="inline-block bg-blue-100 dark:bg-blue-900 rounded px-2 py-0.5 text-xs mx-1">
                                    {(data as any).keyword}
                                  </span>
                                ))
                              }
                            </div>
                            <NewsCard 
                              article={article} 
                              sourceInfo={sources[article.sourceId]} 
                              variant="compact"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </Layout>
  );
};

export default NotificationPage;
