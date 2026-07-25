import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';
import {
  BriefcaseIcon,
  AcademicCapIcon,
  ChartBarIcon,
  EnvelopeIcon,
  BellIcon,
  UserGroupIcon,
  SparklesIcon,
  RocketLaunchIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  StarIcon,
  SunIcon,
  MoonIcon
} from '@heroicons/react/24/outline';

const Landing = () => {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const features = [
    {
      icon: SparklesIcon,
      title: 'AI Job Discovery',
      description: 'AI automatically scans 5000+ company career pages and finds the best opportunities matching your profile.',
      color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
    },
    {
      icon: BriefcaseIcon,
      title: 'Smart Matching',
      description: 'Get personalized job recommendations based on your skills, CGPA, branch, and preferences.',
      color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
    },
    {
      icon: AcademicCapIcon,
      title: 'Resume Intelligence',
      description: 'AI-powered ATS scoring, resume improvement suggestions, and auto-selection for each job.',
      color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
    },
    {
      icon: EnvelopeIcon,
      title: 'Email Automation',
      description: 'Generate personalized emails, track responses, and never miss a follow-up.',
      color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
    },
    {
      icon: ChartBarIcon,
      title: 'Interview Prep',
      description: 'Company-specific OA patterns, previous questions, and AI mock interviews.',
      color: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
    },
    {
      icon: BellIcon,
      title: 'Smart Notifications',
      description: 'Never miss a deadline. Get real-time alerts for hiring, OA schedules, and interview reminders.',
      color: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
    }
  ];

  const stats = [
    { number: '5000+', label: 'Companies Tracked' },
    { number: '10K+', label: 'Active Jobs' },
    { number: '50K+', label: 'Students Helped' },
    { number: '95%', label: 'Satisfaction Rate' }
  ];

  const testimonials = [
    {
      name: 'Arjun Mehta',
      college: 'IIT Delhi',
      company: 'Google',
      image: '👨‍💻',
      quote: 'PlacementAI helped me discover off-campus opportunities I would have missed. The AI matching was incredibly accurate!'
    },
    {
      name: 'Sneha Reddy',
      college: 'BITS Pilani',
      company: 'Microsoft',
      image: '👩‍💻',
      quote: 'The resume analyzer and interview prep features were game-changers. Got placed at Microsoft within 2 months!'
    },
    {
      name: 'Ravi Kumar',
      college: 'NIT Trichy',
      company: 'Amazon',
      image: '👨‍🎓',
      quote: 'Email automation saved me hours of work. The AI drafted perfect emails that got responses from recruiters.'
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950 transition-colors duration-200">
      {/* Navigation */}
      <nav className="bg-white dark:bg-dark-900 shadow-sm dark:shadow-dark-900 border-b border-gray-100 dark:border-dark-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">P</span>
            </div>
            <span className="ml-3 text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              PlacementAI
            </span>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-500 dark:text-dark-400 hover:text-gray-700 dark:hover:text-dark-200 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
            </button>
            {user ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-primary flex items-center text-sm sm:text-base"
              >
                Go to Dashboard
                <ArrowRightIcon className="h-5 w-5 ml-2" />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm sm:text-base">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm sm:text-base">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="gradient-dark dark:bg-dark-950 text-white py-16 sm:py-20 lg:py-24 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center px-4 py-2 bg-white/10 dark:bg-white/5 rounded-full mb-6">
              <SparklesIcon className="h-5 w-5 mr-2 text-yellow-400" />
              <span className="text-sm">AI-Powered Placement Platform</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Your Placement,
              <br />
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Our AI Agent
              </span>
            </h1>
            
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-10 px-4">
              Student sirf profile banaye. Baaki placement process AI handle kare.
              Discover jobs, prepare for interviews, automate emails — all powered by AI.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                to="/register"
                className="px-6 sm:px-8 py-3 sm:py-4 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-gray-100 transition-all flex items-center justify-center shadow-lg"
              >
                <RocketLaunchIcon className="h-5 w-5 mr-2" />
                Start Free Today
              </Link>
              <Link
                to="/jobs"
                className="px-6 sm:px-8 py-3 sm:py-4 bg-white/10 text-white rounded-xl font-semibold hover:bg-white/20 transition-all border border-white/20"
              >
                Browse Jobs
              </Link>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 mt-16"
          >
            {stats.map((stat, index) => (
              <motion.div key={index} variants={itemVariants} className="text-center">
                <div className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                  {stat.number}
                </div>
                <div className="text-gray-400 mt-1 text-sm sm:text-base">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-dark-50 mb-4">
              Everything You Need to Get Placed
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-dark-300 max-w-3xl mx-auto">
              From job discovery to interview preparation, our AI handles every step of your placement journey.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
          >
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className="bg-white dark:bg-dark-800 rounded-2xl p-6 shadow-lg dark:shadow-dark-900 hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-dark-700 card-hover"
                >
                  <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-dark-300">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-16 sm:py-20 px-4 bg-gray-50 dark:bg-dark-900">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-dark-50 mb-4">
              How PlacementAI Works
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-dark-300">
              Three simple steps to kickstart your placement journey
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { num: '1', title: 'Create Your Profile', desc: 'Add your details, skills, resume, and preferences. Our AI learns what you\'re looking for.', color: 'from-indigo-500 to-indigo-600' },
              { num: '2', title: 'AI Discovers Jobs', desc: 'Our AI scans thousands of companies daily and sends you personalized job matches.', color: 'from-purple-500 to-purple-600' },
              { num: '3', title: 'Apply & Track', desc: 'Apply with AI-assisted emails, track your progress, and prepare for interviews.', color: 'from-indigo-500 to-indigo-600' }
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="text-center"
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${step.color} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                  <span className="text-white text-2xl font-bold">{step.num}</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-2">{step.title}</h3>
                <p className="text-gray-600 dark:text-dark-300 max-w-xs mx-auto">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 sm:py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-dark-50 mb-4">
              Success Stories
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-dark-300">
              Join thousands of students who got placed with PlacementAI
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-dark-800 rounded-2xl p-6 shadow-lg dark:shadow-dark-900 border border-gray-100 dark:border-dark-700"
              >
                <div className="flex items-center mb-4">
                  <div className="text-4xl mr-4">{testimonial.image}</div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-dark-50">{testimonial.name}</p>
                    <p className="text-sm text-gray-500 dark:text-dark-400">{testimonial.college}</p>
                    <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">
                      Placed at {testimonial.company}
                    </p>
                  </div>
                </div>
                <p className="text-gray-600 dark:text-dark-300 italic">"{testimonial.quote}"</p>
                <div className="flex mt-4">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="h-5 w-5 text-yellow-400" />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="gradient-primary dark:from-indigo-800 dark:to-purple-900 py-16 sm:py-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto text-center"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Get Placed?
          </h2>
          <p className="text-lg sm:text-xl text-indigo-100 mb-8">
            Join PlacementAI today and let our AI agent handle your placement journey.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-6 sm:px-8 py-3 sm:py-4 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-gray-100 transition-all shadow-lg"
          >
            Get Started for Free
            <ArrowRightIcon className="h-5 w-5 ml-2" />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-dark-950 text-gray-400 py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">P</span>
            </div>
            <span className="ml-2 text-xl font-bold text-white">PlacementAI</span>
          </div>
          <p className="mb-4">Your AI-powered placement companion</p>
          <p className="text-sm">© {new Date().getFullYear()} PlacementAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
