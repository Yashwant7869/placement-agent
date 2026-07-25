/**
 * Scraper Controller
 * API endpoints for managing job scrapers
 */

const jobScraperService = require('../services/jobScraper');
const Job = require('../models/Job');

// @desc    Get all available scrapers
// @route   GET /api/scraper
exports.getScrapers = async (req, res, next) => {
  try {
    const scrapers = jobScraperService.getAvailableScrapers();
    const stats = jobScraperService.getStats();

    res.status(200).json({
      success: true,
      data: {
        scrapers,
        stats
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Run all scrapers
// @route   POST /api/scraper/run
exports.runAllScrapers = async (req, res, next) => {
  try {
    const { sources, concurrency, jobType, limit } = req.body;
    const availableSources = jobScraperService.getAvailableScrapers()
      .filter(scraper => scraper.enabled)
      .map(scraper => scraper.name);
    const requestedSources = Array.isArray(sources)
      ? sources.filter(source => availableSources.includes(source))
      : 'all';

    if (Array.isArray(sources) && requestedSources.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Choose at least one available job source.'
      });
    }

    // Run scrapers in the background so the request doesn't time out.
    // New jobs are saved to the database as each scraper finishes.
    jobScraperService.scrapeAllSources({
      sources: requestedSources,
      concurrency: Math.min(Math.max(parseInt(concurrency) || 3, 1), 5),
      jobType: jobType || 'all',
      limit: limit || 100
    })
      .then(result => console.log(`✅ Manual scrape complete: ${result.newJobs || 0} new jobs`))
      .catch(err => console.error('❌ Manual scrape failed:', err.message));

    res.status(202).json({
      success: true,
      sources: requestedSources === 'all' ? availableSources : requestedSources,
      message: 'Job scraping started. New jobs will appear shortly.'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Run specific scraper
// @route   POST /api/scraper/run/:name
exports.runScraper = async (req, res, next) => {
  try {
    const { name } = req.params;
    const { limit } = req.body;

    const result = await jobScraperService.runScraper(name, { limit: limit || 100 });

    res.status(200).json({
      success: true,
      data: result,
      message: `${name} scraper complete. ${result.newJobs || 0} new jobs found.`
    });
  } catch (err) {
    if (err.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: `Scraper '${req.params.name}' not found`
      });
    }
    next(err);
  }
};

// @desc    Enrich scraped jobs with public contact emails
// @route   POST /api/scraper/enrich-emails
exports.enrichContactEmails = async (req, res, next) => {
  try {
    const { limit = 100, refreshAll = false, background = true } = req.body || {};
    const options = {
      limit: parseInt(limit) || 100,
      refreshAll: refreshAll === true
    };

    if (background !== false) {
      jobScraperService.enrichMissingContactEmails(options)
        .then(result => console.log(`✅ Contact enrichment complete: ${result.foundContacts || 0} contacts found`))
        .catch(err => console.error('❌ Contact enrichment failed:', err.message));

      return res.status(202).json({
        success: true,
        message: 'Contact/email discovery started. Public HR, recruiter, CEO, CTO and manager emails will appear shortly.'
      });
    }

    const result = await jobScraperService.enrichMissingContactEmails(options);
    res.status(200).json({
      success: true,
      data: result,
      message: `Processed ${result.processed} jobs and found ${result.foundContacts} contacts.`
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get scraping stats
// @route   GET /api/scraper/stats
exports.getScraperStats = async (req, res, next) => {
  try {
    const managerStats = jobScraperService.getStats();
    const sourceStats = await jobScraperService.getSourceStats();
    const totalJobs = await Job.countDocuments({ isActive: true });
    const recentJobs = await jobScraperService.getRecentJobs(10);

    res.status(200).json({
      success: true,
      data: {
        manager: managerStats,
        bySource: sourceStats,
        totalActiveJobs: totalJobs,
        recentJobs
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Search jobs
// @route   GET /api/scraper/search
exports.searchJobs = async (req, res, next) => {
  try {
    const { q, type, location, remote, minSalary, limit } = req.query;

    const jobs = await jobScraperService.searchJobs(q || '', {
      type,
      location,
      isRemote: remote === 'true',
      minSalary: minSalary ? parseInt(minSalary) : undefined,
      limit: limit ? parseInt(limit) : 50
    });

    res.status(200).json({
      success: true,
      data: jobs,
      count: jobs.length
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get jobs by source
// @route   GET /api/scraper/source/:source
exports.getJobsBySource = async (req, res, next) => {
  try {
    const { source } = req.params;
    const { limit } = req.query;

    const jobs = await jobScraperService.getJobsBySource(source, parseInt(limit) || 50);

    res.status(200).json({
      success: true,
      data: jobs,
      count: jobs.length,
      source
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get recent jobs
// @route   GET /api/scraper/recent
exports.getRecentJobs = async (req, res, next) => {
  try {
    const { limit } = req.query;
    const jobs = await jobScraperService.getRecentJobs(parseInt(limit) || 100);

    res.status(200).json({
      success: true,
      data: jobs,
      count: jobs.length
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add manual job
// @route   POST /api/scraper/manual
exports.addManualJob = async (req, res, next) => {
  try {
    const job = await jobScraperService.addManualJob(req.body);

    res.status(201).json({
      success: true,
      data: job,
      message: 'Job added successfully'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Bulk import jobs
// @route   POST /api/scraper/import
exports.bulkImport = async (req, res, next) => {
  try {
    const { jobs } = req.body;

    if (!Array.isArray(jobs) || jobs.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an array of jobs'
      });
    }

    const result = await jobScraperService.bulkImport(jobs);

    res.status(200).json({
      success: true,
      data: result,
      message: `Imported ${result.success} jobs, ${result.failed} failed`
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Cleanup expired jobs
// @route   POST /api/scraper/cleanup
exports.cleanupExpired = async (req, res, next) => {
  try {
    const result = await jobScraperService.cleanupExpiredJobs();

    res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount
      },
      message: `Marked ${result.modifiedCount} expired jobs as inactive`
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get hiring trends
// @route   GET /api/scraper/trends
exports.getHiringTrends = async (req, res, next) => {
  try {
    const { days } = req.query;
    const trends = await jobScraperService.getHiringTrends(parseInt(days) || 30);

    res.status(200).json({
      success: true,
      data: trends
    });
  } catch (err) {
    next(err);
  }
};
