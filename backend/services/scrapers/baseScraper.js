/**
 * Base Scraper Class
 * All scrapers inherit from this class
 */

const axios = require('axios');
const cheerio = require('cheerio');
const Job = require('../../models/Job');
const contactFinder = require('../contactFinder');

class BaseScraper {
  constructor(name, config = {}) {
    this.name = name;
    this.baseUrl = config.baseUrl || '';
    this.enabled = config.enabled !== false;
    this.priority = config.priority || 'medium'; // high, medium, low
    this.supportedTypes = config.supportedTypes || ['full-time', 'internship'];
    this.lastRun = null;
    this.rateLimit = config.rateLimit || 1000; // ms between requests
    this.maxRetries = config.maxRetries || 3;
    this.timeout = config.timeout || 30000;
  }

  // HTTP GET request with retry logic
  async fetch(url, options = {}) {
    const { 
      headers = {}, 
      params = {}, 
      retries = this.maxRetries 
    } = options;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            ...headers
          },
          params,
          timeout: this.timeout,
          // Add these to handle network issues
          maxRedirects: 5,
          validateStatus: (status) => status < 500
        });

        return response;
      } catch (error) {
        const isNetworkError = error.code === 'ECONNRESET' || 
                              error.code === 'ECONNREFUSED' || 
                              error.code === 'ETIMEDOUT' ||
                              error.message.includes('network socket disconnected') ||
                              error.message.includes('TLS connection');
        
        if (attempt === retries || !isNetworkError) {
          console.error(`❌ ${this.name}: Failed to fetch ${url} after ${attempt} attempts:`, error.message);
          throw error;
        }
        
        // Rate limit or server error - wait and retry
        const waitTime = this.rateLimit * attempt;
        console.log(`⚠️ ${this.name}: Retry ${attempt}/${retries} after ${waitTime}ms (${error.message})`);
        await this.sleep(waitTime);
      }
    }
  }

  // Parse HTML with cheerio
  parseHTML(html) {
    return cheerio.load(html);
  }

  // Save job to database
  async saveJob(jobData) {
    try {
      // Clean, enrich and validate data. Contact enrichment extracts all emails
      // from the job post and scans public company pages when the post doesn't
      // list enough contact emails.
      const cleanedData = await this.enrichContactEmails(this.cleanJobData(jobData), jobData);
      
      if (!this.validateJobData(cleanedData)) {
        return { status: 'invalid', job: null };
      }

      // Check for existing job
      const existingJob = await Job.findOne({
        $or: [
          { 
            title: cleanedData.title, 
            company: cleanedData.company,
            applicationLink: cleanedData.applicationLink 
          },
          {
            title: cleanedData.title,
            company: cleanedData.company,
            location: cleanedData.location,
            source: cleanedData.source
          }
        ]
      });

      if (existingJob) {
        // Update if newer data
        if (cleanedData.source?.scrapedAt > existingJob.source?.scrapedAt) {
          Object.assign(existingJob, cleanedData);
          existingJob.source.scrapedAt = new Date();
          await existingJob.save();
          return { status: 'updated', job: existingJob };
        }
        return { status: 'exists', job: existingJob };
      }

      // Create new job
      const job = await Job.create(cleanedData);
      return { status: 'created', job };
    } catch (error) {
      console.error(`Error saving job from ${this.name}:`, error.message);
      return { status: 'error', job: null, error: error.message };
    }
  }

  // Save multiple jobs
  async saveJobs(jobs) {
    const results = { created: 0, updated: 0, exists: 0, invalid: 0, errors: 0 };

    for (const jobData of jobs) {
      const result = await this.saveJob(jobData);
      results[result.status] = (results[result.status] || 0) + 1;
      if (result.status === 'error') results.errors++;
    }

    return results;
  }

  // Clean job data
  cleanJobData(data) {
    return {
      title: this.cleanString(data.title),
      company: this.cleanString(data.company),
      companyLogo: data.companyLogo || this.generateLogoUrl(data.company),
      companyWebsite: data.companyWebsite || '',
      // Never manufacture a JD. A listing without its source JD is rejected below.
      description: this.cleanString(data.description || ''),
      shortDescription: this.cleanString(
        data.shortDescription || 
        (data.description && data.description.length > 10 ? data.description.substring(0, 200) : '') ||
        `${data.title || ''} role at ${data.company || ''}${data.location ? ' in ' + data.location : ''}.`
      ),
      type: this.normalizeJobType(data.type),
      category: this.guessCategory(data.title, data.skills),
      location: this.cleanString(data.location || ''),
      isRemote: data.isRemote || this.isRemoteJob(data.location, data.title),
      salary: this.normalizeSalary(data.salary),
      // Missing eligibility means "not disclosed", not a guessed set of branches,
      // batches, CGPA, or backlogs. Fill gaps only from explicit source wording.
      eligibility: this.normalizeEligibility(
        data.eligibility,
        [data.description, data.shortDescription, data.rawText].filter(Boolean).join(' ')
      ),
      skills: this.normalizeSkills(data.skills || []),
      applicationLink: data.applicationLink || '',
      applicationEmail: this.cleanString(data.applicationEmail || '') || this.extractEmail(data.description || '') || this.extractEmail(data.rawText || ''),
      contactEmails: Array.isArray(data.contactEmails) ? data.contactEmails : [],
      applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : null,
      source: {
        platform: this.name,
        url: data.sourceUrl || '',
        scrapedAt: new Date()
      },
      tags: data.tags || [],
      isActive: true,
      isVerified: data.isVerified || false
    };
  }

  // Find public contact emails for a job. This keeps applicationEmail backwards
  // compatible while also storing every discovered contact in contactEmails[].
  async enrichContactEmails(cleanedData, rawData = {}) {
    if (process.env.CONTACT_FINDER_ENABLED === 'false') return cleanedData;

    try {
      return await contactFinder.enrichJobData({
        ...rawData,
        ...cleanedData,
        sourceUrl: rawData.sourceUrl || cleanedData.source?.url || cleanedData.applicationLink
      }, {
        scraperName: this.name
      });
    } catch (error) {
      console.error(`⚠️ ${this.name}: Contact discovery failed for ${cleanedData.company}:`, error.message);
      return cleanedData;
    }
  }

  // Validate job data
  validateJobData(data) {
    if (!data.title || !data.company) return false;
    if (data.title.length < 3 || data.company.length < 2) return false;
    if (!data.applicationLink && !data.applicationEmail) return false;

    // Allow shorter descriptions (many list pages only provide snippets)
    // but still reject pure placeholder strings
    const description = (data.description || '').toLowerCase().trim();
    const placeholders = [
      `${data.title.toLowerCase()} at ${data.company.toLowerCase()}`,
      `${data.title.toLowerCase()} position at ${data.company.toLowerCase()}`,
      `internship at ${data.company.toLowerCase()}`,
      `remote position: ${data.title.toLowerCase()} at ${data.company.toLowerCase()}`
    ];
    const isPlaceholder = placeholders.some(placeholder => description.startsWith(placeholder));
    
    // Require a decent description OR have a link/email + salary/eligibility to compensate
    const hasDecentDesc = description.length >= 20;
    const hasFallbackInfo = !!(data.applicationLink || data.applicationEmail || data.salary || (data.eligibility && data.eligibility.branches && data.eligibility.branches.length));

    return !isPlaceholder && (hasDecentDesc || hasFallbackInfo);
  }

  // Extract a contact/recruiter email address from free text (job descriptions
  // often include an HR email to apply to or for queries). Returns '' if none found.
  extractEmail(text) {
    if (!text) return '';
    const ignored = ['example.com', 'sentry.io', 'wixpress.com', 'noreply', 'no-reply'];
    const matches = String(text).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    const email = matches.find(e => !ignored.some(bad => e.toLowerCase().includes(bad)));
    return email ? email.toLowerCase() : '';
  }

  // Helper methods
  cleanString(str) {
    if (!str) return '';
    return str.replace(/\s+/g, ' ').trim();
  }

  normalizeJobType(type) {
    if (!type) return 'full-time';
    type = type.toLowerCase();
    if (type.includes('intern')) return 'internship';
    if (type.includes('remote')) return 'remote';
    if (type.includes('contract') || type.includes('freelance')) return 'contract';
    if (type.includes('government') || type.includes('govt')) return 'government';
    if (type.includes('hackathon')) return 'hackathon';
    return 'full-time';
  }

  guessCategory(title, skills = []) {
    const titleLower = (title || '').toLowerCase();
    const skillsStr = skills.map(s => (s.name || s || '').toLowerCase()).join(' ');

    if (titleLower.includes('data scien') || titleLower.includes('ml ') || skillsStr.includes('machine learning')) return 'data-science';
    if (titleLower.includes('frontend') || titleLower.includes('react') || titleLower.includes('angular')) return 'web-dev';
    if (titleLower.includes('backend') || titleLower.includes('java ') || titleLower.includes('node')) return 'sde';
    if (titleLower.includes('full stack') || titleLower.includes('fullstack')) return 'web-dev';
    if (titleLower.includes('mobile') || titleLower.includes('android') || titleLower.includes('ios')) return 'mobile-dev';
    if (titleLower.includes('devops') || titleLower.includes('cloud') || titleLower.includes('sre')) return 'devops';
    if (titleLower.includes('cyber') || titleLower.includes('security')) return 'cybersecurity';
    if (titleLower.includes('ai ') || titleLower.includes('artificial intelligence')) return 'ml-ai';
    if (titleLower.includes('iot') || titleLower.includes('embedded')) return 'iot';
    return 'sde';
  }

  isRemoteJob(location, title) {
    const text = `${location || ''} ${title || ''}`.toLowerCase();
    return text.includes('remote') || text.includes('work from home') || text.includes('wfh');
  }

  normalizeSalary(salary) {
    if (!salary) return undefined;
    if (typeof salary === 'object') {
      if (!salary.min && !salary.max) return undefined;
      return { ...salary, raw: salary.raw || undefined };
    }

    // Preserve the publisher's wording and only derive values when the unit is
    // unambiguous. This prevents stipends from being displayed as LPA.
    const raw = String(salary).replace(/\s+/g, ' ').trim();
    const values = raw.match(/\d+(?:[,.]\d+)?/g)?.map(value => Number(value.replace(/,/g, ''))) || [];
    if (!values.length) return undefined;

    const lower = raw.toLowerCase();
    const isLakh = /\blpa\b|lakhs?\b/.test(lower);
    const isMonthly = /\/\s*(month|mo)\b|per\s*month|monthly/.test(lower);
    const isStipend = /stipend/.test(lower);
    const multiplier = isLakh ? 100000 : 1;
    const min = Math.round(values[0] * multiplier);
    const max = Math.round((values[1] || values[0]) * multiplier);

    return {
      min,
      max,
      currency: /\$|usd|dollars?/.test(lower) ? 'USD' : 'INR',
      period: isStipend ? 'stipend' : (isMonthly ? 'monthly' : 'yearly'),
      raw
    };
  }

  // Extract only eligibility that is explicitly stated near qualification words.
  // This deliberately prefers an empty value over misleading every candidate.
  extractEligibility(text = '') {
    const source = String(text).replace(/\s+/g, ' ').trim();
    if (!source) return { branches: [], graduationYears: [], batch: [] };

    const eligibilityContext = source
      .split(/[.!?;|\n]+/)
      .filter(part => /eligib|qualif|degree|branch|discipline|graduate|graduat|pass\s*out|batch|cgpa|gpa|backlog|b\.?\s*(?:tech|e)|m\.?\s*tech|bachelor|master/i.test(part))
      .join(' ');

    const context = eligibilityContext || '';
    const branches = [];
    const branchPatterns = [
      ['CSE', /\b(?:cse|computer science(?:\s+(?:and|&)\s+engineering)?)\b/i],
      ['IT', /\binformation technology\b/i],
      ['ECE', /\b(?:ece|electronics\s+(?:and|&)\s+communication)\b/i],
      ['EEE', /\b(?:eee|electrical\s+(?:and|&)\s+electronics)\b/i],
      ['ME', /\b(?:mechanical(?:\s+engineering)?|mech)\b/i],
      ['CE', /\b(?:civil(?:\s+engineering)?|ce)\b/i]
    ];

    if (/\b(?:all|any)\s+(?:engineering\s+)?(?:branches|branch|disciplines?)\b/i.test(context)) {
      branches.push('All');
    } else {
      branchPatterns.forEach(([name, pattern]) => {
        if (pattern.test(context)) branches.push(name);
      });
      // Keep the short acronym case-sensitive so ordinary prose containing the
      // pronoun "it" is never interpreted as the Information Technology branch.
      if (/\bIT\b/.test(context)) branches.push('IT');
      if (/\b(?:bca|mca|bsc|b\.sc|msc|m\.sc)\b/i.test(context)) branches.push('Other');
    }

    const graduationYears = [];
    // Plausible window moves with the current date rather than being pinned
    // to a fixed calendar range, so extraction never silently expires.
    const currentYear = new Date().getFullYear();
    const minYear = currentYear - 5;
    const maxYear = currentYear + 6;
    const yearExpressions = context.match(/(?:batch|graduat(?:e|ing|ion)?|pass\s*out|class\s+of)[^.!?;]{0,50}/gi) || [];
    yearExpressions.forEach(expression => {
      (expression.match(/\b\d{4}\b/g) || []).forEach(year => {
        const number = Number(year);
        if (number >= minYear && number <= maxYear) graduationYears.push(number);
      });
    });

    const cgpaMatch = context.match(/(?:minimum|min\.?|at\s+least)?\s*(\d(?:\.\d{1,2})?)\s*(?:\/\s*10\s*)?(?:cgpa|gpa)\b/i)
      || context.match(/(?:cgpa|gpa)\s*(?:of|>=?|minimum|min\.?)?\s*(\d(?:\.\d{1,2})?)/i);
    const backlogMatch = context.match(/(?:maximum|max\.?|up\s+to)\s*(\d+)\s*(?:active\s+)?backlogs?\b/i)
      || (/\bno\s+(?:active\s+)?backlogs?\b/i.test(context) ? [null, '0'] : null);

    return {
      branches: [...new Set(branches)],
      graduationYears: [...new Set(graduationYears)].sort(),
      minCGPA: cgpaMatch ? Number(cgpaMatch[1]) : undefined,
      maxBacklogs: backlogMatch ? Number(backlogMatch[1]) : undefined,
      batch: [],
      disclosedFields: [
        branches.length && 'branches',
        graduationYears.length && 'graduationYears',
        cgpaMatch && 'minCGPA',
        backlogMatch && 'maxBacklogs'
      ].filter(Boolean)
    };
  }

  normalizeEligibility(eligibility, sourceText = '') {
    const extracted = this.extractEligibility(sourceText);
    const supplied = eligibility && typeof eligibility === 'object' ? eligibility : {};
    const finiteOrUndefined = value => {
      const number = typeof value === 'string' && value.trim() ? Number(value) : value;
      return Number.isFinite(number) ? number : undefined;
    };

    return {
      branches: Array.isArray(supplied.branches) && supplied.branches.length
        ? [...new Set(supplied.branches)] : extracted.branches,
      graduationYears: Array.isArray(supplied.graduationYears) && supplied.graduationYears.length
        ? [...new Set(supplied.graduationYears.map(Number).filter(Number.isFinite))] : extracted.graduationYears,
      minCGPA: finiteOrUndefined(supplied.minCGPA) ?? extracted.minCGPA,
      maxBacklogs: finiteOrUndefined(supplied.maxBacklogs) ?? extracted.maxBacklogs,
      batch: Array.isArray(supplied.batch) && supplied.batch.length ? supplied.batch : extracted.batch,
      disclosedFields: Array.isArray(supplied.disclosedFields)
        ? supplied.disclosedFields
        : [
            ...(Array.isArray(supplied.branches) && supplied.branches.length ? ['branches'] : []),
            ...(Array.isArray(supplied.graduationYears) && supplied.graduationYears.length ? ['graduationYears'] : []),
            ...(finiteOrUndefined(supplied.minCGPA) !== undefined ? ['minCGPA'] : []),
            ...(finiteOrUndefined(supplied.maxBacklogs) !== undefined ? ['maxBacklogs'] : []),
            ...(Array.isArray(supplied.batch) && supplied.batch.length ? ['batch'] : []),
            ...extracted.disclosedFields
          ].filter((field, index, fields) => fields.indexOf(field) === index)
    };
  }

  normalizeSkills(skills) {
    if (!Array.isArray(skills)) return [];
    return skills.map(skill => {
      if (typeof skill === 'string') return { name: skill, required: false };
      return skill;
    });
  }

  generateLogoUrl(company) {
    if (!company) return '';
    // Use Clearbit Logo API
    const domain = company.toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);
    return `https://logo.clearbit.com/${domain}.com`;
  }

  // Rate limiting helper
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Abstract method - must be implemented by subclasses
  async scrape(options = {}) {
    throw new Error('scrape() method must be implemented by subclass');
  }
}

module.exports = BaseScraper;
