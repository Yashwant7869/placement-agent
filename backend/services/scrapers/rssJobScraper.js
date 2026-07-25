/**
 * RSS Job Scraper
 * Fetches real jobs from RSS feeds and public job boards
 * These sources are often more accessible than direct scraping
 */

const BaseScraper = require('./baseScraper');
const axios = require('axios');
const cheerio = require('cheerio');

class RSSJobScraper extends BaseScraper {
  constructor() {
    super('RSS & Public Feeds', {
      baseUrl: 'https://stackoverflow.com',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'remote'],
      rateLimit: 3000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const allJobs = [];

    console.log('🚀 Starting RSS & Public Feed scraping...');

    try {
      // Source 1: Stack Overflow Jobs RSS
      const soJobs = await this.scrapeStackOverflowRSS(limit);
      allJobs.push(...soJobs);

      // Source 2: GitHub Jobs (via RSS)
      const ghJobs = await this.scrapeGitHubJobs(limit);
      allJobs.push(...ghJobs);

      // Source 3: Remote.co RSS
      const remoteJobs = await this.scrapeRemoteCo(limit);
      allJobs.push(...remoteJobs);

      // Source 4: We Work Remotely
      const wwrJobs = await this.scrapeWeWorkRemotely(limit);
      allJobs.push(...wwrJobs);

      // Source 5: Scrape job listing pages directly
      const directJobs = await this.scrapeDirectJobPages(limit);
      allJobs.push(...directJobs);

    } catch (error) {
      console.error('RSS scraper error:', error.message);
    }

    console.log(`✅ Total real jobs scraped: ${allJobs.length}`);

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeStackOverflowRSS(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Fetching Stack Overflow Jobs...');
      
      // Stack Overflow has a public job listing (no API key needed)
      const url = 'https://stackoverflow.com/jobs';
      const response = await this.fetch(url, {
        headers: {
          'Accept': 'text/html,application/xhtml+xml',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 20000
      });

      if (response.data) {
        const $ = cheerio.load(response.data);
        
        // Parse job listings
        $('.job, .js-result').each((index, element) => {
          if (jobs.length >= limit) return false;
          
          try {
            const $el = $(element);
            const title = $el.find('h2 a, .job-title a').first().text().trim();
            const company = $el.find('.company, .job-company').first().text().trim();
            const location = $el.find('.location, .job-location').first().text().trim();
            const link = $el.find('h2 a, .job-title a').first().attr('href');
            
            if (title && company) {
              jobs.push({
                title,
                company,
                location: location || 'Not specified',
                description: `${title} position at ${company}`,
                type: this.guessJobType(title, location),
                applicationLink: link ? `https://stackoverflow.com${link}` : '',
                sourceUrl: 'https://stackoverflow.com/jobs',
                tags: ['stackoverflow', 'tech'],
                isVerified: true
              });
            }
          } catch (err) {
            // Skip individual parsing errors
          }
        });
        
        console.log(`  ✅ Stack Overflow: ${jobs.length} jobs`);
      }
    } catch (error) {
      console.error('  ❌ Stack Overflow failed:', error.message);
      
      // Try alternative: use Stack Overflow Jobs API (if available)
      try {
        const altResponse = await this.fetch('https://stackoverflow.com/jobs/feed', {
          timeout: 15000
        });
        
        if (altResponse.data) {
          // Parse RSS XML
          const $ = cheerio.load(altResponse.data, { xmlMode: true });
          
          $('item').each((index, element) => {
            if (jobs.length >= limit) return false;
            
            const $el = $(element);
            const title = $el.find('title').text().trim();
            const link = $el.find('link').text().trim();
            const description = $el.find('description').text().trim();
            
            if (title && link) {
              const companyMatch = description.match(/at\s+([^<]+)/i);
              const company = companyMatch ? companyMatch[1].trim() : 'Unknown';
              
              jobs.push({
                title,
                company,
                location: 'Remote/Flexible',
                description,
                type: 'full-time',
                applicationLink: link,
                sourceUrl: 'https://stackoverflow.com/jobs',
                tags: ['stackoverflow', 'rss'],
                isVerified: true
              });
            }
          });
          
          console.log(`  ✅ Stack Overflow RSS: ${jobs.length} jobs`);
        }
      } catch (altError) {
        console.error('  ❌ Stack Overflow RSS also failed:', altError.message);
      }
    }

    return jobs;
  }

  async scrapeGitHubJobs(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Fetching GitHub Jobs...');
      
      // Try GitHub Jobs alternative: YCombinator Jobs
      const url = 'https://news.ycombinator.com/jobs';
      const response = await this.fetch(url, {
        timeout: 15000
      });

      if (response.data) {
        const $ = cheerio.load(response.data);
        
        $('a.storylink, .titleline a').each((index, element) => {
          if (jobs.length >= limit) return false;
          
          const $el = $(element);
          const title = $el.text().trim();
          const link = $el.attr('href');
          
          // Filter for job-related titles
          if (title && (title.toLowerCase().includes('hiring') || 
              title.toLowerCase().includes('job') ||
              title.toLowerCase().includes('developer') ||
              title.toLowerCase().includes('engineer'))) {
            
            jobs.push({
              title,
              company: 'YCombinator Startup',
              location: 'Various',
              description: `Job opportunity: ${title}`,
              type: 'full-time',
              applicationLink: link || '',
              sourceUrl: 'https://news.ycombinator.com/jobs',
              tags: ['ycombinator', 'startup'],
              isVerified: false
            });
          }
        });
        
        console.log(`  ✅ YCombinator Jobs: ${jobs.length} jobs`);
      }
    } catch (error) {
      console.error('  ❌ GitHub/YCombinator Jobs failed:', error.message);
    }

    return jobs;
  }

  async scrapeRemoteCo(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Fetching Remote.co jobs...');
      
      const url = 'https://remote.co';
      const response = await this.fetch(url, {
        timeout: 15000
      });

      if (response.data) {
        const $ = cheerio.load(response.data);
        
        // Parse job listings
        $('.job, .job-item, article').each((index, element) => {
          if (jobs.length >= limit) return false;
          
          const $el = $(element);
          const title = $el.find('h2 a, .job-title a, h3 a').first().text().trim();
          const company = $el.find('.company, .job-company').first().text().trim();
          const link = $el.find('h2 a, .job-title a, h3 a').first().attr('href');
          
          if (title) {
            jobs.push({
              title,
              company: company || 'Remote Company',
              location: 'Remote',
              description: `${title} - Remote position`,
              type: 'remote',
              applicationLink: link || '',
              sourceUrl: 'https://remote.co',
              tags: ['remote', 'remote.co'],
              isVerified: true
            });
          }
        });
        
        console.log(`  ✅ Remote.co: ${jobs.length} jobs`);
      }
    } catch (error) {
      console.error('  ❌ Remote.co failed:', error.message);
    }

    return jobs;
  }

  async scrapeWeWorkRemotely(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Fetching We Work Remotely...');
      
      const url = 'https://weworkremotely.com';
      const response = await this.fetch(url, {
        timeout: 15000
      });

      if (response.data) {
        const $ = cheerio.load(response.data);
        
        // Parse job listings
        $('.job, .listing-item').each((index, element) => {
          if (jobs.length >= limit) return false;
          
          const $el = $(element);
          const title = $el.find('.title, h2, h3').first().text().trim();
          const company = $el.find('.company, .company-name').first().text().trim();
          const link = $el.find('a').first().attr('href');
          
          if (title) {
            jobs.push({
              title,
              company: company || 'Remote Company',
              location: 'Remote',
              description: `${title} - Remote position at ${company || 'a company'}`,
              type: 'remote',
              applicationLink: link ? `https://weworkremotely.com${link}` : '',
              sourceUrl: 'https://weworkremotely.com',
              tags: ['remote', 'weworkremotely'],
              isVerified: true
            });
          }
        });
        
        console.log(`  ✅ We Work Remotely: ${jobs.length} jobs`);
      }
    } catch (error) {
      console.error('  ❌ We Work Remotely failed:', error.message);
    }

    return jobs;
  }

  async scrapeDirectJobPages(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Scraping direct job listing pages...');
      
      // List of job listing pages to scrape
      const jobPages = [
        {
          url: 'https://remotive.com/remote-jobs',
          selectors: {
            title: '.job-title, h2 a',
            company: '.company-name, .job-company'
          }
        },
        {
          url: 'https://www.flexjobs.com',
          selectors: {
            title: '.job-title, h2',
            company: '.company-name'
          }
        }
      ];

      for (const page of jobPages) {
        try {
          const response = await this.fetch(page.url, {
            timeout: 20000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          if (response.data) {
            const $ = cheerio.load(response.data);
            
            // Generic parsing logic
            $('a, .job, .job-item').each((index, element) => {
              if (jobs.length >= limit) return false;
              
              const $el = $(element);
              const title = $el.text().trim();
              const link = $el.attr('href');
              
              if (title && title.length > 10 && title.length < 200) {
                jobs.push({
                  title,
                  company: 'Various',
                  location: 'Remote/Flexible',
                  description: title,
                  type: 'remote',
                  applicationLink: link || '',
                  sourceUrl: page.url,
                  tags: ['direct-scrape'],
                  isVerified: false
                });
              }
            });
          }
        } catch (error) {
          console.error(`  ❌ Failed to scrape ${page.url}:`, error.message);
        }
      }
      
      console.log(`  ✅ Direct pages: ${jobs.length} jobs`);
    } catch (error) {
      console.error('  ❌ Direct scraping failed:', error.message);
    }

    return jobs;
  }

  guessJobType(title, location) {
    const text = `${title} ${location}`.toLowerCase();
    if (text.includes('intern')) return 'internship';
    if (text.includes('remote') || text.includes('work from home')) return 'remote';
    if (text.includes('contract') || text.includes('freelance')) return 'contract';
    return 'full-time';
  }

  getDefaultQueries() {
    return ['software developer', 'engineer', 'remote'];
  }
}

module.exports = new RSSJobScraper();
