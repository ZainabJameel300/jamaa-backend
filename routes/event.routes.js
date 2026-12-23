const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const eventController = require('../controllers/event.controller')
const requireRole = require('../middleware/role.middleware');
const upload = require('../middleware/upload');

router.post('/',verifyToken,requireRole("organizer", "admin"),upload.single("image"),eventController.creatEvent)
router.get('/',eventController.getAllEvents),
router.get('/my-events',verifyToken,requireRole("organizer", "admin"),eventController.getMyEvents),
router.get('/:eventId',verifyToken,eventController.getEventById),
router.put('/:eventId',verifyToken,requireRole("organizer", "admin"),eventController.updateEvent),
router.delete('/:eventId',verifyToken,requireRole("organizer", "admin"),eventController.deleteEvent)

module.exports = router;
