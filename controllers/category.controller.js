const Category = require('../models/Category')

async function creatCategory(req,res){
  try {
    const { category } = req.body; 
    const createdCategory = await Category.create({
      category:category
    });
    res.status(201).json(createdCategory);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }

    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Category with this already exists" });
    }
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getAllCategories(req,res){
  try {
    const allCatogries = await Category.find();
    res.status(200).json(allCatogries);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

module.exports = {
 creatCategory,
 getAllCategories
};