import mongoose from "mongoose";

const postSchema = new mongoose.Schema({
    title: { type: String, required: true },     // [cite: 38]
    content: { type: String, required: true },   // [cite: 41]
    author: { 
        type: mongoose.Schema.Types.ObjectId,    // [cite: 42, 43]
        ref: 'User', 
        required: true 
    },
    createdAt: { type: Date, default: Date.now } // [cite: 44]
});

export default mongoose.model("Post", postSchema);