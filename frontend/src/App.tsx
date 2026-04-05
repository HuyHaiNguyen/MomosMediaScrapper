import { useState, useEffect } from 'react';
import MediaCard from './components/MediaCard';

interface Media {
  id: number;
  sourceUrl: string;
  mediaUrl: string;
  mediaType: 'IMAGE' | 'VIDEO';
  createdAt: string;
}

export default function App() {
  const [urlsInput, setUrlsInput] = useState('');
  const [isScraping, setIsScraping] = useState(false);

  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [searchText, setSearchText] = useState('');
  const [debounceSearch, setDebounceSearch] = useState('');

  // Confirmation modal states
  const [isCleanModalOpen, setIsCleanModalOpen] = useState(false);
  const [cleanInput, setCleanInput] = useState('');

  // Update debounced search text to minimize api calls
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebounceSearch(searchText);
      setPage(1); // reset to page 1 on search
    }, 500);
    return () => clearTimeout(handler);
  }, [searchText]);

  const fetchMedia = async () => {
    try {
      const typeQuery = filterType ? `&type=${filterType}` : '';
      const searchQuery = debounceSearch ? `&search=${encodeURIComponent(debounceSearch)}` : '';
      const response = await fetch(`http://localhost:3001/api/media?page=${page}&limit=12${typeQuery}${searchQuery}`);
      const data = await response.json();
      if (data.data) {
        setMediaList(data.data);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [page, filterType, debounceSearch]);

  const handleScrape = async () => {
    if (!urlsInput) return;
    setIsScraping(true);
    const urls = urlsInput.split(',').map((u) => u.trim()).filter((u) => u);

    try {
      const res = await fetch('http://localhost:3001/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
      });
      if (res.ok) {
        alert('Scraping completed');
        setUrlsInput('');
        setPage(1);
        fetchMedia(); // refresh list
      } else {
        alert('Scraping failed');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to backend');
    }
    setIsScraping(false);
  };

  const handleCleanDB = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/media', { method: 'DELETE' });
      if (res.ok) {
        setMediaList([]);
        setTotalPages(1);
        setPage(1);
        setIsCleanModalOpen(false);
        setCleanInput('');
      } else {
        alert('Failed to clean the database.');
      }
    } catch(err) {
      console.error(err);
      alert('Error connecting to backend');
    }
  };

  return (
    <div className="min-h-screen container mx-auto p-4 md:p-8 flex flex-col gap-6">
      <header className="flex flex-col items-center gap-2 mb-4">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
          MediaScraper
        </h1>
        <p className="text-gray-500">Extract images & videos from any web URL</p>
      </header>

      {/* Scrape Input Section */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full md:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">Target URLs (comma separated)</label>
          <input 
            type="text" 
            placeholder="Comma-separated URLs to scrape (https://example.com, ...)" 
            className="input w-full shadow-sm"
            value={urlsInput}
            onChange={(e) => setUrlsInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && urlsInput && !isScraping && handleScrape()}
          />
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <button onClick={() => setIsCleanModalOpen(true)} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition shadow-sm font-medium w-full md:w-auto">
            Clean Data
          </button>
          <button onClick={handleScrape} disabled={isScraping || !urlsInput} className="btn w-full md:w-auto shadow-md">
            {isScraping ? 'Scraping...' : 'Start Scraping'}
          </button>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="w-full sm:w-1/3">
          <input
            type="text"
            className="w-full px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
            placeholder="Search URLs..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div className="flex w-full sm:w-auto gap-2">
          {['', 'IMAGE', 'VIDEO'].map((type) => (
            <button
              key={type}
              onClick={() => { setFilterType(type); setPage(1); }}
              className={`px-4 py-1 rounded-full text-sm font-medium transition-colors ${
                filterType === type ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {type === '' ? 'All' : type === 'IMAGE' ? 'Images' : 'Videos'}
            </button>
          ))}
        </div>
      </section>

      {/* Media Grid */}
      <section className="flex-grow">
        {mediaList.length === 0 ? (
          <div className="flex justify-center items-center h-64 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
            No media found. Try scraping some!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {mediaList.map((m) => (
              <MediaCard key={m.id} mediaType={m.mediaType} mediaUrl={m.mediaUrl} sourceUrl={m.sourceUrl} />
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <section className="flex justify-center items-center gap-4 py-4">
          <button 
            disabled={page === 1} 
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 border rounded-md disabled:opacity-50 hover:bg-gray-100 transition"
          >
            Prev
          </button>
          <span className="text-gray-600 font-medium">Page {page} of {totalPages}</span>
          <button 
            disabled={page === totalPages} 
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 border rounded-md disabled:opacity-50 hover:bg-gray-100 transition"
          >
            Next
          </button>
        </section>
      )}

      {/* Confirmation Modal */}
      {isCleanModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 flex flex-col gap-4">
            <h3 className="text-xl font-bold text-gray-900">Purge Database</h3>
            <p className="text-sm text-gray-600">This action cannot be undone. Please type <span className="font-bold text-red-600">clean</span> to delete all scraped media.</p>
            <input 
              type="text" 
              value={cleanInput} 
              onChange={(e) => setCleanInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && cleanInput === 'clean' && handleCleanDB()}
              className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
              placeholder="clean"
            />
            <div className="flex justify-end gap-2 mt-2">
              <button 
                onClick={() => { setIsCleanModalOpen(false); setCleanInput(''); }} 
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition font-medium"
              >
                Cancel
              </button>
              <button 
                disabled={cleanInput !== 'clean'}
                onClick={handleCleanDB}
                className="px-4 py-2 text-white bg-red-600 hover:bg-red-700 rounded-md transition disabled:opacity-50 font-medium"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
