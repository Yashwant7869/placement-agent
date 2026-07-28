const { GoogleGenerativeAI } = require('@google/generative-ai');

class GeminiAIService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.genAI = null;
    this.model = null;
    this.modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    this.initialized = false;
  }

  // Initialize Gemini AI
  initialize() {
    if (this.initialized) return;

    if (!this.apiKey) {
      console.warn('⚠️ GEMINI_API_KEY not set. AI features will use fallback responses.');
      return;
    }

    try {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      // Using modern Flash model with automatic fallback across supported model versions
      this.modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      this.model = this.genAI.getGenerativeModel({ model: this.modelName });
      this.initialized = true;
      console.log(`✅ Gemini AI initialized successfully (${this.modelName})`);
    } catch (error) {
      console.error('❌ Failed to initialize Gemini AI:', error.message);
    }
  }

  // Check if AI is available
  isAvailable() {
    return this.initialized && this.model !== null;
  }

  // Generic text generation
  async generate(prompt, systemPrompt = null) {
    this.initialize();

    if (!this.isAvailable()) {
      return this.getFallbackResponse(prompt);
    }

    const fullPrompt = systemPrompt 
      ? `${systemPrompt}\n\nUser: ${prompt}` 
      : prompt;

    const candidateModels = [
      this.modelName,
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-flash-latest',
      'gemini-1.5-flash-latest',
      'gemini-1.5-flash'
    ].filter((model, idx, arr) => arr.indexOf(model) === idx);

    for (const modelName of candidateModels) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        if (this.modelName !== modelName) {
          console.log(`🔄 Switched active Gemini model to: ${modelName}`);
          this.modelName = modelName;
          this.model = model;
        }
        return response.text();
      } catch (error) {
        const isNotFound = error.message && (
          error.message.includes('404') ||
          error.message.includes('not found') ||
          error.message.includes('not supported for generateContent') ||
          error.message.includes('is not found for API version')
        );
        if (isNotFound && modelName !== candidateModels[candidateModels.length - 1]) {
          console.warn(`⚠️ Model ${modelName} not available, trying next fallback model...`);
          continue;
        }
        console.error('Gemini API error:', error.message);
        break;
      }
    }

    return this.getFallbackResponse(prompt);
  }

  // Generate JSON response
  async generateJSON(prompt, systemPrompt = null) {
    const jsonPrompt = `${prompt}\n\nIMPORTANT: Return ONLY valid JSON. No markdown, no code blocks, no explanations. Just the raw JSON object.`;
    
    const response = await this.generate(jsonPrompt, systemPrompt);
    
    try {
      // Try to parse as-is first
      return JSON.parse(response);
    } catch {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/) || response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  // Resume Analysis
  async analyzeResume(resumeText, userProfile) {
    const systemPrompt = `You are an expert ATS (Applicant Tracking System) analyzer and career coach. 
Analyze resumes and provide detailed, actionable feedback.
Always respond in valid JSON format.`;

    const prompt = `Analyze this resume and provide detailed feedback.

Resume Content:
${resumeText || 'No resume content provided'}

Candidate Profile:
- Name: ${userProfile.name}
- College: ${userProfile.college}
- Branch: ${userProfile.branch}
- CGPA: ${userProfile.cgpa}
- Skills: ${(userProfile.skills || []).join(', ')}
- Target Role: ${userProfile.targetRole || 'Software Engineer'}

Provide analysis in this exact JSON format:
{
  "atsScore": <number 0-100>,
  "formatScore": <number 0-100>,
  "contentScore": <number 0-100>,
  "impactScore": <number 0-100>,
  "strengths": [<list of 4-5 strengths>],
  "weaknesses": [<list of 4-5 areas to improve>],
  "keywordMatches": {
    "found": [<list of keywords found in resume>],
    "missing": [<list of important keywords missing>]
  },
  "suggestions": [
    {
      "section": "<section name>",
      "suggestion": "<specific suggestion>",
      "priority": "<high|medium|low>"
    }
  ],
  "improvedSummary": "<an improved professional summary>"
}`;

    const result = await this.generateJSON(prompt, systemPrompt);
    
    if (result) {
      return result;
    }

    // Fallback response
    return this.getDefaultResumeAnalysis();
  }

  // Generate Email Draft
  async generateEmail(type, context) {
    const systemPrompt = `You are a professional email writer specializing in job application communications.
Write clear, concise, and professional emails that make a strong impression.
Always respond in valid JSON format.`;

    const prompt = `Generate a professional ${type} email.

Context:
- Sender: ${context.senderName}
- Sender College: ${context.senderCollege}
- Sender Branch: ${context.senderBranch}
- Sender Skills: ${(context.senderSkills || []).slice(0, 5).join(', ')}
- Company: ${context.company || 'the company'}
- Job Title: ${context.jobTitle || 'the position'}
- Recipient: ${context.recipientName || 'Hiring Manager'}
- Custom Message: ${context.customMessage || 'None'}

Generate email in this exact JSON format:
{
  "subject": "<email subject line>",
  "body": "<complete email body>",
  "tips": [<array of 2-3 tips for this email>]
}`;

    const result = await this.generateJSON(prompt, systemPrompt);
    
    if (result) {
      return result;
    }

    return this.getDefaultEmail(type, context);
  }

  // Generate Interview Questions
  async generateInterviewQuestions(company, role, category, difficulty) {
    const systemPrompt = `You are a senior technical interviewer at a top tech company.
Generate realistic interview questions that are commonly asked at ${company || 'top tech companies'}.
Always respond in valid JSON format.`;

    const prompt = `Generate interview preparation questions for:
- Company: ${company || 'Tech Company'}
- Role: ${role || 'Software Engineer'}
- Category: ${category || 'sde'}
- Difficulty: ${difficulty || 'medium'}

Generate 5 technical questions, 3 HR questions, and 2 coding problems.

Return in this exact JSON format:
{
  "technical": [
    {
      "question": "<question>",
      "type": "technical",
      "difficulty": "<easy|medium|hard>",
      "hints": [<1-2 hints>],
      "expectedAnswer": "<brief expected answer>"
    }
  ],
  "hr": [
    {
      "question": "<HR question>",
      "type": "hr",
      "tips": "<how to answer this question>"
    }
  ],
  "coding": [
    {
      "question": "<coding problem description>",
      "difficulty": "<easy|medium|hard>",
      "hints": [<hints>],
      "approach": "<brief approach>"
    }
  ],
  "oaPattern": {
    "sections": [<sections>],
    "duration": "<duration>",
    "difficulty": "<difficulty level>",
    "platform": "<platform name>"
  },
  "tips": [<5 interview tips specific to this company>]
}`;

    const result = await this.generateJSON(prompt, systemPrompt);
    
    if (result) {
      return result;
    }

    return this.getDefaultInterviewQuestions(category);
  }

  // Generate Mock Interview
  async generateMockInterview(category, difficulty, userProfile) {
    const systemPrompt = `You are conducting a mock interview. Ask questions one at a time and provide feedback.
Be encouraging but honest. Help the candidate improve.`;

    const prompt = `Generate a complete mock interview for:
- Candidate: ${userProfile.name}
- Skills: ${(userProfile.skills || []).join(', ')}
- Category: ${category || 'sde'}
- Difficulty: ${difficulty || 'medium'}

Create a structured mock interview with 5 questions covering technical, behavioral, and coding.

Return in this exact JSON format:
{
  "duration": "45 minutes",
  "instructions": [<instructions for the mock interview>],
  "questions": {
    "technical": [
      {
        "question": "<question>",
        "followUp": "<follow-up question>",
        "evaluationCriteria": "<what to evaluate>"
      }
    ],
    "behavioral": [
      {
        "question": "<behavioral question>",
        "starMethod": "<hint to use STAR method>"
      }
    ],
    "coding": [
      {
        "question": "<coding problem>",
        "difficulty": "<difficulty>",
        "testCases": [<sample test cases>]
      }
    ]
  },
  "scoringRubric": {
    "technical": "<criteria>",
    "communication": "<criteria>",
    "problemSolving": "<criteria>"
  }
}`;

    const result = await this.generateJSON(prompt, systemPrompt);
    
    if (result) {
      return result;
    }

    return this.getDefaultMockInterview(category, difficulty);
  }

  // Resume Improvement Suggestions
  async getResumeImprovements(userProfile, targetRole, targetCompany) {
    const systemPrompt = `You are a resume expert who has helped thousands of students get placed at top companies.
Provide specific, actionable suggestions to improve resumes.
Always respond in valid JSON format.`;

    const prompt = `Provide resume improvement suggestions for:

Profile:
- Name: ${userProfile.name}
- College: ${userProfile.college}
- Branch: ${userProfile.branch}
- CGPA: ${userProfile.cgpa}
- Skills: ${(userProfile.skills || []).join(', ')}
- Projects: ${(userProfile.projects || []).join(', ')}
- Experience: ${userProfile.experience || 'Fresher'}

Target Role: ${targetRole || 'Software Engineer'}
Target Company: ${targetCompany || 'Tech Company'}

Return in this exact JSON format:
{
  "targetRole": "${targetRole || 'Software Engineer'}",
  "recommendations": [
    {
      "category": "<category name>",
      "items": [<specific suggestions>]
    }
  ],
  "keywords": [<important keywords to include>],
  "powerVerbs": [<strong action verbs to use>],
  "projectSuggestions": [<project ideas that would strengthen the resume>],
  "templateSuggestions": [
    {
      "name": "<template name>",
      "description": "<description>",
      "bestFor": "<best for what type of role>"
    }
  ]
}`;

    const result = await this.generateJSON(prompt, systemPrompt);
    
    if (result) {
      return result;
    }

    return this.getDefaultImprovements(targetRole);
  }

  // Career Coach Advice
  async getCareerAdvice(userProfile, question) {
    const systemPrompt = `You are an experienced career coach and placement advisor for Indian engineering students.
Provide practical, actionable advice. Be encouraging but realistic.
Use Indian context (IITs, NITs, semesters, campus placements, etc.).`;

    const prompt = `Student Profile:
- Name: ${userProfile.name}
- College: ${userProfile.college}
- Branch: ${userProfile.branch}
- Year: ${userProfile.graduationYear}
- CGPA: ${userProfile.cgpa}
- Skills: ${(userProfile.skills || []).join(', ')}

Question: ${question}

Provide detailed, helpful advice. Include specific steps and resources.`;

    return await this.generate(prompt, systemPrompt);
  }

  // Salary Negotiation Tips
  async getSalaryNegotiationTips(company, role, offeredSalary, userProfile) {
    const systemPrompt = `You are a salary negotiation expert familiar with Indian tech industry compensation.
Provide practical negotiation strategies.`;

    const prompt = `Help with salary negotiation:
- Company: ${company}
- Role: ${role}
- Offered Package: ${offeredSalary || 'Not specified'}
- Candidate Skills: ${(userProfile.skills || []).join(', ')}
- College: ${userProfile.college}

Provide negotiation tips, market data insights, and scripts for the conversation.
Format as JSON with sections: marketData, strategies, scripts, dos, donts`;

    const result = await this.generateJSON(prompt, systemPrompt);
    return result || {
      marketData: 'Research average salary for this role on Glassdoor, AmbitionBox',
      strategies: ['Know your worth', 'Have competing offers', 'Negotiate total compensation'],
      scripts: ['I appreciate the offer. Based on my research and skills, I was expecting...'],
      dos: ['Be polite', 'Show enthusiasm', 'Have data ready'],
      donts: ['Give ultimatum', 'Lie about other offers', 'Accept immediately']
    };
  }

  // LinkedIn Profile Optimization
  async optimizeLinkedIn(userProfile) {
    const systemPrompt = `You are a LinkedIn optimization expert. Help students create compelling LinkedIn profiles.`;

    const prompt = `Optimize LinkedIn profile for:
- Name: ${userProfile.name}
- College: ${userProfile.college}
- Branch: ${userProfile.branch}
- Skills: ${(userProfile.skills || []).join(', ')}
- Experience: ${userProfile.experience || 'Student'}

Provide suggestions for: headline, about section, experience descriptions, skills endorsements.
Format as JSON with sections: headline, about, experienceTips, skillsRecommendations, generalTips`;

    const result = await this.generateJSON(prompt, systemPrompt);
    return result || {
      headline: `${userProfile.branch} Student at ${userProfile.college} | ${(userProfile.skills || []).slice(0, 3).join(' | ')}`,
      about: 'Passionate engineering student seeking opportunities...',
      experienceTips: ['Use action verbs', 'Quantify achievements', 'Focus on impact'],
      skillsRecommendations: (userProfile.skills || []).slice(0, 10),
      generalTips: ['Add a professional photo', 'Get recommendations', 'Post regularly']
    };
  }

  // Cover Letter Generator
  async generateCoverLetter(userProfile, job) {
    const systemPrompt = `You are a professional cover letter writer. Create compelling, personalized cover letters.`;

    const prompt = `Generate a cover letter for:

Applicant:
- Name: ${userProfile.name}
- College: ${userProfile.college}
- Branch: ${userProfile.branch}
- Skills: ${(userProfile.skills || []).join(', ')}

Job:
- Title: ${job.title}
- Company: ${job.company}
- Description: ${job.description?.substring(0, 500)}

Create a professional cover letter that:
1. Shows enthusiasm for the role
2. Highlights relevant skills
3. Demonstrates knowledge of the company
4. Ends with a strong call to action

Return as JSON: { "coverLetter": "<full cover letter>", "tips": [<tips>] }`;

    const result = await this.generateJSON(prompt, systemPrompt);
    return result || {
      coverLetter: `Dear Hiring Manager,\n\nI am writing to express my interest in the ${job.title} position at ${job.company}...`,
      tips: ['Customize for each application', 'Keep it under one page', 'Proofread carefully']
    };
  }

  // Portfolio Review
  async reviewPortfolio(portfolioUrl, userProfile) {
    const systemPrompt = `You are a portfolio review expert for tech professionals.`;

    const prompt = `Review portfolio for student:
- Name: ${userProfile.name}
- Skills: ${(userProfile.skills || []).join(', ')}
- Portfolio URL: ${portfolioUrl || 'Not provided'}

Provide general portfolio review advice including: what to include, design tips, project presentation, and common mistakes.
Format as JSON with sections: structure, design, projects, content, mistakes`;

    const result = await this.generateJSON(prompt, systemPrompt);
    return result || {
      structure: ['Hero section with intro', 'Projects section', 'Skills section', 'Contact section'],
      design: ['Clean and minimal', 'Mobile responsive', 'Fast loading', 'Consistent theme'],
      projects: ['Show 3-5 best projects', 'Include live links', 'Explain your role', 'Show tech stack'],
      content: ['Write clear descriptions', 'Use metrics', 'Show problem-solving', 'Keep it updated'],
      mistakes: ['Too many projects', 'No live demos', 'Poor mobile experience', 'No contact info']
    };
  }

  // Fallback responses when AI is not available
  getFallbackResponse(prompt) {
    return 'I apologize, but I am unable to process this request at the moment. Please try again later or contact support.';
  }

  getDefaultResumeAnalysis() {
    return {
      atsScore: 72,
      formatScore: 75,
      contentScore: 70,
      impactScore: 68,
      strengths: [
        'Clear contact information section',
        'Technical skills are listed',
        'Education details are present',
        'Projects section exists'
      ],
      weaknesses: [
        'Add more quantifiable achievements',
        'Include relevant keywords for ATS',
        'Improve action verbs in experience section',
        'Add links to projects/GitHub'
      ],
      keywordMatches: {
        found: ['JavaScript', 'React', 'Node.js', 'Python'],
        missing: ['TypeScript', 'AWS', 'Docker', 'System Design', 'CI/CD']
      },
      suggestions: [
        {
          section: 'Skills',
          suggestion: 'Add cloud technologies (AWS/GCP) and DevOps tools',
          priority: 'high'
        },
        {
          section: 'Experience',
          suggestion: 'Use metrics: "Improved performance by 40%" instead of "Improved performance"',
          priority: 'high'
        },
        {
          section: 'Projects',
          suggestion: 'Add GitHub links and live demo URLs for each project',
          priority: 'medium'
        }
      ]
    };
  }

  getDefaultEmail(type, context) {
    const templates = {
      application: {
        subject: `Application for ${context.jobTitle || 'Position'} - ${context.senderName}`,
        body: `Dear ${context.recipientName || 'Hiring Manager'},

I am writing to express my interest in the ${context.jobTitle || 'position'} at ${context.company || 'your esteemed organization'}.

I am currently pursuing my degree at ${context.senderCollege || 'my university'} in ${context.senderBranch || 'my field'}, and I believe my skills in ${(context.senderSkills || []).slice(0, 5).join(', ')} make me a strong candidate for this role.

${context.customMessage || 'I am eager to contribute to your team and grow professionally.'}

I have attached my resume for your review. I would welcome the opportunity to discuss how my background and skills would be a good fit for your team.

Thank you for considering my application.

Best regards,
${context.senderName}`,
        tips: ['Customize for each company', 'Attach resume as PDF', 'Follow up after 1 week']
      },
      'follow-up': {
        subject: `Following Up - ${context.jobTitle || 'Application'} at ${context.company || 'Your Company'}`,
        body: `Dear ${context.recipientName || 'Hiring Manager'},

I hope this email finds you well. I am writing to follow up on my application for the ${context.jobTitle || 'position'} at ${context.company || 'your organization'}.

I remain very interested in this opportunity and would appreciate any updates regarding the status of my application.

Please let me know if there is any additional information I can provide.

Thank you for your time.

Best regards,
${context.senderName}`,
        tips: ['Wait at least 5-7 days before following up', 'Keep it brief', 'Be polite and professional']
      },
      'thank-you': {
        subject: `Thank You - ${context.jobTitle || 'Interview'} Discussion`,
        body: `Dear ${context.recipientName || 'Interviewer'},

Thank you for taking the time to speak with me about the ${context.jobTitle || 'position'} at ${context.company || 'your organization'}.

I enjoyed learning more about the role and the team. Our conversation reinforced my enthusiasm for the opportunity.

Please don't hesitate to reach out if you need any additional information.

Thank you again for your time.

Best regards,
${context.senderName}`,
        tips: ['Send within 24 hours of interview', 'Mention something specific from the conversation', 'Keep it concise']
      }
    };

    return templates[type] || templates.application;
  }

  getDefaultInterviewQuestions(category) {
    const questions = {
      sde: {
        technical: [
          { question: 'Explain the difference between REST and GraphQL', type: 'technical', difficulty: 'medium', hints: ['Think about data fetching patterns'], expectedAnswer: 'REST uses multiple endpoints, GraphQL uses single endpoint with queries' },
          { question: 'What is the time complexity of quicksort?', type: 'technical', difficulty: 'medium', hints: ['Consider best, average, and worst cases'], expectedAnswer: 'O(n log n) average, O(n²) worst case' },
          { question: 'Explain SOLID principles', type: 'technical', difficulty: 'medium', hints: ['Each letter stands for a principle'], expectedAnswer: 'Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion' },
          { question: 'What are microservices?', type: 'technical', difficulty: 'medium', hints: ['Think about monolith vs microservices'], expectedAnswer: 'Architecture where application is split into small, independent services' },
          { question: 'Explain database indexing', type: 'technical', difficulty: 'hard', hints: ['Think about B-trees and query optimization'], expectedAnswer: 'Data structure that improves query speed at cost of storage and write speed' }
        ],
        hr: [
          { question: 'Tell me about yourself', type: 'hr', tips: 'Keep it professional, 2 minutes, focus on education and relevant experience' },
          { question: 'Why do you want to work here?', type: 'hr', tips: 'Research the company, connect your goals with their mission' },
          { question: 'What are your strengths?', type: 'hr', tips: 'Give specific examples, relate to the job requirements' }
        ],
        coding: [
          { question: 'Implement a function to reverse a linked list', difficulty: 'medium', hints: ['Use three pointers: prev, current, next'], approach: 'Iterative approach with O(n) time and O(1) space' },
          { question: 'Find the maximum subarray sum (Kadane\'s Algorithm)', difficulty: 'medium', hints: ['Track current sum and maximum sum'], approach: 'Dynamic programming approach with O(n) time' }
        ],
        oaPattern: { sections: ['Coding', 'Aptitude', 'Technical MCQ'], duration: '2-3 hours', difficulty: 'Medium-Hard', platform: 'HackerRank/AMCAT' },
        tips: ['Practice LeetCode medium problems', 'Study System Design basics', 'Prepare behavioral questions', 'Review DSA fundamentals', 'Mock interviews with friends']
      },
      'data-science': {
        technical: [
          { question: 'Explain bias-variance tradeoff', type: 'technical', difficulty: 'medium', hints: [], expectedAnswer: '' },
          { question: 'How do you handle missing data?', type: 'technical', difficulty: 'medium', hints: [], expectedAnswer: '' },
          { question: 'What is cross-validation?', type: 'technical', difficulty: 'medium', hints: [], expectedAnswer: '' }
        ],
        hr: [
          { question: 'Tell me about yourself', type: 'hr', tips: 'Focus on data science journey and projects' },
          { question: 'Why data science?', type: 'hr', tips: 'Show passion for data and problem-solving' }
        ],
        coding: [
          { question: 'Implement linear regression from scratch', difficulty: 'medium', hints: [], approach: '' }
        ],
        oaPattern: { sections: ['Statistics', 'ML Concepts', 'Coding'], duration: '2 hours', difficulty: 'Medium', platform: 'HackerRank' },
        tips: ['Practice SQL queries', 'Study ML algorithms', 'Work on Kaggle projects']
      }
    };

    return questions[category] || questions.sde;
  }

  getDefaultMockInterview(category, difficulty) {
    return {
      duration: '45 minutes',
      instructions: [
        'Answer each question thoughtfully',
        'Use the STAR method for behavioral questions',
        'For coding questions, explain your approach before coding',
        'Take your time to think before answering',
        'Ask clarifying questions when needed'
      ],
      questions: {
        technical: [
          { question: 'Design a URL shortening service like bit.ly', followUp: 'How would you handle high traffic?', evaluationCriteria: 'System design thinking, scalability awareness' },
          { question: 'Explain how React virtual DOM works', followUp: 'What are the performance implications?', evaluationCriteria: 'Frontend knowledge, understanding of rendering' }
        ],
        behavioral: [
          { question: 'Tell me about a challenging project you worked on', starMethod: 'Situation: Set the context, Task: Your responsibility, Action: What you did, Result: Outcome' },
          { question: 'How do you handle disagreements in a team?', starMethod: 'Give a specific example with positive outcome' }
        ],
        coding: [
          { question: 'Given an array of integers, find two numbers that add up to a target', difficulty: 'easy', testCases: ['[2,7,11,15], target=9 → [0,1]', '[3,2,4], target=6 → [1,2]'] }
        ]
      },
      scoringRubric: {
        technical: 'Correctness, depth of knowledge, ability to explain complex concepts',
        communication: 'Clarity, structure, conciseness, active listening',
        problemSolving: 'Approach, edge cases, optimization, testing mindset'
      }
    };
  }

  getDefaultImprovements(targetRole) {
    return {
      targetRole: targetRole || 'Software Engineer',
      recommendations: [
        {
          category: 'Keywords',
          items: ['Add TypeScript and modern frameworks', 'Include cloud platforms (AWS/GCP)', 'Mention CI/CD and DevOps tools']
        },
        {
          category: 'Impact Statements',
          items: ['Use action verbs (Led, Built, Optimized)', 'Add metrics and numbers', 'Show problem-solving process']
        },
        {
          category: 'Projects',
          items: ['Add live demo links', 'Include GitHub repositories', 'Describe tech stack used']
        }
      ],
      keywords: ['React', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'System Design'],
      powerVerbs: ['Developed', 'Implemented', 'Optimized', 'Architected', 'Led', 'Delivered'],
      projectSuggestions: ['Full-stack e-commerce app', 'Real-time chat application', 'API gateway service'],
      templateSuggestions: [
        { name: 'ATS-Friendly', description: 'Clean single-column format', bestFor: 'Large companies with ATS' },
        { name: 'Modern', description: 'Two-column with sidebar', bestFor: 'Startups and creative roles' }
      ]
    };
  }
}

// Create singleton instance
const geminiAI = new GeminiAIService();

module.exports = geminiAI;
