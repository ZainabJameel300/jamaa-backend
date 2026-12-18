const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const profileController = require("../controllers/profile.controller");

router.get("/:userId",verifyToken,profileController.getProfileById);

router.put("/:userId",verifyToken, profileController.updateProfile);

module.exports = router;