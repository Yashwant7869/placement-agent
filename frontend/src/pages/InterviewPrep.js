import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { interviewAPI } from '../services/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  AcademicCapIcon,
  BookOpenIcon,
  CodeBracketIcon,
  ChatBubbleLeftRightIcon,
  PlayIcon,
  LinkIcon,
  StarIcon
} from '@heroicons/react/24/outline';

const InterviewPrep = () => {
  const [searchParams] = useSearchParams();
  const company = searchParams.get('company');
  const jobId = searchParams.get('jobId');
  
  const [activeTab, setActiveTab] = useState('questions');
  const [prep, setPrep] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mockInterview, setMockInterview] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState('medium');

  useEffect(() => {
    if (jobId) {
      fetchPrep();
    } else {
      setLoading(false);
    }
  }, [jobId]);

  const fetchPrep = async () => {
    try {
      const response = await interviewAPI.getPrep(jobId);
      setPrep(response.data.data);
    } catch (err) {
      console.error('Error fetching prep:', err);
    } finally {
      setLoading(false);
    }
  };

  const startMockInterview = async () => {
    try {
      const response = await interviewAPI.getMockInterview({
        jobId,
        difficulty: selectedDifficulty
      });
      setMockInterview(response.data.data);
      toast.success('Mock interview ready!');
    } catch (err) {
      toast.error('Failed to start mock interview');
    }
  };

  const tabs = [
    { id: 'questions', label: 'Questions', icon: ChatBubbleLeftRightIcon },
    { id: 'leetcode', label: 'LeetCode', icon: CodeBracketIcon },
    { id: 'hr', label: 'HR Questions', icon: BookOpenIcon },
    { id: 'mock', label: 'Mock Interview', icon: PlayIcon },
    { id: 'resources', label: 'Resources', icon: LinkIcon }
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">
          Interview Prep {company && `• ${company}`}
        </h1>
        <p className="text-gray-600 dark:text-dark-300 mt-1">
          Prepare for your interview with AI-powered resources
        </p>
      </div>

      {/* Tabs */}
      <div className="card mb-6">
        <div className="flex border-b border-gray-200 dark:border-dark-700 overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                    : 'text-gray-500 dark:text-dark-400 hover:text-gray-700 dark:hover:text-dark-200'
                }`}
              >
                <Icon className="h-5 w-5 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {/* Questions Tab */}
          {activeTab === 'questions' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-4">Technical Questions</h2>
              {prep?.interviewQuestions?.length > 0 ? (
                <div className="space-y-4">
                  {prep.interviewQuestions.map((q, index) => (
                    <div key={index} className="p-4 bg-gray-50 dark:bg-dark-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-dark-100">{q.question}</p>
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
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-dark-400">
                  <p>Select a job to see interview questions</p>
                </div>
              )}
            </div>
          )}

          {/* LeetCode Tab */}
          {activeTab === 'leetcode' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-4">Recommended Problems</h2>
              {prep?.leetcodeList?.length > 0 ? (
                <div className="space-y-3">
                  {prep.leetcodeList.map((problem, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700/50">
                      <div className="flex items-center">
                        <span className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-medium mr-3">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-dark-100">{problem.title}</p>
                          <span className={`badge ${
                            problem.difficulty === 'Easy' ? 'badge-success' :
                            problem.difficulty === 'Medium' ? 'badge-warning' : 'badge-danger'
                          }`}>
                            {problem.difficulty}
                          </span>
                        </div>
                      </div>
                      <a
                        href={problem.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-sm px-3 py-1"
                      >
                        Solve →
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>LeetCode list will appear when you select a job</p>
                </div>
              )}
            </div>
          )}

          {/* HR Questions Tab */}
          {activeTab === 'hr' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-4">HR & Behavioral Questions</h2>
              {prep?.hrQuestions?.length > 0 ? (
                <div className="space-y-4">
                  {prep.hrQuestions.map((q, index) => (
                    <div key={index} className="p-4 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                      <p className="font-medium text-gray-900 dark:text-dark-100">{q.question}</p>
                      <p className="text-sm text-gray-600 dark:text-dark-300 mt-2">💡 {q.tips}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-dark-400">
                  <p>HR questions will appear when you select a job</p>
                </div>
              )}
            </div>
          )}

          {/* Mock Interview Tab */}
          {activeTab === 'mock' && (
            <div>
              <h2 className="text-xl font-semibold mb-4">AI Mock Interview</h2>
              
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 rounded-xl p-6 mb-6">
                <h3 className="font-semibold text-gray-900 dark:text-dark-50 mb-4">Start a Mock Interview</h3>
                <div className="flex items-center gap-4 mb-4">
                  <label className="text-sm text-gray-700 dark:text-dark-200">Difficulty:</label>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-dark-600 rounded-lg text-sm bg-white dark:bg-dark-800 text-gray-900 dark:text-dark-100"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <button
                  onClick={startMockInterview}
                  className="btn-primary flex items-center"
                >
                  <PlayIcon className="h-5 w-5 mr-2" />
                  Start Mock Interview
                </button>
              </div>

              {mockInterview && (
                <div className="space-y-6">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Duration: {mockInterview.duration} | Questions: {
                        (mockInterview.questions?.technical?.length || 0) + 
                        (mockInterview.questions?.hr?.length || 0)
                      }
                    </p>
                  </div>

                  {mockInterview.questions?.technical?.map((q, i) => (
                    <div key={i} className="p-4 border border-gray-200 dark:border-dark-700 rounded-lg">
                      <span className="badge badge-info mb-2">Technical</span>
                      <p className="font-medium text-gray-900 dark:text-dark-100">{q.question}</p>
                    </div>
                  ))}

                  {mockInterview.questions?.hr?.map((q, i) => (
                    <div key={i} className="p-4 border border-gray-200 dark:border-dark-700 rounded-lg">
                      <span className="badge badge-purple mb-2">HR</span>
                      <p className="font-medium text-gray-900 dark:text-dark-100">{q.question}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Resources Tab */}
          {activeTab === 'resources' && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-4">Preparation Resources</h2>
              {prep?.resources ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-dark-100 mb-3">📺 YouTube</h3>
                    <div className="space-y-2">
                      {prep.resources.youtube?.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700/50"
                        >
                          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">{r.title}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">📖 Articles</h3>
                    <div className="space-y-2">
                      {prep.resources.articles?.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                        >
                          <p className="text-sm font-medium text-indigo-600">{r.title}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">💻 Practice</h3>
                    <div className="space-y-2">
                      {prep.resources.practice?.map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                        >
                          <p className="text-sm font-medium text-indigo-600">{r.title}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>Resources will appear when you select a job</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default InterviewPrep;
