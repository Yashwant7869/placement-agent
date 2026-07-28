const Email = require('../models/Email');
const User = require('../models/User');
const Job = require('../models/Job');
const geminiAI = require('../services/geminiAI');

// @desc    Get all emails for user
// @route   GET /api/email
exports.getEmails = async (req, res, next) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    
    const query = { user: req.user.id };
    if (status) query.status = status;
    if (type) query.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [emails, total] = await Promise.all([
      Email.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('job', 'title company'),
      Email.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: emails,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate AI email draft using Gemini
// @route   POST /api/email/draft
exports.generateDraft = async (req, res, next) => {
  try {
    const { jobId, type, recipientName, recipientEmail, customMessage } = req.body;

    const user = await User.findById(req.user.id);
    let job = null;
    if (jobId) {
      job = await Job.findById(jobId);
    }

    const availableContacts = Array.isArray(job?.contactEmails) ? job.contactEmails : [];
    const primaryContact = availableContacts.find(contact => contact.email === job?.applicationEmail) || availableContacts[0];
    const resolvedRecipient = recipientEmail || job?.applicationEmail || primaryContact?.email || '';
    const resolvedRecipientName = recipientName || primaryContact?.name || primaryContact?.role || '';

    if (!resolvedRecipient) {
      return res.status(400).json({
        success: false,
        error: 'Recipient email is required. Pick a job with discovered public contacts or enter one manually.'
      });
    }

    // Use Gemini AI to generate email
    const emailContent = await geminiAI.generateEmail(type || 'application', {
      senderName: user.name,
      senderCollege: user.college,
      senderBranch: user.branch,
      senderSkills: user.skills,
      company: job?.company,
      jobTitle: job?.title,
      recipientName: resolvedRecipientName,
      customMessage: customMessage
    });

    // Create email draft
    const email = await Email.create({
      user: req.user.id,
      type: type || 'application',
      to: resolvedRecipient,
      from: user.email,
      subject: emailContent.subject,
      body: emailContent.body,
      status: 'draft',
      job: jobId || null,
      company: job?.company,
      recruiterName: resolvedRecipientName,
      recruiterEmail: resolvedRecipient,
      aiGenerated: true,
      aiModel: geminiAI.modelName || 'gemini-2.5-flash',
      attachments: (() => {
        const resumeVersions = user.resumeVersions || [];
        // Handle case where resumeVersions might contain stringified JSON instead of objects
        const parseResume = (rv) => {
          if (typeof rv === 'string') {
            try {
              return JSON.parse(rv);
            } catch {
              return null;
            }
          }
          return rv;
        };
        const activeResume = resumeVersions.map(parseResume).find(rv => rv && rv.isActive);
        if (!activeResume || !activeResume.fileUrl) return [];
        return [{
          name: activeResume.name || 'resume',
          url: activeResume.fileUrl,
          type: 'application/pdf'
        }];
      })(),
      metadata: {
        tips: emailContent.tips
      }
    });

    // Award points
    user.gamification.points += 5;
    await user.save();

    res.status(200).json({
      success: true,
      data: email,
      tips: emailContent.tips,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate multiple email variations
// @route   POST /api/email/variations
exports.generateVariations = async (req, res, next) => {
  try {
    const { jobId, type, count = 3 } = req.body;

    const user = await User.findById(req.user.id);
    let job = null;
    if (jobId) {
      job = await Job.findById(jobId);
    }

    const variations = [];
    
    for (let i = 0; i < Math.min(count, 5); i++) {
      const emailContent = await geminiAI.generateEmail(type || 'application', {
        senderName: user.name,
        senderCollege: user.college,
        senderBranch: user.branch,
        senderSkills: user.skills,
        company: job?.company,
        jobTitle: job?.title,
        recipientName: req.body.recipientName,
        customMessage: `Variation ${i + 1}: ${req.body.customMessage || 'Generate a unique version'}`
      });

      variations.push(emailContent);
    }

    res.status(200).json({
      success: true,
      data: variations,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Improve existing email
// @route   POST /api/email/improve/:id
exports.improveEmail = async (req, res, next) => {
  try {
    const email = await Email.findOne({ _id: req.params.id, user: req.user.id });

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    const systemPrompt = `You are a professional email editor. Improve the given email to make it more effective, 
    professional, and impactful while maintaining the original intent. Always respond in valid JSON format.`;

    const prompt = `Improve this email:

Subject: ${email.subject}
Body: ${email.body}

Provide an improved version with:
1. Better subject line
2. More professional tone
3. Clearer structure
4. Stronger call to action

Return as JSON: { "subject": "<improved subject>", "body": "<improved body>", "changes": [<list of changes made>] }`;

    const improved = await geminiAI.generateJSON(prompt, systemPrompt);

    if (improved) {
      res.status(200).json({
        success: true,
        data: {
          original: { subject: email.subject, body: email.body },
          improved: improved,
          aiPowered: true
        }
      });
    } else {
      res.status(200).json({
        success: true,
        data: {
          original: { subject: email.subject, body: email.body },
          improved: null,
          aiPowered: false,
          message: 'AI improvement unavailable, showing original'
        }
      });
    }
  } catch (err) {
    next(err);
  }
};

// @desc    Update email draft
// @route   PUT /api/email/:id
exports.updateEmail = async (req, res, next) => {
  try {
    const email = await Email.findOne({ _id: req.params.id, user: req.user.id });

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    const { to, subject, body, scheduledAt, notes } = req.body;

    if (to) email.to = to;
    if (subject) email.subject = subject;
    if (body) email.body = body;
    if (scheduledAt) {
      email.scheduledAt = scheduledAt;
      email.status = 'scheduled';
    }
    if (notes) email.notes = notes;

    await email.save();

    res.status(200).json({
      success: true,
      data: email
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Send email
// @route   POST /api/email/:id/send
exports.sendEmail = async (req, res, next) => {
  try {
    const email = await Email.findOne({ _id: req.params.id, user: req.user.id });

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    if (email.status === 'sent') {
      return res.status(400).json({
        success: false,
        error: 'Email already sent'
      });
    }

    if (!email.to) {
      return res.status(400).json({
        success: false,
        error: 'This draft has no recipient. Add a recipient email before sending.'
      });
    }

    // Real delivery requires SMTP credentials — never fake a "sent" status.
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(503).json({
        success: false,
        error: 'Email delivery is not configured on the server. Set SMTP_HOST, SMTP_USER and SMTP_PASS in the backend .env to send real emails.'
      });
    }

    const nodemailer = require('nodemailer');
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      const path = require('path');
      const fs = require('fs');
      const attachments = (email.attachments || [])
        .map(file => ({
          filename: file.name,
          path: path.resolve(__dirname, '..', (file.url || '').replace(/^\/+/, '')),
          contentType: file.type
        }))
        .filter(att => att.path && fs.existsSync(att.path));
      await transporter.sendMail({ from: email.from, to: email.to, subject: email.subject, text: email.body, attachments });
    } catch (sendErr) {
      console.error('❌ SMTP send failed:', sendErr.message);
      return res.status(502).json({
        success: false,
        error: `Failed to deliver email: ${sendErr.message}. The draft was kept so you can retry.`
      });
    }

    email.status = 'sent';
    email.sentAt = new Date();
    await email.save();

    // Award points
    const user = await User.findById(req.user.id);
    user.gamification.points += 10;
    await user.save();

    res.status(200).json({
      success: true,
      data: email,
      message: 'Email sent successfully'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete email
// @route   DELETE /api/email/:id
exports.deleteEmail = async (req, res, next) => {
  try {
    const email = await Email.findOneAndDelete({ _id: req.params.id, user: req.user.id });

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Email deleted'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Set follow-up reminder
// @route   POST /api/email/:id/follow-up
exports.setFollowUp = async (req, res, next) => {
  try {
    const { reminderDate, notes } = req.body;

    const email = await Email.findOne({ _id: req.params.id, user: req.user.id });

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    email.followUpReminder = reminderDate;
    if (notes) email.notes = notes;
    await email.save();

    res.status(200).json({
      success: true,
      data: email,
      message: 'Follow-up reminder set'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get email stats
// @route   GET /api/email/stats
exports.getEmailStats = async (req, res, next) => {
  try {
    const stats = await Email.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const typeStats = await Email.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    const aiStats = await Email.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$aiGenerated',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: { 
        byStatus: stats, 
        byType: typeStats,
        byAI: aiStats
      }
    });
  } catch (err) {
    next(err);
  }
};
