const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const bookingController = require("../controllers/booking.controller");
const requireRole = require("../middleware/role.middleware");

router.post("/event/:eventId", verifyToken, bookingController.createBooking);
router.post("/verify-payment", verifyToken, bookingController.verifyBookingPayment);
router.post("/:bookingId/verify-payment", verifyToken, bookingController.verifyBookingPayment);
router.get("/my-bookings", verifyToken, bookingController.getMyBookings);
router.get("/event/:eventId", verifyToken,requireRole("organizer", "admin"), bookingController.getEventBookings);
router.get('/event-requests',verifyToken,requireRole("organizer", "admin"),bookingController.getEventRequests);
router.get("/:bookingId", verifyToken, bookingController.getBookingById);
router.get('/:bookingId/qrcode',verifyToken,bookingController.getBookingQRCode)
router.patch("/:bookingId/cancel", verifyToken, bookingController.cancelBooking);
router.patch("/:bookingId/status", verifyToken,requireRole("organizer", "admin"), bookingController.updateBookingStatus);

module.exports = router;