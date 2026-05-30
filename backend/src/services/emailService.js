const nodemailer = require('nodemailer');
const EmailLog = require('../models/EmailLog');

const replaceVariables = (template, contact) => {
  let result = template;
  Object.entries(contact).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    result = result.replace(regex, value || '');
  });
  return result;
};

const createTransporter = (config) => nodemailer.createTransport({
  host: config.host,
  port: config.port,
  secure: config.secure,
  auth: { user: config.user, pass: config.pass },
  pool: true,
  maxConnections: 3,
});

const sendSingleEmail = async (transporter, config, contact, subject, htmlContent, userId) => {
  const personalizedHtml = replaceVariables(htmlContent, contact);
  const personalizedSubject = replaceVariables(subject, contact);
  const recipientName = [contact.FirstName, contact.LastName].filter(Boolean).join(' ');

  try {
    await transporter.sendMail({
      from: config.fromName ? `"${config.fromName}" <${config.fromEmail}>` : config.fromEmail,
      to: contact.Email,
      subject: personalizedSubject,
      html: personalizedHtml,
    });
    await EmailLog.create({
      userId, recipientEmail: contact.Email, recipientName,
      subject: personalizedSubject, status: 'Sent',
      smtpConfig: config.name,
    });
    return { success: true };
  } catch (err) {
    await EmailLog.create({
      userId, recipientEmail: contact.Email, recipientName,
      subject: personalizedSubject, status: 'Failed',
      errorMessage: err.message, smtpConfig: config.name,
    });
    return { success: false, error: err.message };
  }
};

module.exports = { createTransporter, sendSingleEmail, replaceVariables };
