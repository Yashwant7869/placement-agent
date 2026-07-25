import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jobAPI, authAPI, resumeAPI } from '../services/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { formatCompensation, hasCompensation } from '../utils/jobFormat';
import {
  MapPinIcon,
  CurrencyRupeeIcon,
  CalendarDaysIcon,
  BookmarkIcon,
  ArrowTopRightOnSquareIcon,
  ClockIcon,
  AcademicCapIcon,
  StarIcon,
  BriefcaseIcon,
  EnvelopeIcon
} from '@heroicons/react/24/outline';

const JobDetail = () => {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchJob();
  }, [id]);

  const fetchJob = async () => {
    try {
      const response = await jobAPI.getById(id);
      setJob(response.data.data);
    } catch (err) {
      console.error('Error fetching job:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await authAPI.saveJob(id);
      setJob(prev => ({ ...prev, isSaved: !prev.isSaved }));
      toast.success(job.isSaved ? 'Job unsaved' : 'Job saved!');
    } catch (err) {
      toast.error('Failed to save job');
    }
  };

  const handleApply = async () => {
    let newWindow = null;
    if (job.applicationLink) {
      newWindow = window.open('about:blank', '_blank');
    }
    try {
      await authAPI.applyJob(id);
      setJob(prev => ({ ...prev, isApplied: true }));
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <BriefcaseIcon className="h-16 w-16 mx-auto text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Job not found</h2>
        <Link to="/jobs" className="text-indigo-600">← Back to Jobs</Link>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'eligibility', label: 'Eligibility' },
    { id: 'process', label: 'Hiring Process' },
    { id: 'prep', label: 'Interview Prep' }
  ];

  const eligibility = job.eligibility || {};
  const branches = (eligibility.branches || []).includes('All')
    ? 'All branches'
    : (eligibility.branches || []).join(', ');
  // Show every year the source disclosed. Only check that a value parses to
  // an integer — no fixed calendar-year cutoff baked into the UI.
  const graduationYears = (eligibility.graduationYears || [])
    .filter(year => Number.isInteger(Number(year)))
    .join(', ');
  // Older records used zero as a schema default. It did not come from the
  // source, so treat it as undisclosed instead of presenting it as a criterion.
  const minCGPA = Number(eligibility.minCGPA) > 0 ? eligibility.minCGPA : null;
  const hasBacklogCriterion = (eligibility.disclosedFields || []).includes('maxBacklogs')
    && eligibility.maxBacklogs !== undefined
    && eligibility.maxBacklogs !== null;

  const contactEmails = (() => {
    const contacts = (job.contactEmails || []).filter(contact => contact.email);
    if (job.applicationEmail && !contacts.some(contact => contact.email === job.applicationEmail)) {
      contacts.unshift({ email: job.applicationEmail, role: 'Primary application email', confidence: 'high' });
    }
    return contacts;
  })();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Back button */}
      <Link to="/jobs" className="inline-flex items-center text-gray-600 dark:text-dark-300 hover:text-gray-900 dark:hover:text-dark-100 mb-6 transition-colors">
        ← Back to Jobs
      </Link>

      {/* Job Header */}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
          <div className="flex items-start">
            {job.companyLogo && (
              <img
                src={job.companyLogo}
                alt={job.company}
                className="w-16 h-16 rounded-xl mr-4 object-contain"
                onError={(e) => e.target.style.display = 'none'}
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-50">{job.title}</h1>
              <p className="text-xl text-gray-600 dark:text-dark-300 mt-1">{job.company}</p>

              <div className="flex flex-wrap items-center gap-4 mt-4">
                <span className="badge badge-info text-sm">{job.type}</span>
                <span className="flex items-center text-gray-500">
                  <MapPinIcon className="h-5 w-5 mr-1" />
                  {job.location || 'Not specified'}
                </span>
                {hasCompensation(job.salary) && (
                  <span className="flex items-center text-gray-500">
                    <CurrencyRupeeIcon className="h-5 w-5 mr-1" />
                    {formatCompensation(job.salary)}
                  </span>
                )}
                {job.applicationDeadline && (
                  <span className="flex items-center text-gray-500">
                    <CalendarDaysIcon className="h-5 w-5 mr-1" />
                    Deadline: {new Date(job.applicationDeadline).toLocaleDateString()}
                  </span>
                )}
              </div>

              {/* Match Score */}
              {job.matchScore !== undefined && (
                <div className="mt-4 flex items-center">
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    job.matchScore >= 80 ? 'bg-green-100 text-green-700' :
                    job.matchScore >= 60 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    <StarIcon className="h-4 w-4 inline mr-1" />
                    {job.matchScore}% Match
                  </div>
                  {job.missingSkills?.length > 0 && (
                    <span className="ml-3 text-sm text-gray-500">
                      Missing: {job.missingSkills.join(', ')}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              onClick={handleApply}
              disabled={job.isApplied}
              className={`px-6 py-3 rounded-lg font-medium ${
                job.isApplied
                  ? 'bg-green-100 text-green-700'
                  : 'btn-primary'
              }`}
            >
              {job.isApplied ? '✓ Applied' : 'Apply Now'}
            </button>
            <button
              onClick={handleSave}
              className={`px-6 py-3 rounded-lg font-medium border ${
                job.isSaved
                  ? 'bg-indigo-100 text-indigo-700 border-indigo-300'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {job.isSaved ? '★ Saved' : '☆ Save Job'}
            </button>
            {contactEmails.length > 0 && (
              <Link
                to={`/email?jobId=${job._id}`}
                className="flex items-center justify-center px-6 py-3 text-purple-600 hover:text-purple-700"
              >
                <EnvelopeIcon className="h-5 w-5 mr-2" />
                Email Contacts
              </Link>
            )}
            <a
              href={job.applicationLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center px-6 py-3 text-indigo-600 hover:text-indigo-700"
            >
              <ArrowTopRightOnSquareIcon className="h-5 w-5 mr-2" />
              View Source Posting
            </a>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card mb-6">
        <div className="flex border-b border-gray-200 dark:border-dark-700 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                  : 'text-gray-500 dark:text-dark-400 hover:text-gray-700 dark:hover:text-dark-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div>
              <h3 className="text-lg font-semibold mb-4">About the Job / Job Description</h3>
              <div className="prose max-w-none text-gray-700 dark:text-dark-200 whitespace-pre-wrap bg-gray-50 dark:bg-dark-800/50 p-4 rounded-lg border border-gray-100 dark:border-dark-700">
                {job.description && job.description.trim().length > 15 
                  ? job.description 
                  : (job.shortDescription && job.shortDescription.trim().length > 10 
                      ? job.shortDescription 
                      : 'Detailed job description was not extracted from the source. Review the original posting for full details.')}
              </div>

              {/* Additional Job Details */}
              <div className="mt-6">
                <h4 className="font-semibold text-gray-900 mb-3">Job Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-white border border-gray-200 rounded">
                    <span className="text-gray-500">Job Type:</span> <span className="font-medium capitalize">{job.type}</span>
                  </div>
                  <div className="p-3 bg-white border border-gray-200 rounded">
                    <span className="text-gray-500">Category:</span> <span className="font-medium capitalize">{job.category || 'Not specified'}</span>
                  </div>
                  <div className="p-3 bg-white border border-gray-200 rounded">
                    <span className="text-gray-500">Location:</span> <span className="font-medium">{job.location || 'Not specified'}</span>
                  </div>
                  {job.salary && (
                    <div className="p-3 bg-white border border-gray-200 rounded">
                      <span className="text-gray-500">Compensation:</span> <span className="font-medium">{formatCompensation(job.salary)}</span>
                    </div>
                  )}
                  {job.applicationDeadline && (
                    <div className="p-3 bg-white border border-gray-200 rounded">
                      <span className="text-gray-500">Deadline:</span> <span className="font-medium">{new Date(job.applicationDeadline).toLocaleDateString()}</span>
                    </div>
                  )}
                  {job.source?.platform && (
                    <div className="p-3 bg-white border border-gray-200 rounded">
                      <span className="text-gray-500">Source:</span> <span className="font-medium">{job.source.platform}</span>
                    </div>
                  )}
                </div>
              </div>
              {(job.source?.url || job.applicationLink) && (
                <a
                  href={job.source?.url || job.applicationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  View original posting{job.source?.platform ? ` on ${job.source.platform}` : ''}
                  <ArrowTopRightOnSquareIcon className="h-4 w-4 ml-1" />
                </a>
              )}

              {/* Discovered Contacts */}
              {contactEmails.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">Discovered Public Contacts</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {contactEmails.map((contact, index) => (
                      <div key={`${contact.email}-${index}`} className="p-4 border border-purple-100 bg-purple-50 rounded-lg">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900">{contact.name || contact.role || 'Contact'}</p>
                            <a href={`mailto:${contact.email}`} className="text-sm text-purple-700 hover:text-purple-900 break-all">
                              {contact.email}
                            </a>
                            <p className="text-xs text-gray-500 mt-1">
                              {[contact.role, contact.department, contact.confidence && `${contact.confidence} confidence`].filter(Boolean).join(' • ')}
                            </p>
                          </div>
                          <EnvelopeIcon className="h-5 w-5 text-purple-500 flex-shrink-0" />
                        </div>
                      </div>
                    ))}
                  </div>
                  {job.contactDiscovery?.lastRun && (
                    <p className="text-xs text-gray-500 mt-2">
                      Last checked: {new Date(job.contactDiscovery.lastRun).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              {/* Skills */}
              <div className="mt-8">
                <h3 className="text-lg font-semibold mb-4">Required Skills</h3>
                <div className="flex flex-wrap gap-3">
                  {job.skills?.map((skill, index) => {
                    const hasSkill = job.missingSkills?.indexOf(skill.name) === -1;
                    return (
                      <span
                        key={index}
                        className={`px-4 py-2 rounded-full text-sm font-medium ${
                          hasSkill
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {skill.name}
                        {skill.required && <span className="ml-1 text-xs">(Required)</span>}
                      </span>
                    );
                  })}
                  {(!job.skills || job.skills.length === 0) && (
                    <span className="text-sm text-gray-500">Skills not specified in the posting</span>
                  )}
                </div>
              </div>

              {/* Similar Jobs */}
              {job.similarJobs?.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">Similar Jobs</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {job.similarJobs.map(similar => (
                      <Link
                        key={similar._id}
                        to={`/jobs/${similar._id}`}
                        className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors"
                      >
                        <p className="font-medium text-gray-900">{similar.title}</p>
                        <p className="text-sm text-gray-500">{similar.company} • {similar.type}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Eligibility Tab */}
          {activeTab === 'eligibility' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Eligibility Criteria</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Branches</p>
                    <p className="font-medium">
                      {branches || 'Not specified in the posting'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Graduation Year</p>
                    <p className="font-medium">
                      {graduationYears || 'Not specified in the posting'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Minimum CGPA</p>
                    <p className="font-medium">{minCGPA ?? 'Not specified in the posting'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Maximum Backlogs</p>
                    <p className="font-medium">
                      {hasBacklogCriterion ? eligibility.maxBacklogs : 'Not specified in the posting'}
                    </p>
                  </div>
                  {(eligibility.batch || []).length > 0 && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Batch</p>
                      <p className="font-medium">{eligibility.batch.join(', ')}</p>
                    </div>
                  )}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Job Type</p>
                    <p className="font-medium capitalize">{job.type}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Process Tab */}
          {activeTab === 'process' && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Hiring Process</h3>
              {job.process?.steps?.length > 0 ? (
                <div className="space-y-4">
                  {job.process.steps.map((step, index) => (
                    <div key={index} className="flex items-start">
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                        <span className="text-indigo-600 font-medium">{index + 1}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{step.name}</p>
                        <p className="text-sm text-gray-500">{step.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Hiring process details not available</p>
              )}

              {job.process?.oaPattern && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">OA Pattern</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Sections</p>
                      <p className="font-medium">{job.process.oaPattern.sections?.join(', ')}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Duration</p>
                      <p className="font-medium">{job.process.oaPattern.duration}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Difficulty</p>
                      <p className="font-medium">{job.process.oaPattern.difficulty}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Platform</p>
                      <p className="font-medium">{job.process.oaPattern.platform}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interview Prep Tab */}
          {activeTab === 'prep' && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Interview Preparation</h3>
              
              {job.interview?.questions?.length > 0 && (
                <div className="mb-8">
                  <h4 className="font-medium text-gray-900 mb-3">Common Questions</h4>
                  <div className="space-y-3">
                    {job.interview.questions.map((q, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg">
                        <p className="font-medium text-gray-900">{q.question}</p>
                        <div className="flex gap-2 mt-2">
                          <span className="badge badge-info">{q.type}</span>
                          <span className={`badge ${
                            q.difficulty === 'easy' ? 'badge-success' :
                            q.difficulty === 'medium' ? 'badge-warning' : 'badge-danger'
                          }`}>
                            {q.difficulty}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Link
                to={`/interview?company=${job.company}&jobId=${job._id}`}
                className="btn-primary inline-flex items-center"
              >
                <AcademicCapIcon className="h-5 w-5 mr-2" />
                Full Interview Prep
              </Link>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default JobDetail;
