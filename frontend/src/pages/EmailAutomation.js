import React, { useState, useEffect } from 'react';
import { emailAPI, jobAPI, scraperAPI } from '../services/api';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import EmptyState from '../components/common/EmptyState';
import {
  EnvelopeIcon,
  PaperAirplaneIcon,
  DocumentDuplicateIcon,
  ClockIcon,
  TrashIcon,
  SparklesIcon,
  PlusIcon
} from '@heroicons/react/24/outline';

const EmailAutomation = () => {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCompose, setShowCompose] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [stats, setStats] = useState({});
  const [jobSearch, setJobSearch] = useState('');
  const [composeData, setComposeData] = useState({
    type: 'application',
    recipientName: '',
    recipientEmail: '',
    jobId: '',
    customMessage: ''
  });

  useEffect(() => {
    fetchEmails();
    fetchStats();
    fetchJobs();
  }, []);

  const getJobContacts = (job) => {
    if (!job) return [];
    const contacts = (job.contactEmails || []).map(contact => ({
      name: contact.name || '',
      role: contact.role || 'Contact',
      email: contact.email,
      confidence: contact.confidence
    })).filter(contact => contact.email);

    if (job.applicationEmail && !contacts.some(contact => contact.email === job.applicationEmail)) {
      contacts.unshift({ email: job.applicationEmail, role: 'Primary application email', confidence: 'high' });
    }

    return contacts;
  };

  const applySelectedJob = (jobId, availableJobs = jobs) => {
    const job = availableJobs.find(j => j._id === jobId);
    const primaryContact = getJobContacts(job)[0];
    setComposeData(prev => ({
      ...prev,
      jobId,
      recipientName: primaryContact?.name || primaryContact?.role || prev.recipientName,
      recipientEmail: primaryContact?.email || ''
    }));
  };

  const fetchJobs = async (searchQuery = '') => {
    try {
      const { data } = await jobAPI.getAll({ limit: 200, search: searchQuery || undefined });
      const available = data.data || [];
      setJobs(available);
      const selected = available.find(job => job._id === searchParams.get('jobId'));
      if (selected) applySelectedJob(selected._id, available);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    }
  };

  // Trigger the backend scrapers to pull fresh real jobs from live sources,
  // then poll a few times so new listings show up without a manual refresh.
  const handleFetchRealJobs = async () => {
    setScraping(true);
    try {
      await scraperAPI.runAll();
      toast.success('Fetching real jobs from live sources — new listings will appear shortly.', { duration: 5000 });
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
    setScraping(true);
    try {
      await scraperAPI.enrichEmails({ limit: 150 });
      toast.success('Finding public contacts for scraped jobs — HR, recruiters, CEO, CTO, managers and more will show up shortly.', { duration: 6000 });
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
      toast.error(err.response?.data?.error || 'Failed to start contact/email discovery');
      setScraping(false);
    }
  };

  const fetchEmails = async () => {
    try {
      const response = await emailAPI.getAll();
      setEmails(response.data.data);
    } catch (err) {
      console.error('Error fetching emails:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await emailAPI.getStats();
      setStats(response.data.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleGenerateDraft = async () => {
    setGenerating(true);
    try {
      await emailAPI.generateDraft(composeData);
      toast.success('Email draft generated! ✉️');
      setShowCompose(false);
      setComposeData({ type: 'application', recipientName: '', recipientEmail: '', jobId: '', customMessage: '' });
      fetchEmails();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate draft');
    } finally {
      setGenerating(false);
    }
  };

  const handleSend = async (emailId) => {
    try {
      await emailAPI.send(emailId);
      toast.success('Email sent! 📧');
      fetchEmails();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send email');
    }
  };

  const handleDelete = async (emailId) => {
    try {
      await emailAPI.delete(emailId);
      fetchEmails();
      toast.success('Email deleted');
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const statusColors = {
    draft: 'bg-gray-100 text-gray-700',
    scheduled: 'bg-yellow-100 text-yellow-700',
    sent: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700'
  };

  const typeIcons = {
    application: '📝',
    'follow-up': '🔄',
    'thank-you': '🙏',
    inquiry: '❓'
  };

  const selectedJob = jobs.find(job => job._id === composeData.jobId);
  const selectedJobContacts = getJobContacts(selectedJob);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">Email Automation</h1>
          <p className="text-gray-600 dark:text-dark-300 mt-1">
            AI-powered email drafts and follow-up management
          </p>
        </div>
        <button
          onClick={() => { setShowCompose(true); fetchJobs(); }}
          className="btn-primary flex items-center whitespace-nowrap"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Generate AI Email
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Drafts', count: stats.byStatus?.find(s => s._id === 'draft')?.count || 0, icon: DocumentDuplicateIcon, color: 'bg-gray-500' },
          { label: 'Sent', count: stats.byStatus?.find(s => s._id === 'sent')?.count || 0, icon: PaperAirplaneIcon, color: 'bg-green-500' },
          { label: 'Scheduled', count: stats.byStatus?.find(s => s._id === 'scheduled')?.count || 0, icon: ClockIcon, color: 'bg-yellow-500' },
          { label: 'Total', count: emails.length, icon: EnvelopeIcon, color: 'bg-indigo-500' }
        ].map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-400">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-dark-50">{stat.count}</p>
                </div>
                <div className={`${stat.color} p-2 rounded-lg`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compose Modal */}
      {showCompose && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-dark-800 rounded-2xl max-w-lg w-full p-6 shadow-xl"
          >
            <div className="flex items-center mb-4">
              <SparklesIcon className="h-6 w-6 text-indigo-600 dark:text-indigo-400 mr-2" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-dark-50">Generate AI Email</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">Email Type</label>
                <select
                  value={composeData.type}
                  onChange={(e) => setComposeData({ ...composeData, type: e.target.value })}
                  className="input-field"
                >
                  <option value="application">Job Application</option>
                  <option value="follow-up">Follow-up</option>
                  <option value="thank-you">Thank You</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Select job to apply for</label>
                  <button
                    type="button"
                    onClick={handleFetchRealJobs}
                    disabled={scraping}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
                  >
                    {scraping ? 'Fetching real jobs…' : '🔄 Fetch real jobs'}
                  </button>
                </div>
                <input
                  type="text"
                  value={jobSearch}
                  onChange={(e) => { setJobSearch(e.target.value); fetchJobs(e.target.value); }}
                  placeholder="Search jobs by title or company..."
                  className="input-field mb-2"
                />
                <select value={composeData.jobId} onChange={(e) => applySelectedJob(e.target.value)} className="input-field">
                  <option value="">Choose a job (optional)</option>
                  {jobs.map(job => {
                    const contacts = getJobContacts(job);
                    return <option key={job._id} value={job._id}>{job.title} — {job.company}{contacts.length ? ` (${contacts.length} contacts)` : ''}</option>;
                  })}
                </select>
                {jobs.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    No jobs yet — click "Fetch real jobs" to pull live listings from Naukri, Internshala, LinkedIn & more.
                  </p>
                )}
                {composeData.jobId && selectedJobContacts.length === 0 && (
                  <div className="text-xs text-amber-600 mt-1">
                    No public contact email found for this job yet — enter one manually or click "Find emails".
                    <button type="button" onClick={handleFindContactEmails} disabled={scraping} className="ml-2 font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50">
                      {scraping ? 'Finding…' : 'Find emails'}
                    </button>
                  </div>
                )}
                {composeData.jobId && selectedJobContacts.length > 0 && (
                  <p className="text-xs text-green-600 mt-1">
                    {selectedJobContacts.length} public contact{selectedJobContacts.length > 1 ? 's' : ''} found for this job/company.
                  </p>
                )}
                {composeData.jobId && <p className="text-xs text-green-600 mt-1">Resume from your active profile version will be attached automatically.</p>}
              </div>

              {selectedJobContacts.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Choose discovered contact</label>
                  <select
                    value={composeData.recipientEmail}
                    onChange={(e) => {
                      const contact = selectedJobContacts.find(c => c.email === e.target.value);
                      setComposeData({
                        ...composeData,
                        recipientEmail: contact?.email || e.target.value,
                        recipientName: contact?.name || contact?.role || composeData.recipientName
                      });
                    }}
                    className="input-field"
                  >
                    {selectedJobContacts.map(contact => (
                      <option key={contact.email} value={contact.email}>
                        {(contact.name || contact.role || 'Contact')} — {contact.email}{contact.confidence ? ` (${contact.confidence})` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Contacts can include HR/recruiters as well as CEO, CTO, managers or general company emails discovered publicly.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Name</label>
                  <input
                    type="text"
                    value={composeData.recipientName}
                    onChange={(e) => setComposeData({ ...composeData, recipientName: e.target.value })}
                    placeholder="Hiring Manager"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Recipient Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={composeData.recipientEmail}
                    onChange={(e) => setComposeData({ ...composeData, recipientEmail: e.target.value })}
                    placeholder="hr@company.com"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Custom Message (Optional)</label>
                <textarea
                  value={composeData.customMessage}
                  onChange={(e) => setComposeData({ ...composeData, customMessage: e.target.value })}
                  placeholder="Add any specific points you want to include..."
                  rows={3}
                  className="input-field"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleGenerateDraft}
                  disabled={generating}
                  className="flex-1 btn-primary flex items-center justify-center"
                >
                  {generating ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <SparklesIcon className="h-5 w-5 mr-2" />
                      Generate
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Email List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-dark-700 rounded w-1/3 mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-dark-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : emails.length > 0 ? (
        <div className="space-y-4">
          {emails.map((email) => (
            <div key={email._id} className="card p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start">
                  <span className="text-2xl mr-3">{typeIcons[email.type] || '📧'}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-dark-50">{email.subject}</h3>
                    <p className="text-sm text-gray-500 dark:text-dark-400">
                      To: {email.to || 'Not specified'} • {email.company || ''}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-dark-300 mt-2 line-clamp-2">
                      {email.body?.substring(0, 150)}...
                    </p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className={`badge ${statusColors[email.status]}`}>
                        {email.status}
                      </span>
                      {email.aiGenerated && (
                        <span className="badge badge-purple">AI Generated</span>
                      )}
                      <span className="text-xs text-gray-400 dark:text-dark-500">
                        {new Date(email.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {email.status === 'draft' && (
                    <button
                      onClick={() => handleSend(email._id)}
                      className="p-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg"
                      title="Send"
                    >
                      <PaperAirplaneIcon className="h-5 w-5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(email._id)}
                    className="p-2 text-red-400 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                    title="Delete"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          type="email"
          title="No emails yet"
          description="Generate your first AI email draft to get started with applications and follow-ups."
          actionText="Generate AI Email"
          onAction={() => { setShowCompose(true); fetchJobs(); }}
        />
      )}
    </motion.div>
  );
};

export default EmailAutomation;
