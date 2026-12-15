const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const profileController = require('../controllers/profile.controller')

router.get("/:id", verifyToken, profileController.getProfileById);
router.get("/", verifyToken, profileController.getProfiles);
router.put("/:id", verifyToken, profileController.updateProfile);
module.exports = router;