const Event = require("../models/Event");
const Booking = require("../models/Booking");
const transporter = require("../config/email.config");

async function sendEventReminders() {
    try {

        // This calculates Tommorows date
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const dayAfterTomorrow = new Date(tomorrow);
        dayAfterTomorrow.setDate(tomorrow.getDate() + 1);

        // and then query the database to find any events that are happeing tommorrow
        const events = await Event.find({
            startDate: {
                $gte: tomorrow,
                $lt: dayAfterTomorrow
            }
        });

        // then we Extract the event IDs
        const eventIds = events.map(event => event._id);

        // Find approved bookings that need reminders
        const bookings = await Booking.find({
            event: { $in: eventIds },
            status: "Approved",
            reminderSent: { $ne: true }
        })
        .populate("user", "fullName email")
        .populate("event");

        console.log("Events tomorrow:", events.length);
        console.log("Reminders to send:", bookings.length);

        // Send an email for each booking
        for (const booking of bookings) {

            if (!booking.user?.email || !booking.event) {
                continue;
            }

            try {

                await transporter.sendMail({
                    from: `"Jamaa" <${process.env.EMAIL_USER}>`,
                    to: booking.user.email,

                    subject: `Reminder: ${booking.event.title} is tomorrow!`,

                    text: `Hi ${booking.user.fullName},

Your event ${booking.event.title} is happening tomorrow!

Time: ${booking.event.startTime}
Location: ${booking.event.location?.address || "See event details"}

Don't forget to bring your QR code entry pass.

See you there!
The Jamaa Team`
                });

                // After that we mark the reminderSent as true so we don't send any more emails
                booking.reminderSent = true;
                await booking.save();

                console.log("Reminder sent for:", booking._id);

            } catch (err) {
                console.log("Failed to send reminder:", err);
            }
        }

    } catch (err) {
        console.log("Reminder function error:", err);
    }
}

module.exports = sendEventReminders;