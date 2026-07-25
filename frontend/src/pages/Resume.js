import React, { useState, useEffect } from 'react';
import { resumeAPI } from '../services/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import EmptyState from '../components/common/EmptyState';
import {
  DocumentArrowUpIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  ChartBarIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

const Resume = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadData, setUploadData] = useState({
    name: '',
    targetRole: '',
    file: null
  });

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await resumeAPI.getAll();
      setResumes(response.data.data);
    } catch (err) {
      console.error('Error fetching resumes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadData.file) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', uploadData.file);
      formData.append('name', uploadData.name);
      formData.append('targetRole', uploadData.targetRole);

      await resumeAPI.upload(formData);
      toast.success('Resume uploaded successfully! 🎉');
      setShowUpload(false);
      setUploadData({ name: '', targetRole: '', file: null });
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (resumeId) => {
    setAnalyzing(resumeId);
    try {
      const response = await resumeAPI.analyze(resumeId);
      setAnalysis(response.data.data);
      toast.success('Analysis complete!');
    } catch (err) {
      toast.error('Analysis failed');
    } finally {
      setAnalyzing(null);
    }
  };

  const handleSetActive = async (resumeId) => {
    try {
      await resumeAPI.setActive(resumeId);
      fetchResumes();
      toast.success('Active resume updated');
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) return;
    
    try {
      await resumeAPI.delete(resumeId);
      fetchResumes();
      toast.success('Resume deleted');
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const targetRoles = [
    'SDE (Software Development Engineer)',
    'Frontend Developer',
    'Backend Developer',
    'Full Stack Developer',
    'Data Scientist',
    'ML Engineer',
    'DevOps Engineer',
    'Cloud Engineer',
    'Cybersecurity Analyst',
    'Mobile Developer'
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">Resume Manager</h1>
          <p className="text-gray-600 dark:text-dark-300 mt-1">
            Upload, analyze, and optimize your resume with AI
          </p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="btn-primary flex items-center whitespace-nowrap"
        >
          <DocumentArrowUpIcon className="h-5 w-5 mr-2" />
          Upload Resume
        </button>
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-dark-800 rounded-2xl max-w-md w-full p-6 shadow-xl"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-50 mb-4">Upload Resume</h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">
                  Resume Name
                </label>
                <input
                  type="text"
                  value={uploadData.name}
                  onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                  placeholder="e.g., SDE Resume 2024"
                  className="input-field"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">
                  Target Role
                </label>
                <select
                  value={uploadData.targetRole}
                  onChange={(e) => setUploadData({ ...uploadData, targetRole: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select target role</option>
                  {targetRoles.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">
                  Resume File (PDF/DOCX)
                </label>
                <div className="border-2 border-dashed border-gray-300 dark:border-dark-600 rounded-lg p-6 text-center hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setUploadData({ ...uploadData, file: e.target.files[0] })}
                    className="hidden"
                    id="resume-upload"
                  />
                  <label htmlFor="resume-upload" className="cursor-pointer">
                    <DocumentArrowUpIcon className="h-12 w-12 mx-auto text-gray-400 dark:text-dark-500 mb-2" />
                    <p className="text-sm text-gray-600 dark:text-dark-300">
                      {uploadData.file ? uploadData.file.name : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-dark-500 mt-1">PDF, DOC, DOCX up to 5MB</p>
                  </label>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 btn-primary flex items-center justify-center"
                >
                  {uploading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    'Upload'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Resume List */}
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="card p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 dark:bg-dark-700 rounded w-1/3 mb-2"></div>
                  <div className="h-4 bg-gray-200 dark:bg-dark-700 rounded w-1/4"></div>
                </div>
              ))}
            </div>
          ) : resumes.length > 0 ? (
            <div className="space-y-4">
              {resumes.map((resume) => (
                <div
                  key={resume._id}
                  className={`card p-6 ${
                    resume.isActive ? 'ring-2 ring-indigo-300 dark:ring-indigo-700' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="flex items-start">
                      <div className={`p-3 rounded-lg ${
                        resume.isActive ? 'bg-indigo-100 dark:bg-indigo-900/50' : 'bg-gray-100 dark:bg-dark-700'
                      }`}>
                        <DocumentDuplicateIcon className={`h-6 w-6 ${
                          resume.isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-dark-400'
                        }`} />
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="font-semibold text-gray-900 dark:text-dark-50">{resume.name}</h3>
                          {resume.isActive && (
                            <span className="badge badge-success">Active</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-dark-400 mt-1">
                          {resume.targetRole || 'General Resume'} • {resume.fileType?.toUpperCase()}
                        </p>
                        {resume.atsScore && (
                          <div className="flex items-center mt-2">
                            <ChartBarIcon className="h-4 w-4 text-gray-400 dark:text-dark-500 mr-2" />
                            <span className="text-sm font-medium text-gray-600 dark:text-dark-300">ATS Score: </span>
                            <span className={`ml-1 font-bold ${
                              resume.atsScore >= 80 ? 'text-green-600 dark:text-green-400' :
                              resume.atsScore >= 60 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                            }`}>
                              {resume.atsScore}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAnalyze(resume._id)}
                        disabled={analyzing === resume._id}
                        className="p-2 text-gray-400 dark:text-dark-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-lg transition-colors"
                        title="Analyze with AI"
                      >
                        {analyzing === resume._id ? (
                          <ArrowPathIcon className="h-5 w-5 animate-spin" />
                        ) : (
                          <SparklesIcon className="h-5 w-5" />
                        )}
                      </button>
                      {!resume.isActive && (
                        <button
                          onClick={() => handleSetActive(resume._id)}
                          className="p-2 text-gray-400 dark:text-dark-500 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg transition-colors"
                          title="Set as active"
                        >
                          <CheckCircleIcon className="h-5 w-5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(resume._id)}
                        className="p-2 text-gray-400 dark:text-dark-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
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
              type="resume"
              title="No resumes uploaded"
              description="Upload your resume to get AI-powered insights and improve your ATS score."
              actionText="Upload Resume"
              onAction={() => setShowUpload(true)}
            />
          )}
        </div>

        {/* AI Analysis Panel */}
        <div>
          <div className="card sticky top-24">
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-dark-700">
              <div className="flex items-center">
                <SparklesIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50">AI Analysis</h2>
              </div>
            </div>

            {analysis ? (
              <div className="p-5 sm:p-6 space-y-6">
                {/* ATS Score */}
                <div className="text-center">
                  <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full ${
                    analysis.atsScore >= 80 ? 'bg-green-100 dark:bg-green-900/30' :
                    analysis.atsScore >= 60 ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-red-100 dark:bg-red-900/30'
                  }`}>
                    <span className={`text-3xl font-bold ${
                      analysis.atsScore >= 80 ? 'text-green-600 dark:text-green-400' :
                      analysis.atsScore >= 60 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {analysis.atsScore}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-dark-400 mt-2">ATS Score</p>
                </div>

                {/* Score Breakdown */}
                <div className="space-y-3">
                  {[
                    { label: 'Format', score: analysis.formatScore },
                    { label: 'Content', score: analysis.contentScore },
                    { label: 'Impact', score: analysis.impactScore }
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-dark-300">{item.label}</span>
                        <span className="font-medium text-gray-900 dark:text-dark-100">{item.score}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-dark-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            item.score >= 80 ? 'bg-green-500' :
                            item.score >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Strengths */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-dark-100 mb-2 flex items-center">
                    <CheckCircleIcon className="h-4 w-4 text-green-500 mr-2" />
                    Strengths
                  </h4>
                  <ul className="space-y-1">
                    {analysis.strengths?.map((s, i) => (
                      <li key={i} className="text-sm text-gray-600 dark:text-dark-300">• {s}</li>
                    ))}
                  </ul>
                </div>

                {/* Weaknesses */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-dark-100 mb-2 flex items-center">
                    <ExclamationTriangleIcon className="h-4 w-4 text-yellow-500 mr-2" />
                    Areas to Improve
                  </h4>
                  <ul className="space-y-1">
                    {analysis.weaknesses?.map((w, i) => (
                      <li key={i} className="text-sm text-gray-600 dark:text-dark-300">• {w}</li>
                    ))}
                  </ul>
                </div>

                {/* Keywords */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-dark-100 mb-2">Keyword Analysis</h4>
                  <div className="flex flex-wrap gap-2">
                    {analysis.keywordMatches?.found?.map((k, i) => (
                      <span key={i} className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">
                        ✓ {k}
                      </span>
                    ))}
                    {analysis.keywordMatches?.missing?.map((k, i) => (
                      <span key={i} className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded text-xs">
                        ✗ {k}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Suggestions */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-dark-100 mb-2">Suggestions</h4>
                  <div className="space-y-2">
                    {analysis.suggestions?.map((s, i) => (
                      <div key={i} className="p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-900 dark:text-dark-100">{s.section}</span>
                          <span className={`badge ${
                            s.priority === 'high' ? 'badge-danger' : 'badge-warning'
                          }`}>
                            {s.priority}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-dark-300">{s.suggestion}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 dark:text-dark-400">
                <SparklesIcon className="h-12 w-12 mx-auto text-gray-300 dark:text-dark-600 mb-3" />
                <p className="text-sm">
                  Select a resume and click the AI analyze button to get insights
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Resume;
