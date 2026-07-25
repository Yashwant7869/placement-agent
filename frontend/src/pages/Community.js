import React, { useState, useEffect } from 'react';
import { communityAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import EmptyState from '../components/common/EmptyState';
import {
  UserGroupIcon,
  PlusIcon,
  ChatBubbleLeftIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  EyeIcon,
  TagIcon
} from '@heroicons/react/24/outline';

const Community = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [trendingTags, setTrendingTags] = useState([]);
  const [newPost, setNewPost] = useState({
    type: 'discussion',
    title: '',
    content: '',
    company: '',
    tags: ''
  });

  useEffect(() => {
    fetchPosts();
    fetchTags();
  }, [activeFilter]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = activeFilter ? { type: activeFilter } : {};
      const response = await communityAPI.getAll(params);
      setPosts(response.data.data);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTags = async () => {
    try {
      const response = await communityAPI.getTrendingTags();
      setTrendingTags(response.data.data);
    } catch (err) {
      console.error('Error fetching tags:', err);
    }
  };

  const handleCreatePost = async () => {
    try {
      const postData = {
        ...newPost,
        tags: newPost.tags.split(',').map(t => t.trim()).filter(t => t)
      };
      await communityAPI.create(postData);
      toast.success('Post created! 🎉');
      setShowCreate(false);
      setNewPost({ type: 'discussion', title: '', content: '', company: '', tags: '' });
      fetchPosts();
    } catch (err) {
      toast.error('Failed to create post');
    }
  };

  const handleVote = async (postId, voteType) => {
    try {
      await communityAPI.vote(postId, voteType);
      fetchPosts();
    } catch (err) {
      toast.error('Failed to vote');
    }
  };

  const postTypes = [
    { value: '', label: 'All' },
    { value: 'interview-experience', label: 'Interview Experience' },
    { value: 'referral-request', label: 'Referral Request' },
    { value: 'resume-review', label: 'Resume Review' },
    { value: 'discussion', label: 'Discussion' },
    { value: 'question', label: 'Question' }
  ];

  const typeColors = {
    'interview-experience': 'bg-green-100 text-green-700',
    'referral-request': 'bg-blue-100 text-blue-700',
    'resume-review': 'bg-purple-100 text-purple-700',
    'discussion': 'bg-gray-100 text-gray-700',
    'question': 'bg-yellow-100 text-yellow-700',
    'resource': 'bg-indigo-100 text-indigo-700'
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-dark-50">Community</h1>
          <p className="text-gray-600 dark:text-dark-300 mt-1">
            Share experiences, get referrals, and connect with peers
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary flex items-center whitespace-nowrap"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Create Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {postTypes.map(type => (
          <button
            key={type.value}
            onClick={() => setActiveFilter(type.value)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              activeFilter === type.value
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-dark-800 text-gray-700 dark:text-dark-200 hover:bg-gray-100 dark:hover:bg-dark-700 border border-gray-200 dark:border-dark-600'
            }`}
          >
            {type.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Posts */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="card p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 dark:bg-dark-700 rounded w-2/3 mb-2"></div>
                  <div className="h-4 bg-gray-200 dark:bg-dark-700 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="space-y-4">
              {posts.map((post) => (
                <div key={post._id} className="card p-6">
                  <div className="flex items-start gap-4">
                    {/* Votes */}
                    <div className="flex flex-col items-center gap-1">
                      <button
                        onClick={() => handleVote(post._id, 'up')}
                        className={`p-1 rounded ${
                          post.userVote === 'up' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        <ArrowUpIcon className="h-5 w-5" />
                      </button>
                      <span className="text-sm font-medium text-gray-900 dark:text-dark-100">
                        {post.voteCount || 0}
                      </span>
                      <button
                        onClick={() => handleVote(post._id, 'down')}
                        className={`p-1 rounded ${
                          post.userVote === 'down' ? 'text-red-600 bg-red-50' : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        <ArrowDownIcon className="h-5 w-5" />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`badge ${typeColors[post.type]}`}>
                          {post.type.replace('-', ' ')}
                        </span>
                        {post.company && (
                          <span className="badge badge-info">{post.company}</span>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-dark-50 mb-2">
                        {post.title}
                      </h3>
                      <p className="text-gray-600 dark:text-dark-300 line-clamp-3 mb-3">
                        {post.content}
                      </p>
                      
                      {/* Tags */}
                      {post.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {post.tags.map((tag, i) => (
                            <span key={i} className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Meta */}
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          {post.author?.name || 'Anonymous'}
                        </span>
                        <span className="flex items-center">
                          <ChatBubbleLeftIcon className="h-4 w-4 mr-1" />
                          {post.commentCount || 0} comments
                        </span>
                        <span className="flex items-center">
                          <EyeIcon className="h-4 w-4 mr-1" />
                          {post.views || 0} views
                        </span>
                        <span>
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
              <EmptyState
                type="community"
                title="No posts yet"
                description="Be the first to share an interview experience, ask a question, or start a discussion!"
                actionText="Create Post"
                onAction={() => setShowCreate(true)}
              />
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Trending Tags */}
          <div className="card p-6">
            <div className="flex items-center mb-4">
              <TagIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mr-2" />
              <h3 className="font-semibold text-gray-900 dark:text-dark-50">Trending Tags</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {trendingTags.slice(0, 10).map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-gray-100 dark:bg-dark-800 text-gray-700 dark:text-dark-200 rounded-full text-sm hover:bg-indigo-100 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer transition-colors"
                >
                  #{tag._id} ({tag.count})
                </span>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="card p-6">
            <h3 className="font-semibold text-gray-900 dark:text-dark-50 mb-4">Categories</h3>
            <div className="space-y-2">
              {postTypes.slice(1).map(type => (
                <button
                  key={type.value}
                  onClick={() => setActiveFilter(type.value)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-600 dark:text-dark-300 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-lg transition-colors"
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-dark-800 rounded-2xl max-w-lg w-full p-6 shadow-xl"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-dark-50 mb-4">Create Post</h2>
            <div className="space-y-4">
              <select
                value={newPost.type}
                onChange={(e) => setNewPost({ ...newPost, type: e.target.value })}
                className="input-field"
              >
                {postTypes.slice(1).map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>

              <input
                type="text"
                value={newPost.title}
                onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                placeholder="Title"
                className="input-field"
              />

              <textarea
                value={newPost.content}
                onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                placeholder="Share your experience..."
                rows={6}
                className="input-field"
              />

              <input
                type="text"
                value={newPost.tags}
                onChange={(e) => setNewPost({ ...newPost, tags: e.target.value })}
                placeholder="Tags (comma separated)"
                className="input-field"
              />

              <div className="flex gap-3">
                <button onClick={() => setShowCreate(false)} className="flex-1 btn-secondary">
                  Cancel
                </button>
                <button onClick={handleCreatePost} className="flex-1 btn-primary">
                  Post
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Community;
