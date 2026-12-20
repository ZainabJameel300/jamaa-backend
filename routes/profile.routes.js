const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const profileController = require("../controllers/profile.controller");
const upload = require ('../middleware/upload')

router.get("/:userId",verifyToken,profileController.getProfileById);

router.put("/:userId",verifyToken, upload.single('avatar'), profileController.updateProfile);
router.patch("/personality", verifyToken, profileController.savePersonalityScores);

module.exports = router;
