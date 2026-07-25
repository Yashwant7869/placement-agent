/**
 * Job Scraper Service
 * Main service that coordinates all job scrapers
 * PRODUCTION-ONLY: No mock data, real job scraping only
 */

const scraperManager = require('./scrapers/index');
const Job = require('../models/Job');
const contactFinder = require('./contactFinder');

// Import all scrapers - PRODUCTION ONLY
const googleJobsScraper = require('./scrapers/googleJobsScraper');
const naukriScraper = require('./scrapers/naukriScraper');
const linkedinScraper = require('./scrapers/linkedinScraper');
const internshalaScraper = require('./scrapers/internshalaScraper');
const indeedScraper = require('./scrapers/indeedScraper');
const unstopScraper = require('./scrapers/unstopScraper');
const companyCareerScraper = require('./scrapers/companyCareerScraper');
const geeksforgeeksScraper = require('./scrapers/geeksforgeeksScraper');
const wellfoundScraper = require('./scrapers/wellfoundScraper');
const alternativeScraper = require('./scrapers/alternativeScraper');
const productionScraper = require('./scrapers/productionScraper');
const rssJobScraper = require('./scrapers/rssJobScraper');

class JobScraperService {
  constructor() {
    this.initialized = false;
    this.initialize();
  }

  // Initialize and register all scrapers
  initialize() {
    if (this.initialized) return;

    // Register all PRODUCTION scrapers - NO MOCK DATA
    // Production scraper first (most reliable)
    scraperManager.register('Production Jobs', productionScraper);
    
    // RSS and public feeds (reliable, no API key needed)
    scraperManager.register('RSS & Public Feeds', rssJobScraper);
    
    // Then other production scrapers
    scraperManager.register('LinkedIn', linkedinScraper);
    scraperManager.register('Indeed', indeedScraper);
    scraperManager.register('Naukri', naukriScraper);
    scraperManager.register('Google Jobs', googleJobsScraper);
    scraperManager.register('Internshala', internshalaScraper);
    scraperManager.register('Unstop', unstopScraper);
    scraperManager.register('Company Pages', companyCareerScraper);
    scraperManager.register('GeeksforGeeks', geeksforgeeksScraper);
    scraperManager.register('Wellfound', wellfoundScraper);
    scraperManager.register('Alternative Sources', alternativeScraper);

    this.initialized = true;
    console.log('✅ Job Scraper Service initialized with 12 PRODUCTION scrapers (NO MOCK DATA)');
  }

  // Run all scrapers - PRODUCTION ONLY
  async scrapeAllSources(options = {}) {
    console.log('🚀 Starting PRODUCTION job scraping (no mock data)...');
    
    try {
      const results = await scraperManager.runAll(options);
      
      // Log results
      if (results.success === 0) {
        console.log('⚠️  No jobs scraped from any source. Check network connection and scraper configuration.');
      }
      
      return results;
    } catch (error) {
      console.error('❌ Error running production scrapers:', error.message);
      throw error;
    }
  }

  // Run specific scraper
  async runScraper(name, options = {}) {
    return await scraperManager.runScraper(name, options);
  }

  // Get available scrapers
  getAvailableScrapers() {
    return scraperManager.getScrapers();
  }

  // Get scraping stats
  getStats() {
    return scraperManager.getStats();
  }

  // Search jobs across all sources
  async searchJobs(query, filters = {}) {
    const searchQuery = {
      isActive: true,
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { company: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { skills: { $elemMatch: { name: { $regex: query, $options: 'i' } } } }
      ]
    };

    // Apply filters
    if (filters.type) searchQuery.type = filters.type;
    if (filters.location) searchQuery.location = { $regex: filters.location, $options: 'i' };
    if (filters.isRemote) searchQuery.isRemote = true;
    if (filters.minSalary) searchQuery['salary.min'] = { $gte: filters.minSalary };

    const jobs = await Job.find(searchQuery)
      .sort({ createdAt: -1 })
      .limit(filters.limit || 50);

    return jobs;
  }

  // Get jobs by source
  async getJobsBySource(source, limit = 50) {
    return await Job.find({ 'source.platform': source, isActive: true })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  // Get recent jobs (last 24 hours)
  async getRecentJobs(limit = 100) {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    return await Job.find({
      isActive: true,
      createdAt: { $gte: oneDayAgo }
    })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  // Enrich already-scraped jobs with public contact emails. Useful for jobs
  // that were scraped before contact discovery existed, or jobs whose original
  // post did not include an email address.
  async enrichMissingContactEmails(options = {}) {
    const {
      limit = 100,
      refreshAll = false
    } = options;

    const query = { isActive: true };
    if (!refreshAll) {
      query.$or = [
        { applicationEmail: { $exists: false } },
        { applicationEmail: null },
        { applicationEmail: '' },
        { contactEmails: { $exists: false } },
        { contactEmails: { $size: 0 } }
      ];
    }

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(parseInt(limit) || 100, 500));

    const results = {
      processed: 0,
      updated: 0,
      foundContacts: 0,
      notFound: 0,
      errors: 0
    };

    for (const job of jobs) {
      results.processed++;
      try {
        const enriched = await contactFinder.enrichJobData(job.toObject());
        const contacts = Array.isArray(enriched.contactEmails) ? enriched.contactEmails : [];

        job.contactEmails = contacts;
        job.contactDiscovery = enriched.contactDiscovery;
        if (!job.applicationEmail && enriched.applicationEmail) {
          job.applicationEmail = enriched.applicationEmail;
        }
        if (!job.companyWebsite && enriched.companyWebsite) {
          job.companyWebsite = enriched.companyWebsite;
        }

        await job.save();

        if (contacts.length > 0) {
          results.updated++;
          results.foundContacts += contacts.length;
        } else {
          results.notFound++;
        }
      } catch (error) {
        results.errors++;
        console.error(`❌ Contact enrichment failed for ${job.company}:`, error.message);
      }
    }

    console.log(`📧 Contact enrichment complete: ${results.updated}/${results.processed} jobs updated, ${results.foundContacts} contacts found`);
    return results;
  }

  // Clean up expired jobs
  async cleanupExpiredJobs() {
    const result = await Job.updateMany(
      {
        applicationDeadline: { $lt: new Date() },
        isActive: true
      },
      { isActive: false }
    );

    console.log(`🧹 Marked ${result.modifiedCount} expired jobs as inactive`);
    return result;
  }

  // Add manual job (for admin)
  async addManualJob(jobData) {
    const job = await Job.create({
      ...jobData,
      isVerified: true,
      source: {
        platform: 'Manual',
        scrapedAt: new Date()
      }
    });
    return job;
  }

  // Bulk import jobs from JSON
  async bulkImport(jobs) {
    const results = { success: 0, failed: 0 };

    for (const jobData of jobs) {
      try {
        await Job.create({
          ...jobData,
          source: {
            platform: jobData.source?.platform || 'Import',
            scrapedAt: new Date()
          }
        });
        results.success++;
      } catch (err) {
        results.failed++;
      }
    }

    return results;
  }

  // Get hiring trends
  async getHiringTrends(days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const trends = await Job.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            source: '$source.platform'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    return trends;
  }

  // Get source statistics
  async getSourceStats() {
    const stats = await Job.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$source.platform',
          count: { $sum: 1 },
          latestJob: { $max: '$createdAt' },
          avgSalary: { $avg: '$salary.max' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    return stats;
  }
}

// Create singleton instance
const jobScraperService = new JobScraperService();

module.exports = jobScraperService;
