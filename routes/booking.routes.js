const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const bookingController = require("../controllers/booking.controller");

router.post("/event/:eventId", verifyToken, bookingController.createBooking);

router.get("/my-bookings", verifyToken, bookingController.getMyBookings);

router.get("/event/:eventId", verifyToken, bookingController.getEventBookings);

router.get("/:bookingId", verifyToken, bookingController.getBookingById);

router.patch("/:bookingId/cancel", verifyToken, bookingController.cancelBooking);

router.patch("/:bookingId/status", verifyToken, bookingController.updateBookingStatus);

module.exports = router;