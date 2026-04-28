import nodemailer from "nodemailer";

export const sendWelcomeEmail = async (email, name) => {
    try {
        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 587,              // Changed to 587
            secure: false,          // MUST be false for port 587
            requireTLS: true,       // Forces secure connection after connecting
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Welcome to Our Platform 🎉",
            html: `
                <div style="font-family: Arial; padding: 20px;">
                    <h2 style="color: #5f9cff;">Welcome ${name} 👋</h2>
                    <p>Thank you for joining our platform.</p>
                    <p>We’re excited to have you here!</p>
                    <hr/>
                    <p style="font-size: 12px; color: gray;">
                        This is an automated email.
                    </p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        console.log("✅ Email sent to:", email);

    } catch (error) {
        console.log("❌ Email error:", error.message);
    }
};