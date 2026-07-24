import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
  StarIcon
} from '@heroicons/react/24/outline';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      icon: SparklesIcon,
      title: 'AI Job Discovery',
      description: 'AI automatically scans 5000+ company career pages and finds the best opportunities matching your profile.',
      color: 'bg-purple-100 text-purple-600'
    },
    {
      icon: BriefcaseIcon,
      title: 'Smart Matching',
      description: 'Get personalized job recommendations based on your skills, CGPA, branch, and preferences.',
      color: 'bg-blue-100 text-blue-600'
    },
    {
      icon: AcademicCapIcon,
      title: 'Resume Intelligence',
      description: 'AI-powered ATS scoring, resume improvement suggestions, and auto-selection for each job.',
      color: 'bg-green-100 text-green-600'
    },
    {
      icon: EnvelopeIcon,
      title: 'Email Automation',
      description: 'Generate personalized emails, track responses, and never miss a follow-up.',
      color: 'bg-orange-100 text-orange-600'
    },
    {
      icon: ChartBarIcon,
      title: 'Interview Prep',
      description: 'Company-specific OA patterns, previous questions, and AI mock interviews.',
      color: 'bg-red-100 text-red-600'
    },
    {
      icon: BellIcon,
      title: 'Smart Notifications',
      description: 'Never miss a deadline. Get real-time alerts for hiring, OA schedules, and interview reminders.',
      color: 'bg-indigo-100 text-indigo-600'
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

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">P</span>
            </div>
            <span className="ml-3 text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              PlacementAI
            </span>
          </div>
          <div className="flex items-center space-x-4">
            {user ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-primary flex items-center"
              >
                Go to Dashboard
                <ArrowRightIcon className="h-5 w-5 ml-2" />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="gradient-dark text-white py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full mb-6">
            <SparklesIcon className="h-5 w-5 mr-2 text-yellow-400" />
            <span className="text-sm">AI-Powered Placement Platform</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            Your Placement,
            <br />
            <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Our AI Agent
            </span>
          </h1>
          
          <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-10">
            Student sirf profile banaye. Baaki placement process AI handle kare.
            Discover jobs, prepare for interviews, automate emails — all powered by AI.
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/register"
              className="px-8 py-4 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-gray-100 transition-all flex items-center justify-center"
            >
              <RocketLaunchIcon className="h-5 w-5 mr-2" />
              Start Free Today
            </Link>
            <Link
              to="/jobs"
              className="px-8 py-4 bg-white/10 text-white rounded-xl font-semibold hover:bg-white/20 transition-all border border-white/20"
            >
              Browse Jobs
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-16">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                  {stat.number}
                </div>
                <div className="text-gray-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Get Placed
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From job discovery to interview preparation, our AI handles every step of your placement journey.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 card-hover"
                >
                  <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How PlacementAI Works
            </h2>
            <p className="text-xl text-gray-600">
              Three simple steps to kickstart your placement journey
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-bold">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Create Your Profile</h3>
              <p className="text-gray-600">
                Add your details, skills, resume, and preferences. Our AI learns what you're looking for.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-bold">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">AI Discovers Jobs</h3>
              <p className="text-gray-600">
                Our AI scans thousands of companies daily and sends you personalized job matches.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-bold">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Apply & Track</h3>
              <p className="text-gray-600">
                Apply with AI-assisted emails, track your progress, and prepare for interviews.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Success Stories
            </h2>
            <p className="text-xl text-gray-600">
              Join thousands of students who got placed with PlacementAI
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
              >
                <div className="flex items-center mb-4">
                  <div className="text-4xl mr-4">{testimonial.image}</div>
                  <div>
                    <p className="font-semibold text-gray-900">{testimonial.name}</p>
                    <p className="text-sm text-gray-500">{testimonial.college}</p>
                    <p className="text-sm text-indigo-600 font-medium">
                      Placed at {testimonial.company}
                    </p>
                  </div>
                </div>
                <p className="text-gray-600 italic">"{testimonial.quote}"</p>
                <div className="flex mt-4">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="gradient-primary py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Get Placed?
          </h2>
          <p className="text-xl text-indigo-100 mb-8">
            Join PlacementAI today and let our AI agent handle your placement journey.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-8 py-4 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-gray-100 transition-all"
          >
            Get Started for Free
            <ArrowRightIcon className="h-5 w-5 ml-2" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 px-4">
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
