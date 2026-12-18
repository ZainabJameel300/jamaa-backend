const User = require("../models/User");

async function getProfileById(req, res) {
    try {
        const userId = req.params.userId;

        if (String(req.user._id) !== String(userId)) {
            return res.status(403).json({
                message: "You are not authorized to view this profile"
            });
        }
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
}


async function getProfiles(req, res) {
    try {
        const users = await User.find()

        res.status(200).json(users);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
}


async function updateProfile(req, res) {
    try {
        const userId = req.params.userId;

        if (String(req.user._id) !== String(userId)) {
            return res.status(403).json({
                message: "You are not authorized to update this profile"
            });
        }

        const updatedData = {
            username: req.body.username,
            fullName: req.body.fullName,
            email: req.body.email,
            bio: req.body.bio,
            avatar: req.body.avatar,
            adventurous: req.body.adventurous,
            social: req.body.social,
            creative: req.body.creative,
            energetic: req.body.energetic
        };

        const user = await User.findByIdAndUpdate(
            userId,
            updatedData,
            {
                new: true,
                runValidators: true
            }
        )

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
}


module.exports = {
    getProfileById,
    getProfiles,
    updateProfile
};