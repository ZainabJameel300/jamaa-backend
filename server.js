// imports
const express = require("express") //importing express package
const app = express() // creates a express application
const dotenv = require("dotenv").config() //this allows me to use my .env values in this file
const morgan = require('morgan')
const cors = require('cors')
const connectToDB = require('./config/db.js')
const cron = require("node-cron");
const sendEventReminders = require("./utils/sendEventReminders");

const dns = require("dns")
dns.setServers(["8.8.8.8", "1.1.1.1"])

// Routes Import
const authRoutes = require('./routes/auth.routes')
const eventRoutes = require('./routes/event.routes.js')
const categoryRoutes = require('./routes/category.routes.js')
const bookingRoutes = require('./routes/booking.routes.js')
const profileRoutes = require('./routes/profile.routes')
const personalityRoutes = require('./routes/personality.routes')
const questionRoutes = require('./routes/question.routes')
const adminRoutes = require('./routes/admin.routes')

// Middleware
app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
    })
);
app.use(express.json())
app.use(morgan('dev'))



// Routes
app.use('/auth',authRoutes)
app.use('/event',eventRoutes)
app.use('/category',categoryRoutes)
app.use('/booking',bookingRoutes)

app.use("/profile", profileRoutes)
app.use("/personality", personalityRoutes)
app.use('/questions', questionRoutes)
app.use('/admin', adminRoutes)




// connect to database and listen on Port 3000
async function startServer() {
    const PORT = process.env.PORT || 3000;
    await connectToDB();


    // Schedule automatic event reminder emails
    // Reference: https://www.nodecron.com/scheduling-options.html
    cron.schedule("* * * * *", async () => {

        console.log("Checking for event reminders...");

        await sendEventReminders();

    }, {
        timezone: "Asia/Bahrain",
        noOverlap: true
    });


    app.listen(PORT, () => {
        console.log(`App is running on port ${PORT}`);
    });
}
startServer();