const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      lowercase:true
    },
    descreption: {
      type: String,
      required: true
    },
    capacity:{
      type: Number,
      required:true,
      min: 2,
      max: 100
    },
    organizer:{
      type:mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isPublic:{
        type:Boolean,
        default: true
    },
    isPaid:{
        type:Boolean,
        default:true
    },
    image:{
        type:String,
        default:''
    },
    category:[{
      type:mongoose.Schema.Types.ObjectId,
       ref: 'Category'
    }],

    startDate:{
        type: Date,
    },
    endDate:{
        type:Date
    },
    startTime: {
    type: String,
    required: true,
    match: /^([01]\d|2[0-3]):([0-5]\d)$/ // Validates 24-hour HH:mm format
  },
  endTime:{
    type: String,
    required: true,
    match: /^([01]\d|2[0-3]):([0-5]\d)$/ // Validates 24-hour HH:mm format
  },
  price:{
   type:Number,
   max: 100
  },
  location:{
    latitude:{
        type:Number,
        required:true
    },
    longitude:{
       type:Number,
       required:true 
    },
    address:{
        type:String,
        required:true
    }
  },
  activity:[{
    type: String,
  }],
  adventurous: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
},
social: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
},
creative: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
},
energetic: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
},

  },
  { timestamps: true },
);


const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
