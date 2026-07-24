import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../services/api';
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
  BookmarkIcon
} from '@heroicons/react/24/outline';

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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Applied',
      value: dashboardData?.applicationStats?.total || 0,
      icon: PaperAirplaneIcon,
      color: 'bg-blue-500',
      link: '/jobs'
    },
    {
      label: 'In OA Stage',
      value: dashboardData?.applicationStats?.oa || 0,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      link: '/dashboard'
    },
    {
      label: 'Interviews',
      value: dashboardData?.applicationStats?.interview || 0,
      icon: BriefcaseIcon,
      color: 'bg-purple-500',
      link: '/dashboard'
    },
    {
      label: 'Offers',
      value: dashboardData?.applicationStats?.offer || 0,
      icon: TrophyIcon,
      color: 'bg-green-500',
      link: '/dashboard'
    }
  ];

  return (
    <div className="animate-fade-in">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-600 mt-1">
          Here's your placement progress overview
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={index}
              to={stat.link}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-xl`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Application Pipeline */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Application Pipeline</h2>
                <Link to="/jobs" className="text-sm text-indigo-600 hover:text-indigo-700">
                  Browse Jobs →
                </Link>
              </div>
            </div>
            <div className="p-6">
              {/* Pipeline visualization */}
              <div className="flex items-center justify-between mb-6">
                {[
                  { label: 'Applied', count: dashboardData?.applicationStats?.applied || 0, color: 'bg-blue-500' },
                  { label: 'OA', count: dashboardData?.applicationStats?.oa || 0, color: 'bg-yellow-500' },
                  { label: 'Interview', count: dashboardData?.applicationStats?.interview || 0, color: 'bg-purple-500' },
                  { label: 'HR', count: dashboardData?.applicationStats?.hrRound || 0, color: 'bg-indigo-500' },
                  { label: 'Offer', count: dashboardData?.applicationStats?.offer || 0, color: 'bg-green-500' }
                ].map((stage, index) => (
                  <div key={index} className="text-center flex-1">
                    <div className={`${stage.color} w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2`}>
                      <span className="text-white font-bold">{stage.count}</span>
                    </div>
                    <p className="text-xs text-gray-500">{stage.label}</p>
                    {index < 4 && (
                      <div className="hidden lg:block absolute top-1/2 right-0 w-8 h-0.5 bg-gray-200 transform translate-x-4"></div>
                    )}
                  </div>
                ))}
              </div>

              {/* Rejected count */}
              <div className="bg-red-50 rounded-lg p-4 flex items-center">
                <XCircleIcon className="h-5 w-5 text-red-500 mr-3" />
                <span className="text-sm text-red-700">
                  {dashboardData?.applicationStats?.rejected || 0} applications rejected
                </span>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 mt-6">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {dashboardData?.recentActivity?.slice(0, 5).map((activity, index) => (
                <div key={index} className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {activity.job?.title || 'Job Application'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {activity.job?.company} • {activity.job?.type}
                      </p>
                    </div>
                    <div className="flex items-center">
                      <span className={`badge ${
                        activity.status === 'applied' ? 'badge-info' :
                        activity.status === 'oa' ? 'badge-warning' :
                        activity.status === 'interview' ? 'badge-purple' :
                        activity.status === 'offer' ? 'badge-success' :
                        'badge-danger'
                      }`}>
                        {activity.status}
                      </span>
                      <span className="text-xs text-gray-400 ml-3">
                        {new Date(activity.appliedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {(!dashboardData?.recentActivity || dashboardData.recentActivity.length === 0) && (
                <div className="p-8 text-center text-gray-500">
                  <BriefcaseIcon className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                  <p>No applications yet</p>
                  <Link to="/jobs" className="text-indigo-600 text-sm mt-1 inline-block">
                    Browse jobs →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Daily Challenges */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center">
                <FireIcon className="h-5 w-5 text-orange-500 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900">Daily Challenges</h2>
              </div>
            </div>
            <div className="p-4 space-y-3">
              {challenges.slice(0, 4).map((challenge) => (
                <div key={challenge.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      <span className="text-lg mr-2">{challenge.icon}</span>
                      <span className="text-sm font-medium text-gray-900">{challenge.title}</span>
                    </div>
                    <span className="text-xs text-indigo-600 font-medium">+{challenge.points} pts</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((challenge.progress / challenge.target) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {challenge.progress}/{challenge.target}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center">
                <CalendarDaysIcon className="h-5 w-5 text-red-500 mr-2" />
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Deadlines</h2>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {dashboardData?.upcomingDeadlines?.slice(0, 4).map((item, index) => (
                <div key={index} className="p-4">
                  <p className="font-medium text-gray-900 text-sm">{item.job?.title}</p>
                  <p className="text-xs text-gray-500">{item.job?.company}</p>
                  <p className="text-xs text-red-600 mt-1">
                    Deadline: {new Date(item.job?.applicationDeadline).toLocaleDateString()}
                  </p>
                </div>
              ))}
              {(!dashboardData?.upcomingDeadlines || dashboardData.upcomingDeadlines.length === 0) && (
                <div className="p-4 text-center text-gray-500 text-sm">
                  No upcoming deadlines
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link to="/jobs" className="flex items-center p-3 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors">
                <BriefcaseIcon className="h-5 w-5 text-indigo-600 mr-3" />
                <span className="text-sm text-indigo-700 font-medium">Browse New Jobs</span>
              </Link>
              <Link to="/resume" className="flex items-center p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors">
                <BookmarkIcon className="h-5 w-5 text-purple-600 mr-3" />
                <span className="text-sm text-purple-700 font-medium">Update Resume</span>
              </Link>
              <Link to="/email" className="flex items-center p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-colors">
                <ArrowTrendingUpIcon className="h-5 w-5 text-green-600 mr-3" />
                <span className="text-sm text-green-700 font-medium">Send Follow-up</span>
              </Link>
            </div>
          </div>

          {/* Streak & Points */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <FireIcon className="h-6 w-6 text-orange-300 mr-2" />
                <span className="font-semibold">{user?.gamification?.streak || 0} Day Streak</span>
              </div>
              <span className="text-indigo-200">Level {user?.gamification?.level || 1}</span>
            </div>
            <div className="text-3xl font-bold mb-1">{user?.gamification?.points || 0} Points</div>
            <p className="text-indigo-200 text-sm">Keep going to unlock rewards!</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
