import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedMedia {
  mediaUrl: string;
  mediaType: 'IMAGE' | 'VIDEO';
}

export async function scrapeMediaFromUrl(url: string): Promise<ScrapedMedia[]> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
      timeout: 10000,
    });
    
    const html = response.data;
    const $ = cheerio.load(html);
    const media: ScrapedMedia[] = [];
    const seenUrls = new Set<string>();

    const normalizeUrl = (src: string) => {
      try {
        return new URL(src, url).href;
      } catch (e) {
        return null;
      }
    };

    $('img').each((i, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src');
      if (src) {
        const fullUrl = normalizeUrl(src);
        if (fullUrl && !seenUrls.has(fullUrl)) {
          seenUrls.add(fullUrl);
          media.push({ mediaUrl: fullUrl, mediaType: 'IMAGE' });
        }
      }
    });

    $('video source').each((i, el) => {
      const src = $(el).attr('src');
      if (src) {
        const fullUrl = normalizeUrl(src);
        if (fullUrl && !seenUrls.has(fullUrl)) {
          seenUrls.add(fullUrl);
          media.push({ mediaUrl: fullUrl, mediaType: 'VIDEO' });
        }
      }
    });

    $('video').each((i, el) => {
      const src = $(el).attr('src');
      if (src) {
        const fullUrl = normalizeUrl(src);
        if (fullUrl && !seenUrls.has(fullUrl)) {
          seenUrls.add(fullUrl);
          media.push({ mediaUrl: fullUrl, mediaType: 'VIDEO' });
        }
      }
    });

    const processVideoUrl = (rawUrl: string) => {
      let fullUrl = normalizeUrl(rawUrl);
      if (!fullUrl) return;
      
      // Standardize any YouTube blobs / flash URLs into a clean `embed/` frame layout
      if (fullUrl.includes('youtube.com') || fullUrl.includes('youtu.be')) {
        const match = fullUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
        if (match) {
          fullUrl = `https://www.youtube.com/embed/${match[1]}`;
        }
      }

      if (!seenUrls.has(fullUrl)) {
        seenUrls.add(fullUrl);
        media.push({ mediaUrl: fullUrl, mediaType: 'VIDEO' });
      }
    };

    $('iframe').each((i, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src');
      if (src && (src.includes('youtube') || src.includes('vimeo') || src.includes('dailymotion'))) {
         processVideoUrl(src);
      }
    });

    // Scrape Open Graph / Twitter Card meta tags (For SPAs like YouTube/Twitter)
    const metaImages = [
      $('meta[property="og:image"]').attr('content'),
      $('meta[name="twitter:image"]').attr('content'),
      $('meta[property="og:image:secure_url"]').attr('content')
    ];
    
    metaImages.forEach((imgSrc) => {
      if (imgSrc) {
        const fullUrl = normalizeUrl(imgSrc);
        if (fullUrl && !seenUrls.has(fullUrl)) {
          seenUrls.add(fullUrl);
          media.push({ mediaUrl: fullUrl, mediaType: 'IMAGE' });
        }
      }
    });

    const metaVideos = [
      $('meta[property="og:video"]').attr('content'),
      $('meta[property="og:video:url"]').attr('content'),
      $('meta[property="og:video:secure_url"]').attr('content')
    ];

    metaVideos.forEach((vidSrc) => {
      if (vidSrc) {
        processVideoUrl(vidSrc);
      }
    });

    return media;
  } catch (error) {
    console.error(`Error scraping ${url}:`, error);
    return [];
  }
}
