import dotenv from "dotenv";
import nodemailer from "nodemailer";
import crypto from "crypto";
import BASE_URL from "../config/url.config.js";

dotenv.config();
console.log(process.env.MAIL_PORT);

function setupTransporter() {
    const hasSmtpCredentials = Boolean(process.env.MAIL_HOST && process.env.MAIL_PORT && process.env.MAIL_USER && process.env.MAIL_PASSWORD,);
    return hasSmtpCredentials ? nodemailer.createTransport({
        service: "gmail", host: process.env.MAIL_HOST, port: parseInt(process.env.MAIL_PORT), secure: false, auth: {
            user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD,
        }, tls: {
            rejectUnauthorized: false,
        },
    }) : null;
}

/**
 * Sends a verification email to the user
 * @param {string} email - User's email address
 * @param token
 * @returns {Promise<void>}
 */
async function sendVerificationEmail({email, token}) {
    const transporter = setupTransporter();
    if (!transporter) {
        throw new Error("MAIL is not configured.");
    }

    if (transporter) {
        transporter.verify((error) => {
            if (error) {
                console.error("MAIL Connection Error:", error);
            } else {
                console.log("MAIL Server is ready to take our messages");
            }
        });
    } else {
        console.warn("[Server] MAIL is disabled. Set MAIL_HOST, MAIL_PORT, MAIL_USER, and MAIL_PASS to enable email sending.",);
    }

    const link = `${BASE_URL}/verify-email/${token}`;

    const html = `
        <div style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 40px 0;">
          <div style="max-width: 500px; margin: auto; background: #ffffff; border-radius: 10px; padding: 30px; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
        
            <h2 style="color: #333;">Verify your account</h2>
        
            <p style="color: #666; font-size: 14px;">
              Thanks for signing up! Please confirm your email address by clicking the button below.
            </p>
        
            <a href="${link}" 
               style="
                 display: inline-block;
                 margin-top: 20px;
                 padding: 12px 24px;
                 background-color: #1976d2;
                 color: #ffffff;
                 text-decoration: none;
                 border-radius: 6px;
                 font-weight: bold;
               ">
               Verify Email
            </a>
        
            <p style="margin-top: 25px; font-size: 12px; color: #999;">
              Or copy and paste this link into your browser:
            </p>
        
            <p style="word-break: break-all; font-size: 12px; color: #555;">
              ${link}
            </p>
        
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
        
            <p style="font-size: 11px; color: #aaa;">
              If you did not create an account, you can safely ignore this email.
            </p>
        
          </div>
        </div>
        `;

    await transporter.sendMail({
        from: `"Your App" <${process.env.MAIL_USER}>`, to: email, subject: "Verify your account", html,
    });
}

export const sendResetPasswordEmail = async ({email, token}) => {
    const transporter = setupTransporter();
    const link = `${BASE_URL}/recovery/${token}`;
    const html = `
        <div style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="padding:40px 0;">
        
                <table width="480" cellpadding="0" cellspacing="0" 
                  style="background:#ffffff;border-radius:10px;padding:30px;box-shadow:0 4px 12px rgba(0,0,0,0.1);">
        
                  <tr>
                    <td style="text-align:center;">
                      <h2 style="margin:0;color:#d32f2f;">Reset your password</h2>
                    </td>
                  </tr>
        
                  <tr>
                    <td style="padding-top:16px;color:#555;font-size:14px;text-align:center;">
                      We received a request to reset your password. Click the button below to continue.
                    </td>
                  </tr>
        
                  <!-- BUTTON -->
                  <tr>
                    <td align="center" style="padding:24px 0;">
                      <table cellpadding="0" cellspacing="0">
                        <tr>
                          <td bgcolor="#1976d2" style="border-radius:6px;">
                            <a href="${link}"
                               style="
                                 display:inline-block;
                                 padding:12px 24px;
                                 color:#ffffff;
                                 text-decoration:none;
                                 font-weight:bold;
                                 border-radius:6px;
                                 font-size:14px;
                               ">
                              Reset Password
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
        
                  <!-- FALLBACK LINK -->
                  <tr>
                    <td style="font-size:12px;color:#888;text-align:center;">
                      Or copy this link:
                    </td>
                  </tr>
        
                  <tr>
                    <td style="font-size:12px;color:#444;text-align:center;word-break:break-all;padding-top:8px;">
                      ${link}
                    </td>
                  </tr>
        
                  <tr>
                    <td style="padding-top:24px;font-size:11px;color:#aaa;text-align:center;">
                      This link will expire soon. If you didn’t request a password reset, you can ignore this email.
                    </td>
                  </tr>
        
                </table>
        
              </td>
            </tr>
          </table>
        </div>
        `;
    await transporter.sendMail({
        from: `"Your App" <${process.env.MAIL_USER}>`, to: email, subject: "Reset your password", html,
    });
}

export {sendVerificationEmail};
