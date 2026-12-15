const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const requireRole = require("../middleware/role.middleware");
const validateObjectId = require("../middleware/validateObjectId");
const adminController = require("../controllers/admin.controller");

router.use(verifyToken, requireRole("admin"));

router.get("/stats", adminController.getStats);

router.get("/users", adminController.getAllUsers);
router.patch("/users/:id/role", validateObjectId, adminController.updateUserRole);
router.delete("/users/:id", validateObjectId, adminController.deleteUser);

router.get("/events", adminController.getAllEvents);
router.delete("/events/:id", validateObjectId, adminController.deleteEvent);

router.get("/bookings", adminController.getAllBookings);

module.exports = router;