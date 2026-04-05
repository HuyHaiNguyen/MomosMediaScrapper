import express, { Request, Response } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { scrapeMediaFromUrl } from './scraper';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory queue system
const scrapeQueue: string[] = [];
let isQueueProcessing = false;

// Process 10 concurrent requests at maximum at any given time
async function processQueue() {
  if (isQueueProcessing) return;
  isQueueProcessing = true;

  while (scrapeQueue.length > 0) {
    const batch = scrapeQueue.splice(0, 10);
    
    // Fire off batch concurrently but await their completion before taking next 10 items
    await Promise.allSettled(batch.map(async (url) => {
      try {
        const scrapedMedia = await scrapeMediaFromUrl(url);
        
        if (scrapedMedia.length > 0) {
          const mediaEntries = scrapedMedia.map((m) => ({
            sourceUrl: url,
            mediaUrl: m.mediaUrl,
            mediaType: m.mediaType,
          }));
          
          await prisma.media.createMany({
            data: mediaEntries,
            skipDuplicates: true
          });
        }
      } catch (err) {
        console.error(`Failed executing background scrape for ${url}:`, err);
      }
    }));
  }

  isQueueProcessing = false;
}

// Main scrape endpoint (Async Accepted)
app.post('/api/scrape', (req: Request, res: Response) => {
  const { urls } = req.body;
  
  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'Please provide an array of urls' });
  }

  // Push all incoming urls directly into the worker queue
  scrapeQueue.push(...urls);
  
  // Kick off the processor if not currently awake
  processQueue();

  res.status(202).json({ 
    message: 'Scraping accepted and processing in the background.',
    queuedCount: urls.length 
  });
});

// Main get media endpoint
app.get('/api/media', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const type = req.query.type as string; // 'IMAGE' or 'VIDEO' or undefined/''
    const search = req.query.search as string; // text to search in url

    const skip = (page - 1) * limit;

    const whereClause: any = {};
    if (type && ['IMAGE', 'VIDEO'].includes(type)) {
      whereClause.mediaType = type;
    }
    if (search) {
      whereClause.OR = [
        { sourceUrl: { contains: search, mode: 'insensitive' } },
        { mediaUrl: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [total, media] = await Promise.all([
      prisma.media.count({ where: whereClause }),
      prisma.media.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { id: 'desc' }
      })
    ]);

    res.json({
      data: media,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Purge database endpoint
app.delete('/api/media', async (req: Request, res: Response) => {
  try {
    await prisma.media.deleteMany({});
    scrapeQueue.length = 0; // Clear the pending background tasks too
    res.json({ message: 'Database fully purged.' });
  } catch (error) {
    console.error('Error wiping database:', error);
    res.status(500).json({ error: 'Internal server error while purging database' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
