const router = require('express').Router()
const verifyToken = require('../middleware/verifyToken')
const personalityController = require('../controllers/personality.controller')

router.get('/', verifyToken, personalityController.getAllPersonalities)
router.post('/', verifyToken, personalityController.createPersonality)


module.exports = router