import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { jobAPI, authAPI, scraperAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { formatCompensation, hasCompensation } from '../utils/jobFormat';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  MapPinIcon,
  CurrencyRupeeIcon,
  CalendarDaysIcon,
  BookmarkIcon,
  BriefcaseIcon,
  ArrowTopRightOnSquareIcon,
  StarIcon,
  ClockIcon,
  EnvelopeIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

const Jobs = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    type: searchParams.get('type') || '',
    category: searchParams.get('category') || '',
    source: searchParams.get('source') || '',
    isRemote: searchParams.get('remote') === 'true',
    sortBy: 'createdAt',
    page: 1
  });
  const [showFilters, setShowFilters] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [enrichingEmails, setEnrichingEmails] = useState(false);
  const [sources, setSources] = useState([]);
  const [sourceCounts, setSourceCounts] = useState([]);

  useEffect(() => {
    fetchJobs();
  }, [filters]);

  useEffect(() => {
    const fetchSourceStatus = async () => {
      try {
        const [scrapersResponse, statsResponse] = await Promise.all([
          scraperAPI.getScrapers(),
          scraperAPI.getStats()
        ]);
        setSources(scrapersResponse.data.data.scrapers || []);
        setSourceCounts(statsResponse.data.data.bySource || []);
      } catch (err) {
        // The job feed remains usable if scraper status is temporarily unavailable.
        console.warn('Unable to load job source status:', err);
      }
    };
    fetchSourceStatus();
  }, []);

  // Ask the backend to scrape fresh real jobs, then poll until they arrive
  const handleFetchLatestJobs = async () => {
    setScraping(true);
    try {
      const response = await scraperAPI.runAll();
      const selectedSources = response.data.sources || [];
      toast.success(`Fetching jobs from ${selectedSources.length} live sources — new listings will appear shortly.`, { duration: 5000 });
      let attempts = 0;
      const poll = setInterval(() => {
        attempts += 1;
        fetchJobs();
        if (attempts >= 6) {
          clearInterval(poll);
          setScraping(false);
        }
      }, 20000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start job scraping');
      setScraping(false);
    }
  };

  const handleFindContactEmails = async () => {
    setEnrichingEmails(true);
    try {
      await scraperAPI.enrichEmails({ limit: 150 });
      toast.success('Finding public emails for scraped jobs — HR, recruiters, CEO, CTO, managers and other contacts will appear shortly.', { duration: 6000 });
      let attempts = 0;
      const poll = setInterval(() => {
        attempts += 1;
        fetchJobs();
        if (attempts >= 6) {
          clearInterval(poll);
          setEnrichingEmails(false);
        }
      }, 20000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start contact/email discovery');
      setEnrichingEmails(false);
    }
  };

  const getContactCount = (job) => {
    const all = [
      ...(job.contactEmails || []).map(contact => contact.email),
      job.applicationEmail
    ].filter(Boolean);
    return new Set(all).size;
  };

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const response = await jobAPI.getAll(filters);
      setJobs(response.data.data);
      setPagination(response.data.pagination);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJob = async (jobId) => {
    try {
      await authAPI.saveJob(jobId);
      setJobs(prev => prev.map(job => 
        job._id === jobId ? { ...job, isSaved: !job.isSaved } : job
      ));
      toast.success('Job saved!');
    } catch (err) {
      toast.error('Failed to save job');
    }
  };

  const handleApply = async (job) => {
    let newWindow = null;
    if (job.applicationLink) {
      newWindow = window.open('about:blank', '_blank');
    }
    try {
      await authAPI.applyJob(job._id);
      setJobs(prev => prev.map(j => 
        j._id === job._id ? { ...j, isApplied: true } : j
      ));
      toast.success('Applied successfully! 🎉');
      if (job.applicationLink && newWindow) {
        newWindow.location.href = job.applicationLink;
      } else if (newWindow) {
        newWindow.close();
      }
    } catch (err) {
      if (newWindow) newWindow.close();
      toast.error(err.response?.data?.error || 'Failed to apply');
    }
  };

  const jobTypes = [
    { value: '', label: 'All Types' },
    { value: 'full-time', label: 'Full Time' },
    { value: 'internship', label: 'Internship' },
    { value: 'remote', label: 'Remote' },
    { value: 'contract', label: 'Contract' },
    { value: 'government', label: 'Government' }
  ];

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'sde', label: 'SDE' },
    { value: 'data-science', label: 'Data Science' },
    { value: 'web-dev', label: 'Web Dev' },
    { value: 'ml-ai', label: 'ML/AI' },
    { value: 'cybersecurity', label: 'Cybersecurity' },
    { value: 'mobile-dev', label: 'Mobile Dev' }
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Find Jobs</h1>
          <p className="text-gray-600 mt-1">
            Discover opportunities matched to your profile by AI
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleFindContactEmails}
            disabled={enrichingEmails}
            className="btn-secondary flex items-center disabled:opacity-60"
          >
            <EnvelopeIcon className={`h-5 w-5 mr-2 ${enrichingEmails ? 'animate-pulse' : ''}`} />
            {enrichingEmails ? 'Finding Emails…' : 'Find Emails'}
          </button>
          <button
            onClick={handleFetchLatestJobs}
            disabled={scraping}
            className="btn-primary flex items-center disabled:opacity-60"
          >
            <ArrowPathIcon className={`h-5 w-5 mr-2 ${scraping ? 'animate-spin' : ''}`} />
            {scraping ? 'Fetching…' : 'Fetch Latest Jobs'}
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search jobs, companies, skills..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex gap-3">
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              {jobTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>

            <select
              aria-label="Job source"
              value={filters.source}
              onChange={(e) => setFilters({ ...filters, source: e.target.value, page: 1 })}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 max-w-40"
            >
              <option value="">All sources</option>
              {sources.filter(source => source.enabled).map(source => (
                <option key={source.name} value={source.name}>{source.name}</option>
              ))}
            </select>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>
          </div>
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 md:grid-cols-4 gap-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.isRemote}
                onChange={(e) => setFilters({ ...filters, isRemote: e.target.checked, page: 1 })}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="ml-2 text-sm text-gray-700">Remote Only</span>
            </label>
            
            <select
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value, page: 1 })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="createdAt">Latest First</option>
              <option value="matchScore">Best Match</option>
              <option value="applicationDeadline">Deadline Soon</option>
            </select>
          </div>
        )}
      </div>

      {/* Source coverage: makes it clear which live portals are contributing jobs. */}
      {sources.length > 0 && (
        <div className="mb-6 rounded-xl border border-gray-100 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-semibold text-gray-900">Live job sources</h2>
              <p className="text-sm text-gray-500">Jobs are collected from portals and company career pages, not LinkedIn alone.</p>
            </div>
            <span className="text-xs text-gray-500">Select a source above to filter results</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sources.filter(source => source.enabled).map(source => {
              const count = sourceCounts.find(item => item._id === source.name)?.count || 0;
              return (
                <button
                  key={source.name}
                  onClick={() => setFilters({ ...filters, source: filters.source === source.name ? '' : source.name, page: 1 })}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                    filters.source === source.name
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 text-gray-700 hover:border-indigo-300 hover:bg-gray-50'
                  }`}
                >
                  {source.name} <span className="ml-1 text-xs opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
          {sourceCounts.length === 0 && (
            <p className="mt-3 text-xs text-amber-700">No portal jobs have been stored yet. Use “Fetch Latest Jobs” to start all enabled sources.</p>
          )}
        </div>
      )}

      {/* Recommended Section */}
      {user && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 mb-6 border border-indigo-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">🤖 AI Recommended for You</h3>
              <p className="text-sm text-gray-600">
                Based on your skills: {user.skills?.slice(0, 3).join(', ')}
              </p>
            </div>
            <Link
              to="/jobs?recommended=true"
              className="btn-primary text-sm px-4 py-2"
            >
              View Recommendations
            </Link>
          </div>
        </div>
      )}

      {/* Jobs List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="bg-white rounded-xl p-6 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
                  <div className="flex gap-2">
                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                </div>
                <div className="h-10 bg-gray-200 rounded w-24"></div>
              </div>
            </div>
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center">
                      {job.companyLogo && (
                        <img
                          src={job.companyLogo}
                          alt={job.company}
                          className="w-10 h-10 rounded-lg mr-3 object-contain"
                          onError={(e) => e.target.style.display = 'none'}
                        />
                      )}
                      <div>
                        <Link
                          to={`/jobs/${job._id}`}
                          className="text-lg font-semibold text-gray-900 hover:text-indigo-600"
                        >
                          {job.title}
                        </Link>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-gray-600">{job.company}</p>
                          {job.source?.platform && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{job.source.platform}</span>}
                          {getContactCount(job) > 0 && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                              {getContactCount(job)} contact{getContactCount(job) > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <span className="badge badge-info">{job.type}</span>
                      <span className="flex items-center text-sm text-gray-500">
                        <MapPinIcon className="h-4 w-4 mr-1" />
                        {job.location || 'Not specified'}
                      </span>
                      {hasCompensation(job.salary) && (
                        <span className="flex items-center text-sm text-gray-500">
                          <CurrencyRupeeIcon className="h-4 w-4 mr-1" />
                          {formatCompensation(job.salary)}
                        </span>
                      )}
                      {job.applicationDeadline && (
                        <span className="flex items-center text-sm text-gray-500">
                          <CalendarDaysIcon className="h-4 w-4 mr-1" />
                          Deadline: {new Date(job.applicationDeadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {/* Skills */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {job.skills?.slice(0, 5).map((skill, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                        >
                          {skill.name}
                        </span>
                      ))}
                      {job.skills?.length > 5 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded text-xs">
                          +{job.skills.length - 5} more
                        </span>
                      )}
                    </div>

                    {/* About the Job / Description excerpt */}
                    <div className="mt-3">
                      <p className="text-xs font-medium text-gray-500 mb-1">About the job</p>
                      <div className="text-sm text-gray-600 line-clamp-2">
                        {((job.shortDescription || job.description || '').trim().length > 15)
                          ? ((job.shortDescription || job.description).length > 160 
                              ? (job.shortDescription || job.description).substring(0, 160) + '...' 
                              : (job.shortDescription || job.description))
                          : `${job.title} role at ${job.company} — ${job.type} position${job.location ? ` in ${job.location}` : ''}.`}
                      </div>
                    </div>

                    {/* Match Score */}
                    {job.matchScore !== undefined && (
                      <div className="mt-3 flex items-center">
                        <div className="flex items-center">
                          <StarIcon className="h-4 w-4 text-yellow-500 mr-1" />
                          <span className="text-sm font-medium text-gray-700">
                            {job.matchScore}% Match
                          </span>
                        </div>
                        <div className="ml-3 w-32 bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              job.matchScore >= 80 ? 'bg-green-500' :
                              job.matchScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${job.matchScore}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-end gap-2 ml-4">
                    <button
                      onClick={() => handleSaveJob(job._id)}
                      className={`p-2 rounded-lg transition-colors ${
                        job.isSaved
                          ? 'bg-indigo-100 text-indigo-600'
                          : 'bg-gray-100 text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      <BookmarkIcon className="h-5 w-5" />
                    </button>

                    {job.isApplied ? (
                      <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium">✓ Applied</span>
                    ) : (
                      <button onClick={() => handleApply(job)} className="btn-primary text-sm px-4 py-2">Apply Now</button>
                    )}
                    {getContactCount(job) > 0 && (
                      <Link to={`/email?jobId=${job._id}`} className="flex items-center text-sm text-purple-600 hover:text-purple-800">
                        <EnvelopeIcon className="h-4 w-4 mr-1" /> Email Contacts
                      </Link>
                    )}

                    <Link
                      to={`/jobs/${job._id}`}
                      className="text-sm text-indigo-600 hover:text-indigo-700"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setFilters({ ...filters, page })}
                  className={`px-4 py-2 rounded-lg ${
                    filters.page === page
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-12 text-center">
          <BriefcaseIcon className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No jobs found</h3>
          <p className="text-gray-500">Try adjusting your filters or search terms</p>
        </div>
      )}
    </div>
  );
};

export default Jobs;
