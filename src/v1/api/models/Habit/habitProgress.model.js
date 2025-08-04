import mongoose from "mongoose";
import { Schema } from "mongoose";

const habitProgressSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    habitId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'userHabilt'
    },

    date: {
        type: Date
    },

    completed: {
        type: Boolean,
        default: false
    },
    completedAt: Date,
    notes: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
},{
    timestamps:true
})


const habitProgressmodel = mongoose.model('habitProgress' , habitProgressSchema)
export default habitProgressmodel;