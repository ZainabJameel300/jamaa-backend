const User = require("../models/User");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

// GET /admin/stats: numbers for the top of the dashboard
const getStats = async (req, res) => {
  try {
    const [totalUsers, organizers, admins, totalEvents, upcomingEvents, totalBookings] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "organizer" }),
        User.countDocuments({ role: "admin" }),
        Event.countDocuments(),
        Event.countDocuments({ startDate: { $gte: new Date() } }),
        Booking.countDocuments(),
      ]);

    res.json({ totalUsers, organizers, admins, totalEvents, upcomingEvents, totalBookings });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};


const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { fullName: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }); // hashedPassword is removed by your toJSON
    res.json(users);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

// PATCH /admin/users/:id/role   body: { "role": "organizer" }
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!["user", "organizer", "admin"].includes(role)) {
      return res.status(400).json({ err: "Invalid role." });
    }
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({ err: "You can't change your own role." });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ err: "User not found." });

    res.json(user);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

// DELETE /admin/users/:id: also removes their bookings, and their events if they're an organizer
const deleteUser = async (req, res) => {
  try {
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({ err: "You can't delete yourself." });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ err: "User not found." });

    const events = await Event.find({ organizer: user._id }).select("_id");
    const eventIds = events.map((e) => e._id);

    await Promise.all([
      Booking.deleteMany({ user: user._id }),
      Booking.deleteMany({ event: { $in: eventIds } }),
      Event.deleteMany({ organizer: user._id }),
    ]);

    res.json({ message: "User deleted.", deletedEvents: eventIds.length });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

// GET /admin/events: all events, including private ones
const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate("organizer", "username email")
      .populate("category")
      .sort({ startDate: -1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

// DELETE /admin/events/:id: admin can delete any event
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ err: "Event not found." });

    await Booking.deleteMany({ event: event._id });
    res.json({ message: "Event deleted." });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

// GET /admin/bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "username email")
      .populate("event", "title startDate")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

module.exports = {
  getStats,
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAllEvents,
  deleteEvent,
  getAllBookings,
};