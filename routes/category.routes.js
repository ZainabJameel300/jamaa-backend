const router = require("express").Router();
const categoryController = require('../controllers/category.controller')

router.post('/',categoryController.creatCategory)
router.get('/',categoryController.getAllCategories),

module.exports = router;
