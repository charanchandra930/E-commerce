const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Check if credentials are mock/default before initializing transporter to prevent hanging/errors
  const isDefaultEnv = !process.env.EMAIL_HOST || process.env.EMAIL_HOST === 'smtp.mailtrap.io';

  if (isDefaultEnv) {
    console.log('--- MOCK EMAIL SENT ---');
    console.log(`To:      ${options.email}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Body:    ${options.message}`);
    console.log('-----------------------');
    return { success: true, mock: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `${process.env.EMAIL_FROM || 'E-Commerce <noreply@ecommerce.com>'}`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html || `<p>${options.message}</p>`,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Message sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`Email sending failed: ${error.message}`);
    // Return success: false, but don't throw to avoid halting orders or signups
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;
