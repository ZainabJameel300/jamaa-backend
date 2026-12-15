const Personality = require('../models/Personality')

async function getAllPersonalities(req, res) {
  try {
    const personalities = await Personality.find()
    res.status(200).json(personalities)
  } catch (error) {
    console.error('Error fetching personalities:', error)
    res.status(500).json({ message: 'Internal server error' })
  }
}

async function createPersonality(req, res) {
  try {
    const { name, description } = req.body;
    const personality = await Personality.create({ name, description });
    res.status(201).json(personality);
  } catch (error) {
    console.error('Error creating personality:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = {
  getAllPersonalities,
  createPersonality,
}