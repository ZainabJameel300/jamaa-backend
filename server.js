// imports
const express = require("express") //importing express package
const app = express() // creates a express application
const http = require("http")
const dotenv = require("dotenv").config() //this allows me to use my .env values in this file
const morgan = require('morgan')
const cors = require('cors')
const connectToDB = require('./config/db.js')
const cron = require("node-cron");
const sendEventReminders = require("./utils/sendEventReminders");
const verifyToken = require('./middleware/verifyToken')
const Chat = require('./models/chat')
const Room = require('./models/room')
const { Server } = require('socket.io')
const User = require('./models/User')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')



const httpServer = http.createServer(app)
const io = new Server(httpServer, {
    cors: {
        origin: true,
    },
})
app.set('io', io)

const chatCtrl = require('./controllers/chat')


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
const analysisRoutes = require('./routes/analysis.routes')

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
app.use('/analysis', analysisRoutes)

app.get('/chat/:roomId', verifyToken, chatCtrl.getRoomMessages)
app.post('/chat/:roomId', verifyToken, chatCtrl.createMessage)
app.post('/chat/room/:eventId',verifyToken,chatCtrl.getOrCreateRoom)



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

    httpServer.listen(PORT, () => {
        console.log(`App is running on port ${PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});


///////////////////////////////////////////////////////////////
//chat socket.io

// Only accept chat sockets from users with a valid sign-in token.
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const userId = decoded._id || decoded.payload?._id
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return next(new Error('Authentication failed'))
        }

        const user = await User.findById(userId).select('_id fullName avatar')

        if (!user) {
            return next(new Error('Authentication failed'))
        }

        socket.data.user = user
        next()
    } catch (error) {
        console.error('Socket authentication failed:', error.message)
        next(new Error('Authentication failed'))
    }
})

io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id)

    socket.on('join chat room', async (roomId, acknowledge) => {
        try {
            if (typeof roomId !== 'string' || !mongoose.Types.ObjectId.isValid(roomId)) {
                if (typeof acknowledge === 'function') acknowledge({ error: 'Invalid room ID.' })
                return
            }

            const room = await Room.findById(roomId).select('_id')
            if (!room) {
                if (typeof acknowledge === 'function') acknowledge({ error: 'Room not found.' })
                return
            }

            if (socket.data.chatRoomId) {
                await socket.leave(socket.data.chatRoomId)
            }
            await socket.join(roomId)
            socket.data.chatRoomId = roomId

            if (typeof acknowledge === 'function') acknowledge({ ok: true })
        } catch (error) {
            console.error('Failed to join chat room:', error)
            if (typeof acknowledge === 'function') acknowledge({ error: 'Unable to join room.' })
        }
    })

    socket.on('chat message', async (messageData, acknowledge) => {
        const text = typeof messageData?.text === 'string' ? messageData.text.trim() : ''

        if (!text) {
            if (typeof acknowledge === 'function') acknowledge({ error: 'Message cannot be empty.' })
            return
        }

        const roomId = socket.data.chatRoomId
        if (!roomId) {
            if (typeof acknowledge === 'function') acknowledge({ error: 'Join a room before sending messages.' })
            return
        }

        try {
            const room = await Room.findById(roomId)
            if (!room) {
                if (typeof acknowledge === 'function') acknowledge({ error: 'Room not found.' })
                return
            }

            const message = await Chat.create({ author: socket.data.user._id, text })
            room.chats.push(message._id)
            await room.save()

            const savedMessage = await message.populate('author', 'fullName avatar')
            const response = {
                id: savedMessage._id.toString(),
                userId: savedMessage.author._id.toString(),
                fullName: savedMessage.author.fullName || 'User',
                avatar: savedMessage.author.avatar || '',
                text: savedMessage.text,
                createdAt: savedMessage.createdAt,
            }

            io.to(roomId).emit('chat message', response)
            if (typeof acknowledge === 'function') acknowledge({ ok: true })
        } catch (error) {
            console.error('Failed to save chat message:', error)
            if (typeof acknowledge === 'function') acknowledge({ error: 'Unable to save message.' })
        }
    })

    socket.on('disconnect', () => {
        console.log('Socket disconnected:', socket.id)
    })
})

