/**
 * Contact Finder Service
 *
 * Finds public recruiting/company contacts for scraped jobs. It first extracts
 * every email present in the job post text/full job page, then (when required)
 * scans public company pages such as contact, careers, team and leadership.
 *
 * The service never fabricates guessed emails. It only stores addresses found
 * in public text, mailto links, or public company metadata pages.
 */

const axios = require('axios');
const cheerio = require('cheerio');

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const DEFAULT_TIMEOUT = Number(process.env.CONTACT_FINDER_TIMEOUT_MS || 10000);
const DEFAULT_MAX_PAGES = Number(process.env.CONTACT_FINDER_MAX_PAGES || 8);
const DEFAULT_JOB_PAGE_LIMIT = Number(process.env.CONTACT_FINDER_JOB_PAGES || 2);
const CACHE_TTL_MS = Number(process.env.CONTACT_FINDER_CACHE_TTL_MS || 12 * 60 * 60 * 1000);

const IGNORED_DOMAINS = [
  'example.com',
  'example.org',
  'example.net',
  'domain.com',
  'email.com',
  'yourcompany.com',
  'yourdomain.com',
  'sentry.io',
  'wixpress.com'
];

const IGNORED_LOCAL_PARTS = [
  'noreply',
  'no-reply',
  'do-not-reply',
  'donotreply',
  'mailer-daemon',
  'postmaster',
  'bounce',
  'bounces',
  'example',
  'test'
];

const NON_EMAIL_TLDS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'css', 'js', 'ico'];

const JOB_BOARD_HOSTS = [
  'linkedin.com',
  'naukri.com',
  'internshala.com',
  'indeed.com',
  'google.com',
  'wellfound.com',
  'angel.co',
  'unstop.com',
  'geeksforgeeks.org',
  'practice.geeksforgeeks.org',
  'monster.com',
  'glassdoor.com',
  'foundit.in',
  'timesjobs.com'
];

const ATS_HOSTS = [
  'greenhouse.io',
  'lever.co',
  'myworkdayjobs.com',
  'workdayjobs.com',
  'ashbyhq.com',
  'smartrecruiters.com',
  'icims.com',
  'bamboohr.com',
  'jobvite.com',
  'recruitee.com',
  'freshteam.com',
  'oraclecloud.com',
  'successfactors.com',
  'tal.net'
];

const ROLE_PRIORITY = {
  'Hiring / HR': 100,
  'Talent Acquisition / Recruiter': 98,
  'Careers': 95,
  'Hiring Manager': 90,
  'Manager / Lead': 75,
  'CTO / Founder': 70,
  'CTO': 68,
  'CEO / Founder': 65,
  'CEO': 63,
  'Leadership': 60,
  'General Contact': 45,
  'Support': 35,
  'Sales': 30,
  'Legal / Privacy': 15,
  'Unknown': 10
};

class ContactFinder {
  constructor() {
    this.cache = new Map();
  }

  /**
   * Enrich a normalized or raw job object with contactEmails[].
   */
  async enrichJobData(jobData = {}, options = {}) {
    if (process.env.CONTACT_FINDER_ENABLED === 'false') {
      return jobData;
    }

    const sourcesScanned = new Set();
    const contacts = [];
    let discoveryError = '';

    try {
      this.collectExistingContacts(jobData, contacts);

      // 1) Extract all emails already present in the scraped post fields.
      const postText = [
        jobData.applicationEmail,
        jobData.description,
        jobData.shortDescription,
        jobData.rawText,
        jobData.company,
        jobData.title
      ].filter(Boolean).join('\n');

      this.collectContactsFromText(postText, {
        contacts,
        sourceUrl: this.firstUrl(jobData.sourceUrl, jobData.source?.url, jobData.applicationLink),
        sourceType: 'job-post',
        discoveredBy: 'job-post'
      });

      // 2) Fetch the full job post/application page. Scraped snippets often do
      // not include the email that appears on the full posting.
      const jobPageUrls = this.unique([
        jobData.applicationLink,
        jobData.sourceUrl,
        jobData.source?.url
      ]).filter(url => this.isHttpUrl(url)).slice(0, options.jobPageLimit || DEFAULT_JOB_PAGE_LIMIT);

      for (const url of jobPageUrls) {
        try {
          const page = await this.fetchPage(url);
          if (!page) continue;
          sourcesScanned.add(page.finalUrl || url);
          this.collectContactsFromHtml(page.html, {
            contacts,
            sourceUrl: page.finalUrl || url,
            sourceType: 'job-post',
            discoveredBy: 'job-post'
          });
        } catch (err) {
          discoveryError = discoveryError || err.message;
        }
      }

      // 3) If we can resolve the official company domain, scan public company
      // contact/careers/team pages for HR, leadership, managers, etc.
      const domain = await this.resolveCompanyDomain(jobData, contacts);
      if (domain) {
        const cached = this.getCachedDomain(domain);
        if (cached) {
          cached.contacts.forEach(contact => contacts.push({ ...contact }));
          cached.sourcesScanned.forEach(source => sourcesScanned.add(source));
        } else {
          const domainResult = await this.scanCompanyDomain(domain, jobData, options);
          domainResult.contacts.forEach(contact => contacts.push(contact));
          domainResult.sourcesScanned.forEach(source => sourcesScanned.add(source));
          if (domainResult.error) discoveryError = discoveryError || domainResult.error;
          this.setCachedDomain(domain, domainResult);
        }
      }

      const mergedContacts = this.dedupeContacts(contacts)
        .sort((a, b) => this.scoreContact(b, jobData.applicationEmail) - this.scoreContact(a, jobData.applicationEmail));

      const primary = this.pickPrimaryContact(mergedContacts, jobData.applicationEmail);

      return {
        ...jobData,
        companyWebsite: jobData.companyWebsite || (domain ? `https://${domain}` : ''),
        applicationEmail: this.cleanEmail(jobData.applicationEmail) || primary?.email || '',
        contactEmails: mergedContacts,
        contactDiscovery: {
          lastRun: new Date(),
          status: mergedContacts.length > 0 ? 'found' : 'not_found',
          domain: domain || '',
          sourcesScanned: Array.from(sourcesScanned).slice(0, 50),
          emailsFound: mergedContacts.length,
          error: discoveryError
        }
      };
    } catch (err) {
      return {
        ...jobData,
        contactEmails: this.dedupeContacts(contacts),
        contactDiscovery: {
          lastRun: new Date(),
          status: contacts.length > 0 ? 'found' : 'error',
          domain: '',
          sourcesScanned: Array.from(sourcesScanned).slice(0, 50),
          emailsFound: contacts.length,
          error: err.message
        }
      };
    }
  }

  collectExistingContacts(jobData, contacts) {
    const existing = Array.isArray(jobData.contactEmails) ? jobData.contactEmails : [];
    existing.forEach(contact => {
      const email = this.cleanEmail(contact.email || contact);
      if (!email) return;
      contacts.push({
        email,
        name: contact.name || this.inferName(email, ''),
        role: contact.role || this.inferRole(email, '').role,
        department: contact.department || this.inferRole(email, '').department,
        sourceUrl: contact.sourceUrl || '',
        sourceType: contact.sourceType || 'manual',
        confidence: contact.confidence || 'medium',
        discoveredBy: contact.discoveredBy || 'existing',
        discoveredAt: contact.discoveredAt || new Date()
      });
    });

    const appEmail = this.cleanEmail(jobData.applicationEmail);
    if (appEmail) {
      const roleInfo = this.inferRole(appEmail, 'application recruiter hiring careers job post');
      contacts.push({
        email: appEmail,
        name: this.inferName(appEmail, ''),
        role: roleInfo.role,
        department: roleInfo.department,
        sourceUrl: this.firstUrl(jobData.sourceUrl, jobData.source?.url, jobData.applicationLink),
        sourceType: 'job-post',
        confidence: 'high',
        discoveredBy: 'applicationEmail',
        discoveredAt: new Date()
      });
    }
  }

  async scanCompanyDomain(domain, jobData = {}, options = {}) {
    const contacts = [];
    const sourcesScanned = new Set();
    let error = '';

    const maxPages = options.maxPages || DEFAULT_MAX_PAGES;
    const candidateUrls = this.buildCandidateUrls(domain);
    const queued = [...candidateUrls];
    const seen = new Set();

    while (queued.length && sourcesScanned.size < maxPages) {
      const url = queued.shift();
      const key = this.normalizeUrl(url);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      try {
        const page = await this.fetchPage(url);
        if (!page) continue;

        const finalUrl = page.finalUrl || url;
        sourcesScanned.add(finalUrl);
        this.collectContactsFromHtml(page.html, {
          contacts,
          sourceUrl: finalUrl,
          sourceType: 'company-site',
          discoveredBy: 'company-site'
        });

        // From the home page, add obvious contact/team/career links found in nav/footer.
        if (sourcesScanned.size <= 2) {
          const moreLinks = this.extractUsefulLinks(page.html, finalUrl, domain);
          moreLinks.forEach(link => {
            if (!seen.has(this.normalizeUrl(link)) && queued.length < maxPages * 3) queued.push(link);
          });
        }
      } catch (err) {
        error = error || err.message;
      }
    }

    return {
      contacts: this.dedupeContacts(contacts),
      sourcesScanned: Array.from(sourcesScanned),
      error
    };
  }

  buildCandidateUrls(domain) {
    const host = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
    const bases = [`https://${host}`, `https://www.${host}`];
    const paths = [
      '/',
      '/contact',
      '/contact-us',
      '/careers',
      '/jobs',
      '/join-us',
      '/about',
      '/about-us',
      '/team',
      '/leadership',
      '/people',
      '/company',
      '/recruitment'
    ];

    const urls = [];
    for (const base of bases) {
      for (const path of paths) {
        urls.push(`${base}${path}`);
      }
    }
    return this.unique(urls);
  }

  extractUsefulLinks(html, baseUrl, domain) {
    const $ = cheerio.load(html || '');
    const useful = [];
    const keywords = /contact|career|job|join|team|leadership|people|about|recruit|hiring|talent/i;

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      const text = $(el).text();
      if (!href || !keywords.test(`${href} ${text}`)) return;

      try {
        const url = new URL(href, baseUrl).href;
        const host = new URL(url).hostname.replace(/^www\./, '');
        if (host === domain || host.endsWith(`.${domain}`)) useful.push(url);
      } catch (_) {
        // Ignore bad links.
      }
    });

    return this.unique(useful).slice(0, 12);
  }

  collectContactsFromHtml(html, meta) {
    if (!html) return;
    const $ = cheerio.load(html);

    $('a[href^="mailto:"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const email = this.cleanEmail(decodeURIComponent(href.replace(/^mailto:/i, '').split('?')[0]));
      if (!email) return;
      const context = this.cleanContext($(el).parent().text() || $(el).text() || href);
      this.addContact(email, context, meta);
    });

    const text = $.root().text();
    this.collectContactsFromText(text, meta);
  }

  collectContactsFromText(text, meta) {
    if (!text) return;
    const normalizedText = this.normalizeObfuscatedEmails(String(text));
    const matches = normalizedText.matchAll(EMAIL_REGEX);

    for (const match of matches) {
      const email = this.cleanEmail(match[0]);
      if (!email) continue;
      const index = match.index || 0;
      const context = this.cleanContext(normalizedText.slice(Math.max(0, index - 90), index + 110));
      this.addContact(email, context, meta);
    }
  }

  addContact(email, context, meta = {}) {
    const roleInfo = this.inferRole(email, context);
    const sourceUrl = meta.sourceUrl || '';
    const sourceType = meta.sourceType || 'company-site';

    meta.contacts.push({
      email,
      name: this.inferName(email, context),
      role: roleInfo.role,
      department: roleInfo.department,
      sourceUrl,
      sourceType,
      confidence: this.inferConfidence(email, roleInfo.role, sourceType, sourceUrl),
      discoveredBy: meta.discoveredBy || sourceType,
      discoveredAt: new Date()
    });
  }

  dedupeContacts(contacts = []) {
    const byEmail = new Map();

    contacts.forEach(contact => {
      const email = this.cleanEmail(contact.email || contact);
      if (!email) return;

      const existing = byEmail.get(email);
      const roleInfo = this.inferRole(email, `${contact.role || ''} ${contact.department || ''}`);
      const normalized = {
        email,
        name: contact.name || this.inferName(email, ''),
        role: contact.role || roleInfo.role,
        department: contact.department || roleInfo.department,
        sourceUrl: contact.sourceUrl || '',
        sourceType: contact.sourceType || 'company-site',
        confidence: contact.confidence || 'medium',
        discoveredBy: contact.discoveredBy || contact.sourceType || 'company-site',
        discoveredAt: contact.discoveredAt || new Date()
      };

      if (!existing) {
        byEmail.set(email, normalized);
        return;
      }

      // Merge duplicate data while keeping the best role/confidence/source.
      const currentScore = this.scoreContact(existing);
      const newScore = this.scoreContact(normalized);
      const best = newScore > currentScore ? normalized : existing;
      const other = newScore > currentScore ? existing : normalized;

      byEmail.set(email, {
        ...best,
        name: best.name || other.name,
        role: best.role !== 'Unknown' ? best.role : other.role,
        department: best.department || other.department,
        sourceUrl: this.unique([best.sourceUrl, other.sourceUrl].filter(Boolean)).join(', '),
        sourceType: best.sourceType === 'job-post' || other.sourceType === 'job-post' ? 'job-post' : best.sourceType,
        confidence: this.bestConfidence(best.confidence, other.confidence),
        discoveredBy: this.unique([best.discoveredBy, other.discoveredBy].filter(Boolean)).join(', ')
      });
    });

    return Array.from(byEmail.values());
  }

  inferRole(email, context = '') {
    const rawLocal = email.split('@')[0] || '';
    const local = rawLocal.replace(/[._+-]/g, ' ').toLowerCase();
    const contextLower = String(context || '').toLowerCase();

    // Generic inbox names are the strongest signal and should not be polluted
    // by nearby page text that may mention CEO/CTO/manager elsewhere.
    if (/\b(talent|recruiter|recruitment|recruiting)\b/.test(local)) {
      return { role: 'Talent Acquisition / Recruiter', department: 'HR / Talent' };
    }
    if (/\b(hr|human resources|people|careers?|jobs?|hiring|placement)\b/.test(local)) {
      return { role: 'Hiring / HR', department: 'HR / Talent' };
    }
    if (/\bcto\b|chief technology/.test(local)) {
      return { role: 'CTO', department: 'Leadership / Engineering' };
    }
    if (/\bceo\b|founder/.test(local)) {
      return { role: /founder/.test(local) ? 'CEO / Founder' : 'CEO', department: 'Leadership' };
    }
    if (/\b(manager|lead|head|director|vp)\b/.test(local)) {
      return { role: 'Manager / Lead', department: 'Management' };
    }
    if (/\b(contact|info|hello|admin|office|enquiry|inquiry)\b/.test(local)) {
      return { role: 'General Contact', department: 'General' };
    }
    if (/\b(support|help|service|customer)\b/.test(local)) {
      return { role: 'Support', department: 'Support' };
    }
    if (/\b(sales|business|bd|partnership|partners)\b/.test(local)) {
      return { role: 'Sales', department: 'Sales / Business' };
    }
    if (/\b(legal|privacy|dpo|compliance)\b/.test(local)) {
      return { role: 'Legal / Privacy', department: 'Legal' };
    }

    const emailIndex = contextLower.indexOf(email.toLowerCase());
    const rolePatterns = [
      {
        role: 'CTO',
        founderRole: 'CTO / Founder',
        department: 'Leadership / Engineering',
        pattern: /\b(cto|chief technology officer|chief technical officer|technical founder|head of engineering|vp engineering|engineering head)\b/g
      },
      {
        role: 'CEO',
        founderRole: 'CEO / Founder',
        department: 'Leadership',
        pattern: /\b(ceo|chief executive officer|founder|co founder|co-founder|cofounder|owner|managing director)\b/g
      },
      {
        role: 'Talent Acquisition / Recruiter',
        department: 'HR / Talent',
        pattern: /\b(talent acquisition|recruiter|recruitment|campus hiring|campus recruiter|technical recruiter)\b/g
      },
      {
        role: 'Hiring / HR',
        managerRole: 'Hiring Manager',
        department: 'HR / Talent',
        pattern: /\b(hr|human resources|people ops|people operations|people team|hiring|careers|jobs|placement|recruit)\b/g
      },
      {
        role: 'Manager / Lead',
        department: 'Management',
        pattern: /\b(manager|management|lead|head|director|vp|vice president|principal)\b/g
      },
      {
        role: 'General Contact',
        department: 'General',
        pattern: /\b(contact|info|hello|admin|office|enquiry|inquiry)\b/g
      },
      {
        role: 'Support',
        department: 'Support',
        pattern: /\b(support|help|service|customer)\b/g
      },
      {
        role: 'Sales',
        department: 'Sales / Business',
        pattern: /\b(sales|business|bd|partnership|partners)\b/g
      },
      {
        role: 'Legal / Privacy',
        department: 'Legal',
        pattern: /\b(legal|privacy|dpo|compliance)\b/g
      }
    ];

    let best = null;
    for (const candidate of rolePatterns) {
      candidate.pattern.lastIndex = 0;
      let match;
      while ((match = candidate.pattern.exec(contextLower)) !== null) {
        const distance = emailIndex >= 0 ? Math.abs(match.index - emailIndex) : match.index;
        if (!best || distance < best.distance) {
          best = { ...candidate, distance, index: match.index, matchText: match[0] };
        }
      }
    }

    // Ignore weak role mentions that are far from this email address.
    if (best && best.distance <= 140) {
      const roleIndex = best.index || 0;
      const nearText = emailIndex >= 0
        ? contextLower.slice(Math.max(0, Math.min(roleIndex, emailIndex) - 100), Math.min(contextLower.length, Math.max(roleIndex, emailIndex) + 100))
        : contextLower;
      if (best.founderRole && /founder/.test(nearText)) return { role: best.founderRole, department: best.department };
      if (best.managerRole && /manager/.test(nearText)) return { role: best.managerRole, department: best.department };
      return { role: best.role, department: best.department };
    }

    return { role: 'Unknown', department: '' };
  }

  inferName(email, context = '') {
    const beforeEmail = context.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s*(?:,|-|\||\n|\r)?\s*(?:CEO|CTO|Founder|Recruiter|Manager|HR|Talent)?\s*<?[A-Z0-9._%+-]+@/i);
    if (beforeEmail?.[1] && !/contact|email|mail|write|reach|send|careers|jobs/i.test(beforeEmail[1])) {
      return this.titleCase(beforeEmail[1]);
    }

    const local = (email.split('@')[0] || '').split('+')[0];
    const generic = /^(hr|careers?|jobs?|recruit(er|ment)?|talent|people|contact|info|hello|support|sales|admin|office|privacy|legal|team|help)$/i;
    if (generic.test(local)) return '';

    if (/^[a-z]+[._-][a-z]+$/i.test(local)) {
      return this.titleCase(local.replace(/[._-]/g, ' '));
    }

    return '';
  }

  inferConfidence(email, role, sourceType, sourceUrl = '') {
    const source = `${sourceType} ${sourceUrl}`.toLowerCase();
    if (sourceType === 'job-post') return 'high';
    if (/careers|jobs|hiring|recruit|contact|team|leadership|about/.test(source) && ROLE_PRIORITY[role] >= 60) return 'high';
    if (ROLE_PRIORITY[role] >= 45) return 'medium';
    return 'low';
  }

  pickPrimaryContact(contacts, existingApplicationEmail) {
    const existing = this.cleanEmail(existingApplicationEmail);
    if (existing) return contacts.find(contact => contact.email === existing) || { email: existing };
    return contacts[0] || null;
  }

  scoreContact(contact, existingApplicationEmail = '') {
    const existing = this.cleanEmail(existingApplicationEmail);
    let score = ROLE_PRIORITY[contact.role] || 0;

    if (existing && contact.email === existing) score += 200;
    if (contact.sourceType === 'job-post') score += 50;
    if (contact.confidence === 'high') score += 25;
    if (contact.confidence === 'medium') score += 10;
    if (contact.name) score += 5;

    return score;
  }

  bestConfidence(a, b) {
    const rank = { high: 3, medium: 2, low: 1 };
    return (rank[a] || 0) >= (rank[b] || 0) ? a : b;
  }

  async resolveCompanyDomain(jobData = {}, contacts = []) {
    const fromWebsite = this.domainFromUrl(jobData.companyWebsite);
    if (fromWebsite) return fromWebsite;

    const fromContact = contacts
      .map(contact => this.domainFromEmail(contact.email))
      .find(Boolean);
    if (fromContact) return fromContact;

    const fromLink = [jobData.applicationLink, jobData.sourceUrl, jobData.source?.url]
      .map(url => this.domainFromUrl(url, { skipBoards: true, skipAts: true }))
      .find(Boolean);
    if (fromLink) return fromLink;

    const fromClearbit = await this.lookupDomainWithClearbit(jobData.company);
    if (fromClearbit) return fromClearbit;

    // Last fallback: many scrapers use Clearbit logo URLs. If the scraper had a
    // trusted logo this gives us the domain, but generated logo URLs may be a
    // best-effort guess, so only use it after better options fail.
    const fromLogo = this.domainFromLogo(jobData.companyLogo);
    if (fromLogo) return fromLogo;

    return '';
  }

  async lookupDomainWithClearbit(company) {
    if (!company || process.env.CONTACT_FINDER_CLEARBIT_LOOKUP === 'false') return '';

    try {
      const response = await axios.get('https://autocomplete.clearbit.com/v1/companies/suggest', {
        params: { query: company },
        timeout: 5000,
        headers: { 'Accept': 'application/json' }
      });

      const suggestions = Array.isArray(response.data) ? response.data : [];
      const normalizedCompany = this.normalizeCompanyName(company);
      const best = suggestions.find(item => {
        const name = this.normalizeCompanyName(item.name || '');
        return name === normalizedCompany || name.includes(normalizedCompany) || normalizedCompany.includes(name);
      }) || suggestions[0];

      return best?.domain ? this.cleanDomain(best.domain) : '';
    } catch (_) {
      return '';
    }
  }

  async fetchPage(url) {
    if (!this.isHttpUrl(url)) return null;

    const response = await axios.get(url, {
      timeout: DEFAULT_TIMEOUT,
      maxRedirects: 4,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5',
        'Accept-Language': 'en-US,en;q=0.8'
      },
      validateStatus: status => status >= 200 && status < 400
    });

    const contentType = String(response.headers['content-type'] || '').toLowerCase();
    if (contentType && !/html|text|xml|json/.test(contentType)) return null;

    return {
      html: typeof response.data === 'string' ? response.data : JSON.stringify(response.data),
      finalUrl: response.request?.res?.responseUrl || url
    };
  }

  normalizeObfuscatedEmails(text) {
    return String(text)
      .replace(/([A-Z0-9._%+-]+)\s*(?:\[|\(|\{|\s)at(?:\]|\)|\}|\s)\s*([A-Z0-9.-]+)\s*(?:\[|\(|\{|\s)dot(?:\]|\)|\}|\s)\s*([A-Z]{2,})/gi, '$1@$2.$3')
      .replace(/\s*(\[at\]|\(at\)|\{at\})\s*/gi, '@')
      .replace(/\s*(\[dot\]|\(dot\)|\{dot\})\s*/gi, '.');
  }

  cleanEmail(value) {
    if (!value) return '';
    let email = String(value).trim().toLowerCase();
    email = email.replace(/^mailto:/i, '').split('?')[0].trim();
    email = email.replace(/[>),;:'"\]}]+$/g, '').replace(/^[<({\['"]+/g, '');

    const match = email.match(EMAIL_REGEX);
    if (!match) return '';
    email = match[0].toLowerCase();

    const [local, domain] = email.split('@');
    if (!local || !domain) return '';
    if (local.length > 64 || domain.length > 255) return '';
    if (IGNORED_LOCAL_PARTS.some(ignored => local === ignored || local.startsWith(`${ignored}+`))) return '';
    if (IGNORED_DOMAINS.some(ignored => domain === ignored || domain.endsWith(`.${ignored}`))) return '';

    const tld = domain.split('.').pop();
    if (NON_EMAIL_TLDS.includes(tld)) return '';
    if (/\.{2,}/.test(email)) return '';

    return email;
  }

  domainFromEmail(email) {
    const clean = this.cleanEmail(email);
    if (!clean) return '';
    return this.cleanDomain(clean.split('@')[1]);
  }

  domainFromLogo(logoUrl) {
    if (!logoUrl) return '';
    try {
      const url = new URL(logoUrl);
      if (url.hostname.includes('clearbit.com')) {
        const parts = url.pathname.split('/').filter(Boolean);
        return this.cleanDomain(parts[parts.length - 1]);
      }
    } catch (_) {
      // Ignore invalid logo urls.
    }
    return '';
  }

  domainFromUrl(value, options = {}) {
    if (!value || !this.isHttpUrl(value)) return '';

    try {
      const url = new URL(value);
      const domain = this.cleanDomain(url.hostname);
      if (!domain) return '';
      if (options.skipBoards && this.isKnownHost(domain, JOB_BOARD_HOSTS)) return '';
      if (options.skipAts && this.isKnownHost(domain, ATS_HOSTS)) return '';
      return domain;
    } catch (_) {
      return '';
    }
  }

  cleanDomain(value) {
    if (!value) return '';
    return String(value)
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/^(careers|jobs|job|recruiting|recruitment|talent|join)\./, '')
      .replace(/\/.*$/, '')
      .replace(/[^a-z0-9.-]/g, '')
      .replace(/\.$/, '');
  }

  isKnownHost(domain, knownHosts) {
    return knownHosts.some(host => domain === host || domain.endsWith(`.${host}`));
  }

  isHttpUrl(url) {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }

  normalizeUrl(url) {
    try {
      const parsed = new URL(url);
      parsed.hash = '';
      return parsed.href.replace(/\/$/, '');
    } catch (_) {
      return '';
    }
  }

  normalizeCompanyName(company) {
    return String(company || '')
      .toLowerCase()
      .replace(/\b(private|limited|ltd|inc|corp|corporation|technologies|technology|systems|solutions|pvt|llp|plc|company|co)\b/g, '')
      .replace(/[^a-z0-9]/g, '')
      .trim();
  }

  cleanContext(context) {
    return String(context || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  }

  titleCase(value) {
    return String(value || '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  firstUrl(...urls) {
    return urls.find(url => this.isHttpUrl(url)) || '';
  }

  unique(values) {
    return Array.from(new Set(values.filter(Boolean)));
  }

  getCachedDomain(domain) {
    const cached = this.cache.get(domain);
    if (!cached) return null;
    if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
      this.cache.delete(domain);
      return null;
    }
    return cached;
  }

  setCachedDomain(domain, result) {
    this.cache.set(domain, {
      contacts: result.contacts || [],
      sourcesScanned: result.sourcesScanned || [],
      timestamp: Date.now()
    });
  }
}

module.exports = new ContactFinder();
