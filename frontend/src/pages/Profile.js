import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  UserCircleIcon,
  AcademicCapIcon,
  WrenchScrewdriverIcon,
  LinkIcon,
  Cog6ToothIcon,
  TrophyIcon,
  FireIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    college: user?.college || '',
    branch: user?.branch || 'CSE',
    graduationYear: user?.graduationYear || new Date().getFullYear(),
    cgpa: user?.cgpa || '',
    skills: user?.skills?.join(', ') || '',
    links: {
      linkedin: user?.links?.linkedin || '',
      github: user?.links?.github || '',
      leetcode: user?.links?.leetcode || '',
      portfolio: user?.links?.portfolio || ''
    }
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = {
        ...formData,
        skills: formData.skills.split(',').map(s => s.trim()).filter(s => s),
        cgpa: formData.cgpa ? parseFloat(formData.cgpa) : undefined
      };
      const result = await updateProfile(data);
      if (result.success) {
        toast.success('Profile updated! 🎉');
      } else {
        toast.error(result.error);
      }
    } catch (err) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserCircleIcon },
    { id: 'skills', label: 'Skills', icon: WrenchScrewdriverIcon },
    { id: 'links', label: 'Links', icon: LinkIcon },
    { id: 'achievements', label: 'Achievements', icon: TrophyIcon }
  ];

  const branches = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'Other'];
  const years = (() => {
    const currentYear = new Date().getFullYear();
    const list = Array.from({ length: 6 }, (_, i) => currentYear - 1 + i);
    if (formData.graduationYear && !list.includes(formData.graduationYear)) {
      list.push(formData.graduationYear);
      list.sort((a, b) => a - b);
    }
    return list;
  })();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">Profile</h1>
        <p className="text-gray-600 dark:text-dark-300 mt-1">
          Manage your profile and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Profile Card */}
        <div>
          <div className="card p-6 sticky top-24">
            <div className="text-center mb-6">
              <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
                <span className="text-white text-4xl font-bold">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-dark-50">{user?.name}</h2>
              <p className="text-gray-500 dark:text-dark-400">{user?.email}</p>
              <p className="text-sm text-gray-500 dark:text-dark-400 mt-1">{user?.college}</p>
            </div>

            {/* Stats */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                <div className="flex items-center">
                  <TrophyIcon className="h-5 w-5 text-yellow-500 mr-2" />
                  <span className="text-sm text-gray-600 dark:text-dark-300">Level</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-dark-50">{user?.gamification?.level || 1}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                <div className="flex items-center">
                  <StarIcon className="h-5 w-5 text-indigo-500 mr-2" />
                  <span className="text-sm text-gray-600 dark:text-dark-300">Points</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-dark-50">{user?.gamification?.points || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-dark-800/50 rounded-lg">
                <div className="flex items-center">
                  <FireIcon className="h-5 w-5 text-orange-500 mr-2" />
                  <span className="text-sm text-gray-600 dark:text-dark-300">Streak</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-dark-50">{user?.gamification?.streak || 0} days</span>
              </div>
            </div>

            {/* Profile Completeness */}
            <div className="mt-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600 dark:text-dark-300">Profile Complete</span>
                <span className="font-medium text-gray-900 dark:text-dark-50">{user?.profileCompleteness || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-dark-700 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${user?.profileCompleteness || 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <div className="card mb-6">
            {/* Tabs */}
            <div className="flex border-b border-gray-200 dark:border-dark-700 overflow-x-auto">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center px-4 sm:px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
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
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* Profile Tab */}
                  {activeTab === 'profile' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">Full Name</label>
                          <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">College</label>
                          <input
                            type="text"
                            value={formData.college}
                            onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">Branch</label>
                          <select
                            value={formData.branch}
                            onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                            className="input-field"
                          >
                            {branches.map(b => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">Graduation Year</label>
                          <select
                            value={formData.graduationYear}
                            onChange={(e) => setFormData({ ...formData, graduationYear: parseInt(e.target.value) })}
                            className="input-field"
                          >
                            {years.map(y => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">CGPA</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="10"
                            value={formData.cgpa}
                            onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })}
                            className="input-field"
                            placeholder="e.g., 8.5"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Skills Tab */}
                  {activeTab === 'skills' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">
                        Skills (comma separated)
                      </label>
                      <textarea
                        value={formData.skills}
                        onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                        rows={4}
                        className="input-field"
                        placeholder="JavaScript, React, Node.js, Python, SQL..."
                      />
                      <p className="text-sm text-gray-500 dark:text-dark-400 mt-2">
                        Add your technical skills to get better job matches
                      </p>
                    </div>
                  )}

                  {/* Links Tab */}
                  {activeTab === 'links' && (
                    <div className="space-y-4">
                      {[
                        { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
                        { key: 'github', label: 'GitHub', placeholder: 'https://github.com/...' },
                        { key: 'leetcode', label: 'LeetCode', placeholder: 'https://leetcode.com/...' },
                        { key: 'portfolio', label: 'Portfolio', placeholder: 'https://...' }
                      ].map(link => (
                        <div key={link.key}>
                          <label className="block text-sm font-medium text-gray-700 dark:text-dark-200 mb-2">{link.label}</label>
                          <input
                            type="url"
                            value={formData.links[link.key]}
                            onChange={(e) => setFormData({
                              ...formData,
                              links: { ...formData.links, [link.key]: e.target.value }
                            })}
                            className="input-field"
                            placeholder={link.placeholder}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Achievements Tab */}
                  {activeTab === 'achievements' && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-50 mb-4">Your Achievements</h3>
                      {user?.gamification?.badges?.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          {user.gamification.badges.map((badge, i) => (
                            <div key={i} className="p-4 bg-gray-50 dark:bg-dark-800/50 rounded-xl text-center">
                              <span className="text-3xl">{badge.icon}</span>
                              <p className="font-medium text-gray-900 dark:text-dark-100 mt-2">{badge.name}</p>
                              <p className="text-xs text-gray-500 dark:text-dark-400">{badge.description}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500 dark:text-dark-400">
                          <TrophyIcon className="h-12 w-12 mx-auto text-gray-300 dark:text-dark-600 mb-3" />
                          <p>Complete challenges to earn badges!</p>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Save Button */}
              {activeTab !== 'achievements' && (
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary flex items-center"
                  >
                    {saving ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    ) : null}
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Profile;
