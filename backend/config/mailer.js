const sendGrid = require("@sendgrid/mail");

const sendEmail = async ({ to, subject, html }) => {
    const apiKey = process.env.SENDGRID_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
        throw new Error("SendGrid email configuration is incomplete.");
    }

    sendGrid.setApiKey(apiKey);
    const [response] = await sendGrid.send({
        to,
        from,
        subject,
        html
    });

    if (response.statusCode < 200 || response.statusCode >= 300) {
        throw new Error(`SendGrid rejected the email with status ${response.statusCode}.`);
    }

    return response;
};

module.exports = { sendEmail };