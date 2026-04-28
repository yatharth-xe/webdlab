import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendWelcomeEmail } from "../utils/mailer.js";

// ================= SIGNUP =================
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // check existing user
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        // hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // create user
        const user = new User({
            name,
            email,
            password: hashedPassword
        });

        await user.save();

        // ✅ send welcome email (DO NOT await to avoid blocking)
        sendWelcomeEmail(email, name);

        res.status(201).json({
            message: "Signup successful"
        });

    } catch (error) {
        console.log("Signup error:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};

// ================= LOGIN =================
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        // compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        // generate JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            token,
            user: {
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.log("Login error:", error.message);
        res.status(500).json({ message: "Server error" });
    }
};