export default function MediaCard({ mediaType, mediaUrl, sourceUrl }: { mediaType: 'IMAGE' | 'VIDEO', mediaUrl: string, sourceUrl: string }) {
  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden flex flex-col border border-gray-100 group relative">
      <div className="relative pt-[75%] bg-gray-100">
        {mediaType === 'IMAGE' ? (
          <img 
            src={mediaUrl} 
            alt="Scraped content" 
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/400x300?text=Image+Broken' }}
          />
        ) : mediaUrl.includes('youtube.com/embed') || mediaUrl.includes('vimeo.com') ? (
          <iframe 
            src={mediaUrl} 
            className="absolute inset-0 w-full h-full object-cover bg-black" 
            allowFullScreen 
          />
        ) : (
          <video 
            src={mediaUrl} 
            className="absolute inset-0 w-full h-full object-cover bg-black" 
            controls 
            preload="none"
          />
        )}
        <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md text-white text-xs font-bold rounded">
          {mediaType}
        </div>
      </div>
      <div className="p-3">
        <a 
          href={sourceUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-xs text-blue-500 hover:text-blue-700 hover:underline break-all block truncate"
        >
          {sourceUrl}
        </a>
        <a 
          href={mediaUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-[10px] text-gray-400 hover:text-gray-600 block mt-1 truncate"
        >
          {mediaUrl}
        </a>
      </div>
    </div>
  );
}
