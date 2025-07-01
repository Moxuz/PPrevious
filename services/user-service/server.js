const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
    origin: 'http://localhost:80',
    credentials: true
}));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('User MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// User Profile Schema
const userProfileSchema = new mongoose.Schema({
    userId: String,
    username: String,
    email: String,
    profile: {
        fullName: String,
        phone: String,
        address: String
    },
    preferences: Object
});

const UserProfile = mongoose.model('UserProfile', userProfileSchema);

// Auth Middleware
const authenticateJWT = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.user = decoded;
        next();
    });
};

// Routes
app.get('/users/profile', authenticateJWT, async (req, res) => {
    try {
        const profile = await UserProfile.findOne({ userId: req.user.sub });
        if (!profile) {
            return res.status(404).json({ message: 'Profile not found' });
        }
        res.json(profile);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

app.put('/users/profile', authenticateJWT, async (req, res) => {
    try {
        const profile = await UserProfile.findOneAndUpdate(
            { userId: req.user.sub },
            { $set: req.body },
            { new: true, upsert: true }
        );
        res.json(profile);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`User Service running on port ${PORT}`)); 