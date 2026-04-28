import Post from "../models/Post.js";

// ================= CREATE POST =================
export const createPost = async (req, res) => {
    try {
        const { title, content } = req.body; // [cite: 49]
        
        const newPost = new Post({
            title,
            content,
            author: req.user.userId // Pulls ID from your JWT middleware [cite: 50]
        });

        await newPost.save();
        res.status(201).json(newPost);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

// ================= GET ALL POSTS =================
export const getPosts = async (req, res) => {
    try {
        // .populate() swaps the author ID for the user's name 
        const posts = await Post.find().populate('author', 'name'); 
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

// ================= DELETE POST =================
export const deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id); // [cite: 59]
        if (!post) return res.status(404).json({ message: "Post not found" });

        // Security Check: Does the logged-in user own this post? [cite: 53]
        if (post.author.toString() !== req.user.userId) {
            return res.status(401).json({ message: "Not authorized to delete this post" });
        }

        await post.deleteOne(); // [cite: 51]
        res.json({ message: "Post removed successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};