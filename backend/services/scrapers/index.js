/**
 * Job Scraper Manager
 * Coordinates all job scrapers and manages the scraping pipeline
 */

const EventEmitter = require('events');

class ScraperManager extends EventEmitter {
  constructor() {
    super();
    this.scrapers = new Map();
    this.isRunning = false;
    this.lastRun = null;
    this.stats = {
      totalScraped: 0,
      totalNew: 0,
      totalUpdated: 0,
      totalFailed: 0,
      runsCompleted: 0
    };
  }

  // Register a scraper
  register(name, scraper) {
    this.scrapers.set(name, scraper);
    console.log(`📝 Registered scraper: ${name}`);
  }

  // Get all registered scrapers
  getScrapers() {
    return Array.from(this.scrapers.entries()).map(([name, scraper]) => ({
      name,
      enabled: scraper.enabled !== false,
      lastRun: scraper.lastRun,
      priority: scraper.priority || 'medium'
    }));
  }

  // Run all scrapers
  async runAll(options = {}) {
    const { 
      sources = 'all', 
      concurrency = 3,
      jobType = 'all',
      limit = 100 
    } = options;

    if (this.isRunning) {
      console.log('⚠️ Scraping already in progress');
      return { status: 'already_running' };
    }

    this.isRunning = true;
    this.emit('start');
    
    const startTime = Date.now();
    const results = {
      success: 0,
      failed: 0,
      newJobs: 0,
      updatedJobs: 0,
      sources: {},
      errors: []
    };

    try {
      console.log('🚀 Starting job scraping from all sources...');

      // Get scrapers to run
      let scrapersToRun = [];
      if (sources === 'all') {
        scrapersToRun = Array.from(this.scrapers.entries());
      } else if (Array.isArray(sources)) {
        scrapersToRun = sources
          .filter(s => this.scrapers.has(s))
          .map(s => [s, this.scrapers.get(s)]);
      }

      // Do not run a source which has deliberately been disabled in its
      // configuration. This also makes the source status endpoint truthful.
      scrapersToRun = scrapersToRun.filter(([_, scraper]) => scraper.enabled !== false);

      // Filter by job type if specified
      if (jobType !== 'all') {
        scrapersToRun = scrapersToRun.filter(([_, s]) => 
          !s.supportedTypes || s.supportedTypes.includes(jobType)
        );
      }

      // Run scrapers with concurrency control
      const chunks = this.chunkArray(scrapersToRun, concurrency);
      
      for (const chunk of chunks) {
        const promises = chunk.map(async ([name, scraper]) => {
          try {
            console.log(`🔄 Running scraper: ${name}`);
            const result = await scraper.scrape({ limit });
            
            results.sources[name] = result;
            results.success += result.success || 0;
            results.newJobs += result.newJobs || 0;
            results.updatedJobs += result.updatedJobs || 0;
            
            scraper.lastRun = new Date();
            console.log(`✅ ${name}: ${result.newJobs || 0} new, ${result.updatedJobs || 0} updated`);
            
            this.emit('scraperComplete', { name, result });
          } catch (error) {
            console.error(`❌ ${name} failed:`, error.message);
            results.failed++;
            results.errors.push({ source: name, error: error.message });
            
            this.emit('scraperError', { name, error });
          }
        });

        await Promise.all(promises);
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      this.stats.totalScraped += results.success;
      this.stats.totalNew += results.newJobs;
      this.stats.totalUpdated += results.updatedJobs;
      this.stats.totalFailed += results.failed;
      this.stats.runsCompleted++;
      this.lastRun = new Date();

      console.log(`\n🎉 Scraping complete in ${duration}s`);
      console.log(`   New: ${results.newJobs} | Updated: ${results.updatedJobs} | Failed: ${results.failed}`);

      this.emit('complete', results);
      
      return {
        ...results,
        duration: `${duration}s`,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('❌ Scraping failed:', error);
      this.emit('error', error);
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  // Run specific scraper
  async runScraper(name, options = {}) {
    const scraper = this.scrapers.get(name);
    if (!scraper) {
      throw new Error(`Scraper '${name}' not found`);
    }

    console.log(`🔄 Running scraper: ${name}`);
    const result = await scraper.scrape(options);
    scraper.lastRun = new Date();
    
    return result;
  }

  // Utility: chunk array
  chunkArray(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  // Get stats
  getStats() {
    return {
      ...this.stats,
      registeredScrapers: this.scrapers.size,
      lastRun: this.lastRun,
      isRunning: this.isRunning
    };
  }
}

module.exports = new ScraperManager();
