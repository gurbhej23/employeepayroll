require('dotenv').config();

const { sendEmail } = require("./config/mailer");

const testEmail = async () => {
    try {
        await sendEmail({
            to: process.env.EMAIL_USER,
            subject: "Payroll System Email Test",
            html: `
                <h2>Gmail Configuration Successful!</h2>
                <p>Your Payroll Management System can now send emails.</p>
            `
        });

        console.log("Test email sent successfully!");

    } catch (error) {
        console.log("Test failed:", error.message);
    }
};

testEmail();
