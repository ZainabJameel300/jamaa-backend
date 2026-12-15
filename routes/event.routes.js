const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const eventController = require('../controllers/event.controller')

router.post('/',verifyToken,eventController.creatEvent)
router.get('/',eventController.getAllEvents),
router.get('/my-events',verifyToken,eventController.getMyEvents),
router.get('/:eventId',verifyToken,eventController.getEventById),
router.put('/:eventId',verifyToken,eventController.updateEvent),
router.delete('/:eventId',verifyToken,eventController.deleteEvent)

module.exports = router;
