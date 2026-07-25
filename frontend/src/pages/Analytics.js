import React, { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  CurrencyRupeeIcon,
  WrenchIcon,
  UserGroupIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

const Analytics = () => {
  const [activeTab, setActiveTab] = useState('trends');
  const [trends, setTrends] = useState(null);
  const [salary, setSalary] = useState(null);
  const [skills, setSkills] = useState(null);
  const [competition, setCompetition] = useState(null);
  const [companies, setCompanies] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [trendsRes, salaryRes, skillsRes, competitionRes, companiesRes] = await Promise.all([
        analyticsAPI.getTrends(),
        analyticsAPI.getSalary(),
        analyticsAPI.getSkills(),
        analyticsAPI.getCompetition(),
        analyticsAPI.getCompanies()
      ]);
      setTrends(trendsRes.data.data);
      setSalary(salaryRes.data.data);
      setSkills(skillsRes.data.data);
      setCompetition(competitionRes.data.data);
      setCompanies(companiesRes.data.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'trends', label: 'Hiring Trends', icon: ChartBarIcon },
    { id: 'salary', label: 'Salary Insights', icon: CurrencyRupeeIcon },
    { id: 'skills', label: 'Skills in Demand', icon: WrenchIcon },
    { id: 'competition', label: 'Competition', icon: UserGroupIcon },
    { id: 'companies', label: 'Companies', icon: BuildingOfficeIcon }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">Analytics & Insights</h1>
        <p className="text-gray-600 dark:text-dark-300 mt-1">
          Market trends, salary data, and competition analysis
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

        <div className="p-4 sm:p-6">
          {/* Trends Tab */}
          {activeTab === 'trends' && trends && (
            <div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {trends.byType?.map((type, i) => (
                  <div key={i} className="bg-gray-50 dark:bg-dark-800/50 rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{type.count}</p>
                    <p className="text-sm text-gray-600 dark:text-dark-300 capitalize">{type._id}</p>
                  </div>
                ))}
              </div>

              <h3 className="text-lg font-semibold mb-4">Hiring by Category</h3>
              <div className="space-y-3">
                {trends.byCategory?.map((cat, i) => (
                  <div key={i} className="flex items-center">
                    <span className="w-32 text-sm text-gray-600 capitalize">{cat._id || 'Other'}</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-6 mx-4">
                      <div
                        className="bg-indigo-600 h-6 rounded-full flex items-center px-3"
                        style={{ width: `${Math.min((cat.count / Math.max(...trends.byCategory.map(c => c.count))) * 100, 100)}%` }}
                      >
                        <span className="text-white text-xs font-medium">{cat.count}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="bg-green-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-green-600">{trends.remoteStats?.remote || 0}</p>
                  <p className="text-green-700">Remote Jobs</p>
                </div>
                <div className="bg-blue-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-blue-600">{trends.remoteStats?.onsite || 0}</p>
                  <p className="text-blue-700">On-site Jobs</p>
                </div>
              </div>
            </div>
          )}

          {/* Salary Tab */}
          {activeTab === 'salary' && salary && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Highest Packages</h3>
              <div className="space-y-3 mb-8">
                {salary.highestPackages?.map((job, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{job.title}</p>
                      <p className="text-sm text-gray-500">{job.company}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">
                        ₹{(job.salary.max / 100000).toFixed(0)} LPA
                      </p>
                      <p className="text-xs text-gray-500">{job.type}</p>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="text-lg font-semibold mb-4">Average Salary by Category</h3>
              <div className="space-y-3">
                {salary.salaryByCategory?.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="capitalize">{cat._id || 'Other'}</span>
                    <span className="font-bold text-indigo-600">
                      ₹{(cat.avgMax / 100000).toFixed(1)} LPA avg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills Tab */}
          {activeTab === 'skills' && skills && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Most Demanded Skills</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
                {skills.overall?.slice(0, 12).map((skill, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-4 text-center hover:bg-indigo-50 transition-colors">
                    <p className="font-medium text-gray-900">{skill._id}</p>
                    <p className="text-sm text-gray-500">{skill.count} jobs</p>
                    {skill.required > 0 && (
                      <p className="text-xs text-red-500 mt-1">{skill.required} required</p>
                    )}
                  </div>
                ))}
              </div>

              <h3 className="text-lg font-semibold mb-4">🔥 Trending Skills (This Month)</h3>
              <div className="flex flex-wrap gap-3">
                {skills.trending?.map((skill, i) => (
                  <span key={i} className="px-4 py-2 bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 rounded-full font-medium">
                    {skill._id} ({skill.recentCount})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Competition Tab */}
          {activeTab === 'competition' && competition && (
            <div>
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-indigo-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-indigo-600">{competition.totalUsers}</p>
                  <p className="text-indigo-700">Total Students</p>
                </div>
                <div className="bg-purple-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-purple-600">
                    {Math.round(competition.avgProfileCompleteness)}%
                  </p>
                  <p className="text-purple-700">Avg Profile Complete</p>
                </div>
                <div className="bg-green-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-green-600">
                    {competition.commonStudentSkills?.length || 0}
                  </p>
                  <p className="text-green-700">Unique Skills</p>
                </div>
              </div>

              <h3 className="text-lg font-semibold mb-4">Students by Branch</h3>
              <div className="space-y-3">
                {competition.usersByBranch?.map((branch, i) => (
                  <div key={i} className="flex items-center">
                    <span className="w-16 font-medium">{branch._id}</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-8 mx-4">
                      <div
                        className="bg-purple-600 h-8 rounded-full flex items-center px-3"
                        style={{ width: `${(branch.count / competition.totalUsers) * 100}%` }}
                      >
                        <span className="text-white text-sm">{branch.count}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Companies Tab */}
          {activeTab === 'companies' && companies && (
            <div>
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-indigo-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-indigo-600">{companies.totalActiveCompanies}</p>
                  <p className="text-indigo-700">Companies Hiring</p>
                </div>
                <div className="bg-green-50 rounded-xl p-6 text-center">
                  <p className="text-4xl font-bold text-green-600">{companies.newCompanies?.length || 0}</p>
                  <p className="text-green-700">New This Month</p>
                </div>
              </div>

              <h3 className="text-lg font-semibold mb-4">Top Companies Hiring</h3>
              <div className="space-y-3">
                {companies.companiesThisMonth?.slice(0, 15).map((company, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{company._id}</p>
                      <div className="flex gap-2 mt-1">
                        {company.types?.map((type, j) => (
                          <span key={j} className="badge badge-info">{type}</span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-indigo-600">{company.jobs} jobs</p>
                      {company.maxSalary > 0 && (
                        <p className="text-sm text-gray-500">
                          Up to ₹{(company.maxSalary / 100000).toFixed(0)} LPA
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default Analytics;
