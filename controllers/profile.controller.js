const User = require("../models/User");
const cloudinary = require('../config/cloudinary')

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

        const foundUser = await User.findById(userId);

        if (!foundUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        let avatar = foundUser.avatar;

        if (req.file) {

            const result = await cloudinary.uploader.upload(
                `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
                {
                    folder: "jamaa/profiles",
                    resource_type: "image"
                }
            );

            avatar = result.secure_url;
        }

        const updatedData = {
            username: req.body.username,
            fullName: req.body.fullName,
            bio: req.body.bio,
            avatar: avatar
        };

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            updatedData,
            { new: true, runValidators: true }
        ).select("-hashedPassword");

        res.status(200).json(updatedUser);

    } catch (err) {
        console.log(err);

        if (err.code === 11000) {
            return res.status(400).json({
                message: "Username is already taken"
            });
        }

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: err.message
            });
        }

        res.status(500).json({
            message: "Unable to update profile"
        });
    }
}


module.exports = {
    getProfileById,
    getProfiles,
    updateProfile
};