const Notification = require('../models/Notification');
const User = require('../models/User');
const Job = require('../models/Job');
const nodemailer = require('nodemailer');

class NotificationService {
  constructor() {
    // Configure email transporter
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  // Create in-app notification
  async createNotification(userId, notificationData) {
    try {
      const notification = await Notification.create({
        user: userId,
        ...notificationData
      });
      return notification;
    } catch (err) {
      console.error('Error creating notification:', err);
      throw err;
    }
  }

  // Send notification via Socket.IO
  sendRealTimeNotification(io, userId, notification) {
    io.to(`user_${userId}`).emit('notification', notification);
  }

  // Send deadline reminders
  async sendDeadlineReminders(io) {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(23, 59, 59, 999);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Find jobs with deadlines today or tomorrow
      const urgentJobs = await Job.find({
        isActive: true,
        applicationDeadline: {
          $gte: today,
          $lte: tomorrow
        }
      });

      if (urgentJobs.length === 0) return;

      // Find users who have saved or applied to these jobs
      const users = await User.find({
        role: 'student',
        'preferences.notificationEmail': true,
        $or: [
          { savedJobs: { $in: urgentJobs.map(j => j._id) } },
          { 'applications.job': { $in: urgentJobs.map(j => j._id) } }
        ]
      });

      for (const user of users) {
        const userUrgentJobs = urgentJobs.filter(job => 
          user.savedJobs.includes(job._id) || 
          user.applications.some(app => app.job.toString() === job._id.toString())
        );

        if (userUrgentJobs.length > 0) {
          const daysLeft = Math.ceil(
            (new Date(userUrgentJobs[0].applicationDeadline) - new Date()) / (1000 * 60 * 60 * 24)
          );

          // Create notification
          const notification = await this.createNotification(user._id, {
            type: 'deadline-reminder',
            title: `⏰ ${userUrgentJobs.length} Application Deadline${userUrgentJobs.length > 1 ? 's' : ''} ${daysLeft === 0 ? 'Today' : 'Tomorrow'}!`,
            message: `${userUrgentJobs.map(j => `${j.title} at ${j.company}`).join(', ')}`,
            priority: 'urgent',
            data: {
              jobId: userUrgentJobs[0]._id,
              actionRequired: true
            }
          });

          // Send real-time notification
          if (io) {
            this.sendRealTimeNotification(io, user._id, notification);
          }

          // Send email notification
          if (user.preferences.notificationEmail) {
            await this.sendEmail(user.email, {
              subject: `⏰ Deadline Alert: ${userUrgentJobs[0].title} at ${userUrgentJobs[0].company}`,
              html: this.generateDeadlineEmailHTML(user, userUrgentJobs)
            });
          }
        }
      }

      console.log(`📧 Sent deadline reminders to ${users.length} users`);
    } catch (err) {
      console.error('Error sending deadline reminders:', err);
    }
  }

  // Notify users about new matching jobs
  async notifyNewJobs(io, jobs) {
    try {
      for (const job of jobs) {
        // Find users who match this job
        const matchingUsers = await User.find({
          role: 'student',
          $or: [
            { branch: { $in: [...(job.eligibility?.branches || []), 'All'] } },
            { 'eligibility.branches': { $size: 0 } }
          ],
          graduationYear: { $in: job.eligibility?.graduationYears || [] }
        });

        for (const user of matchingUsers) {
          // Check if job matches user preferences
          if (user.preferences?.jobTypes?.includes(job.type)) {
            const notification = await this.createNotification(user._id, {
              type: 'new-job',
              title: `New ${job.type}: ${job.title}`,
              message: `${job.company} is hiring for ${job.title}. ${job.salary ? `Salary: ${job.salary.min}-${job.salary.max}` : ''}`,
              priority: 'medium',
              data: {
                jobId: job._id,
                link: `/jobs/${job._id}`
              }
            });

            if (io) {
              this.sendRealTimeNotification(io, user._id, notification);
            }
          }
        }
      }
    } catch (err) {
      console.error('Error notifying new jobs:', err);
    }
  }

  // Send email
  async sendEmail(to, options) {
    try {
      if (!process.env.SMTP_USER) {
        console.log('Email not configured, skipping...');
        return;
      }

      await this.transporter.sendMail({
        from: `"Placement Agent" <${process.env.SMTP_USER}>`,
        to,
        subject: options.subject,
        html: options.html || options.text
      });
    } catch (err) {
      console.error('Error sending email:', err);
    }
  }

  // Generate deadline reminder email HTML
  generateDeadlineEmailHTML(user, jobs) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .job-card { background: #f8f9fa; border-radius: 8px; padding: 15px; margin: 10px 0; border-left: 4px solid #667eea; }
          .job-title { font-weight: bold; color: #333; }
          .job-company { color: #666; }
          .deadline { color: #e74c3c; font-weight: bold; }
          .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Deadline Alert!</h1>
            <p>Hi ${user.name}, you have upcoming application deadlines</p>
          </div>
          <div class="content">
            ${jobs.map(job => `
              <div class="job-card">
                <div class="job-title">${job.title}</div>
                <div class="job-company">${job.company}</div>
                <div class="deadline">Deadline: ${new Date(job.applicationDeadline).toLocaleDateString()}</div>
              </div>
            `).join('')}
            <a href="${process.env.CLIENT_URL}/dashboard" class="button">View Applications</a>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new NotificationService();
