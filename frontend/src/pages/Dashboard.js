import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../services/api';
import EmptyState from '../components/common/EmptyState';
import {
  BriefcaseIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowTrendingUpIcon,
  FireIcon,
  TrophyIcon,
  CalendarDaysIcon,
  PaperAirplaneIcon,
  BookmarkIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashRes, challengeRes] = await Promise.all([
        dashboardAPI.getOverview(),
        dashboardAPI.getChallenges()
      ]);
      setDashboardData(dashRes.data.data);
      setChallenges(challengeRes.data.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-500 dark:text-dark-400 text-sm">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Applied',
      value: dashboardData?.applicationStats?.total || 0,
      icon: PaperAirplaneIcon,
      color: 'bg-blue-500',
      darkColor: 'dark:bg-blue-600',
      link: '/jobs'
    },
    {
      label: 'In OA Stage',
      value: dashboardData?.applicationStats?.oa || 0,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      darkColor: 'dark:bg-yellow-600',
      link: '/dashboard'
    },
    {
      label: 'Interviews',
      value: dashboardData?.applicationStats?.interview || 0,
      icon: BriefcaseIcon,
      color: 'bg-purple-500',
      darkColor: 'dark:bg-purple-600',
      link: '/dashboard'
    },
    {
      label: 'Offers',
      value: dashboardData?.applicationStats?.offer || 0,
      icon: TrophyIcon,
      color: 'bg-green-500',
      darkColor: 'dark:bg-green-600',
      link: '/dashboard'
    }
  ];

  const pipelineStages = [
    { label: 'Applied', count: dashboardData?.applicationStats?.applied || 0, color: 'bg-blue-500', darkColor: 'dark:bg-blue-600' },
    { label: 'OA', count: dashboardData?.applicationStats?.oa || 0, color: 'bg-yellow-500', darkColor: 'dark:bg-yellow-600' },
    { label: 'Interview', count: dashboardData?.applicationStats?.interview || 0, color: 'bg-purple-500', darkColor: 'dark:bg-purple-600' },
    { label: 'HR', count: dashboardData?.applicationStats?.hrRound || 0, color: 'bg-indigo-500', darkColor: 'dark:bg-indigo-600' },
    { label: 'Offer', count: dashboardData?.applicationStats?.offer || 0, color: 'bg-green-500', darkColor: 'dark:bg-green-600' }
  ];

  // Container animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Welcome Header */}
      <motion.div variants={itemVariants}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-gray-600 dark:text-dark-300 mt-1">
              Here's your placement progress overview
            </p>
          </div>

          {/* Placement Journey Badge */}
          <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-full border border-indigo-200 dark:border-indigo-800">
            <SparklesIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mr-2" />
            <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
              Level {user?.gamification?.level || 1} · {user?.gamification?.points || 0} pts
            </span>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={index}
              to={stat.link}
              className="card p-5 sm:p-6 hover:shadow-md transition-all duration-200 group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-dark-400">{stat.label}</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-dark-50 mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.color} ${stat.darkColor} p-3 rounded-xl`}>
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
              </div>
            </Link>
          );
        })}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
          {/* Application Pipeline */}
          <div className="card">
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-dark-700">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50">Application Pipeline</h2>
                <Link to="/jobs" className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium">
                  Browse Jobs →
                </Link>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              {/* Pipeline visualization */}
              <div className="relative flex items-center justify-between mb-6 overflow-x-auto pb-2">
                {pipelineStages.map((stage, index) => (
                  <div key={index} className="text-center flex-shrink-0 px-2">
                    <div className={`${stage.color} ${stage.darkColor} w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm`}>
                      <span className="text-white font-bold text-sm sm:text-base">{stage.count}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-dark-400">{stage.label}</p>
                    {/* Connector line */}
                    {index < pipelineStages.length - 1 && (
                      <div className="hidden lg:block absolute top-6 left-[calc(50%+28px)] w-[calc(100%-56px)] h-0.5 bg-gray-200 dark:bg-dark-700" />
                    )}
                  </div>
                ))}
              </div>

              {/* Rejected count */}
              {dashboardData?.applicationStats?.rejected > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 flex items-center">
                  <XCircleIcon className="h-5 w-5 text-red-500 dark:text-red-400 mr-3 flex-shrink-0" />
                  <span className="text-sm text-red-700 dark:text-red-300">
                    {dashboardData.applicationStats.rejected} application{dashboardData.applicationStats.rejected !== 1 ? 's' : ''} rejected
                  </span>
                </div>
              )}
              {(!dashboardData?.applicationStats?.rejected || dashboardData.applicationStats.rejected === 0) && (
                <div className="bg-gray-50 dark:bg-dark-800/50 rounded-lg p-4 flex items-center">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 dark:text-green-400 mr-3 flex-shrink-0" />
                  <span className="text-sm text-gray-600 dark:text-dark-300">No rejections yet — keep going!</span>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card">
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-dark-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50">Recent Activity</h2>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-dark-700">
              {dashboardData?.recentActivity?.slice(0, 5).map((activity, index) => (
                <div key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-dark-700/50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-dark-100">
                        {activity.job?.title || 'Job Application'}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-dark-400">
                        {activity.job?.company} • {activity.job?.type}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`badge ${
                        activity.status === 'applied' ? 'badge-info' :
                        activity.status === 'oa' ? 'badge-warning' :
                        activity.status === 'interview' ? 'badge-purple' :
                        activity.status === 'offer' ? 'badge-success' :
                        'badge-danger'
                      }`}>
                        {activity.status}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-dark-500 whitespace-nowrap">
                        {new Date(activity.appliedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {(!dashboardData?.recentActivity || dashboardData.recentActivity.length === 0) && (
                <div className="p-6">
                  <EmptyState
                    type="jobs"
                    title="No applications yet"
                    description="Start browsing jobs and track your applications here."
                    actionText="Browse Jobs"
                    actionLink="/jobs"
                  />
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Right Sidebar */}
        <motion.div variants={itemVariants} className="space-y-6">
          {/* Daily Challenges */}
          <div className="card">
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-dark-700">
              <div className="flex items-center">
                <FireIcon className="h-5 w-5 text-orange-500 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50">Daily Challenges</h2>
              </div>
            </div>
            <div className="p-4 space-y-3">
              {challenges.slice(0, 4).map((challenge) => (
                <div key={challenge.id} className="p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center min-w-0">
                      <span className="text-lg mr-2 flex-shrink-0">{challenge.icon}</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-dark-100 truncate">{challenge.title}</span>
                    </div>
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex-shrink-0 ml-2">+{challenge.points} pts</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-dark-700 rounded-full h-2">
                    <div
                      className="bg-indigo-600 dark:bg-indigo-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((challenge.progress / challenge.target) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-dark-400 mt-1">
                    {challenge.progress}/{challenge.target}
                  </p>
                </div>
              ))}
              {challenges.length === 0 && (
                <div className="text-center py-4 text-sm text-gray-500 dark:text-dark-400">
                  No challenges today. Check back tomorrow!
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="card">
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-dark-700">
              <div className="flex items-center">
                <CalendarDaysIcon className="h-5 w-5 text-red-500 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50">Upcoming Deadlines</h2>
              </div>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-dark-700">
              {dashboardData?.upcomingDeadlines?.slice(0, 4).map((item, index) => (
                <div key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-dark-700/50 transition-colors">
                  <p className="font-medium text-gray-900 dark:text-dark-100 text-sm">{item.job?.title}</p>
                  <p className="text-xs text-gray-500 dark:text-dark-400">{item.job?.company}</p>
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1 flex items-center">
                    <ClockIcon className="h-3 w-3 mr-1" />
                    Deadline: {new Date(item.job?.applicationDeadline).toLocaleDateString()}
                  </p>
                </div>
              ))}
              {(!dashboardData?.upcomingDeadlines || dashboardData.upcomingDeadlines.length === 0) && (
                <div className="p-4 text-center text-gray-500 dark:text-dark-400 text-sm">
                  No upcoming deadlines
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-50 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/jobs" className="flex items-center p-3 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-950/50 transition-colors">
                <BriefcaseIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mr-3 flex-shrink-0" />
                <span className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Browse New Jobs</span>
              </Link>
              <Link to="/resume" className="flex items-center p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-950/50 transition-colors">
                <BookmarkIcon className="h-5 w-5 text-purple-600 dark:text-purple-400 mr-3 flex-shrink-0" />
                <span className="text-sm text-purple-700 dark:text-purple-300 font-medium">Update Resume</span>
              </Link>
              <Link to="/email" className="flex items-center p-3 bg-green-50 dark:bg-green-950/30 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/50 transition-colors">
                <ArrowTrendingUpIcon className="h-5 w-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0" />
                <span className="text-sm text-green-700 dark:text-green-300 font-medium">Send Follow-up</span>
              </Link>
            </div>
          </div>

          {/* Streak & Points */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-5 sm:p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <FireIcon className="h-6 w-6 text-orange-300 mr-2" />
                <span className="font-semibold">{user?.gamification?.streak || 0} Day Streak</span>
              </div>
              <span className="text-indigo-200">Level {user?.gamification?.level || 1}</span>
            </div>
            <div className="text-3xl font-bold mb-1">{user?.gamification?.points || 0} Points</div>
            <p className="text-indigo-200 text-sm">Keep going to unlock rewards!</p>
            
            {/* XP Progress Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-indigo-200 mb-1">
                <span>Level {user?.gamification?.level || 1}</span>
                <span>Level {Math.min((user?.gamification?.level || 1) + 1, 50)}</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div
                  className="bg-white/60 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(((user?.gamification?.points || 0) % 1000) / 10, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
