const router = require('express').Router();
const analysisController = require('../controllers/analysis.controller');

router.get('/health', analysisController.getHealth);
router.post('/analyze', analysisController.analyzeEvent);

module.exports = router;
