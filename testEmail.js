require("dotenv").config();

const transporter = require("./config/email.config");

async function testEmail() {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: "zainabjameel300@gmail.com",
            subject: "Testing Jamaa Emails",
            text: "Hello! This is a test email from Jamaa."
        });

        console.log("Email sent successfully!");

    } catch (err) {
        console.log(err);
    }
}

testEmail();