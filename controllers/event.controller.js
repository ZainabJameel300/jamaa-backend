const Event = require('../models/Event')
const cloudinary = require('../config/cloudinary');
async function creatEvent(req,res){
  try {
    const { title, descreption, capacity, isPublic, 
        isPaid,image,category,startDate,endDate,startTime,endTime,
        price, location,activity,adventurous,social,creative,energetic } = req.body; // destructures the req.body
        let imageUrl = "";

if (req.file) {
    const result = await cloudinary.uploader.upload(
        `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
        {
            folder: "jamaa/events"
        }
    );

    imageUrl = result.secure_url;
}
    const createdEvent = await Event.create({
      title:title,
      descreption:descreption,
      capacity:capacity,
      isPublic:isPublic,
      isPaid:isPaid,
      image:imageUrl,
      organizer: req.user._id,
      category:category,
      startDate:startDate,
      endDate:endDate,
      startTime: startTime,
      endTime: endTime,
      price:price,
      location:location,
      activity:activity,
      adventurous:adventurous,
      social:social,
      creative:creative,
      energetic:energetic,
      location: {
        latitude: req.body.latitude,
        longitude: req.body.longitude,
      }
    });
    res.status(201).json(createdEvent);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }

    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Event with this already exists" });
    }
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getAllEvents(req, res) {
    try {

      const today = new Date();
      today.setHours(0,0,0,0)
        const category = req.query.category
        const filter = {
          endDate:{$gte: today}
        };

        if(category){
          filter.category = category
        }

        if (req.query.search) {

            const search = {
                $regex: req.query.search,
                $options: "i"
            };

            filter.$or = [
                { title: search },
                { descreption: search },
                { "location.address": search }
            ];
        }

        const allEvents = await Event.find(filter)
            .populate('organizer')
            .populate('category');

        res.status(200).json(allEvents);

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Internal Server Error" });
    }
}

async function getEventById(req,res) {
  try {
    const foundEvent = await Event.findById(req.params.eventId);
    if (!foundEvent) return res.status(404).json({ message: "Event Not Found" });
    res.status(200).json(foundEvent);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getMyEvents(req, res) {
  try {
    const myEvents = await Event.find({ organizer: req.user._id });

    res.status(200).json(myEvents);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function updateEvent(req,res){
  try {
    const { title, descreption, capacity, isPublic, 
        isPaid,image,category,startDate,endDate,startTime,endTime,
        price,activity,adventurous,social,creative,energetic } = req.body;
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: req.params.eventId, organizer: req.user._id },
      {
      title:title,
      descreption:descreption,
      capacity:capacity,
      isPublic:isPublic,
      isPaid:isPaid,
      image:image,
      category:category,
      startDate:startDate,
      endDate:endDate,
      startTime: startTime,
      endTime: endTime,
      price:price,
      activity:activity,
      adventurous:adventurous,
      social:social,
      creative:creative,
      energetic:energetic,
      location: {
        latitude: req.body.latitude,
        longitude: req.body.longitude,
      }
      },
      { returnDocument: "after", runValidators: true },
    );

    if (!updatedEvent) {
      return res.status(404).json({ message: "Event Not Found" });
    }
    res.status(200).json(updatedEvent);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }

    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Event with this title already exists" });
    }
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function deleteEvent(req,res){
  try {
    const deletedEvent = await Event.findOneAndDelete({
      _id: req.params.eventId,
      organizer: req.user._id
    });
    if (!deletedEvent) {
      return res.status(404).json({ message: "Event Not Found" });
    }
    res.sendStatus(204);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}





module.exports = {
creatEvent,
getAllEvents,
getEventById,
getMyEvents,
updateEvent,
deleteEvent
};
