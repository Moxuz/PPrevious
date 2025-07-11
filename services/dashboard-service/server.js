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
.then(() => console.log('Dashboard MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Dashboard Schema
const dashboardSchema = new mongoose.Schema({
    userId: String,
    widgets: Array,
    settings: Object,
    lastAccessed: Date
});

const Dashboard = mongoose.model('Dashboard', dashboardSchema);

// Auth Middleware
const authenticateJWT = (req, res, next) => {
    let token = req.headers.authorization?.split(' ')[1];

    if (!token && req.query.token) {
        token = req.query.token;
        console.log('[DEBUG] Token from query:', token);
    } else {
        console.log('[DEBUG] Token from header:', token);
    }

    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            console.log('[DEBUG] JWT verification failed:', err.message);
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.user = decoded;
        next();
    });
};


// Routes
app.get('/dashboard/data', authenticateJWT, async (req, res) => {
    try {
        const dashboard = await Dashboard.findOne({ userId: req.user.sub });
        if (!dashboard) {
            return res.status(404).json({ message: 'Dashboard not found' });
        }
        res.json(dashboard);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

app.put('/dashboard/settings', authenticateJWT, async (req, res) => {
    try {
        const dashboard = await Dashboard.findOneAndUpdate(
            { userId: req.user.sub },
            { 
                $set: { 
                    settings: req.body.settings,
                    lastAccessed: new Date()
                }
            },
            { new: true, upsert: true }
        );
        res.json(dashboard);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});



const PORT = process.env.PORT || 5003;
app.listen(PORT, () => console.log(`Dashboard Service running on port ${PORT}`)); 