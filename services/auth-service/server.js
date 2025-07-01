const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const app = express();

// Enhanced error logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });

// Middleware
app.use(express.json());
app.use(cors({
    origin: ['http://localhost:7000', 'http://localhost', 'http://localhost:80', 'http://localhost:8000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));



// MongoDB connection with error handling
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('Auth MongoDB connected'))
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

// User Schema
const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    //password: { type: String, required: true },
    password: { type: String },
    role: { type: String, default: 'user' },
    googleId: { type: String, unique: true, sparse: true },
    createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (this.isModified('password')) {
        try {
            this.password = await bcrypt.hash(this.password, 10);
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const User = mongoose.model('User', userSchema);

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
    console.log('Authenticating token...');
    const authHeader = req.headers['authorization'];
    console.log('Auth header:', authHeader);
    
    const token = authHeader && authHeader.split(' ')[1];
    console.log('Token:', token ? 'Present' : 'Missing');

    if (!token) {
        console.log('No token provided');
        return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) {
            console.log('Token verification failed:', err.message);
            return res.status(403).json({ message: 'Invalid token' });
        }
        console.log('Token verified successfully for user:', user.email);
        req.user = user;
        next();
    });
};

// Token validation endpoint
app.get('/validate', authenticateToken, (req, res) => {
    console.log('Validate endpoint hit for user:', req.user.email);
    res.json({
        valid: true,
        user: {
            username: req.user.username,
            email: req.user.email,
            role: req.user.role
        }
    });
});

// Routes
app.post('/login', async (req, res) => {
    console.log('Login endpoint hit with body:', req.body);
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { 
                sub: user._id.toString(),
                username: user.username,
                email: user.email,
                role: user.role
            }, 
            process.env.JWT_SECRET || 'your-secret-key', 
            { expiresIn: '1h' }
        );

        res.json({
            success: true,
            token,
            user: {
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

app.post('/register', async (req, res) => {
    console.log('Register endpoint hit with body:', req.body);
    const { username, email, password } = req.body;

    try {
        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({
                message: 'All fields are required',
                details: {
                    username: !username ? 'Username is required' : null,
                    email: !email ? 'Email is required' : null,
                    password: !password ? 'Password is required' : null
                }
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const newUser = new User({
            username,
            email,
            password
        });

        await newUser.save();
        console.log('User registered successfully:', { username, email });
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: 'http://localhost:5001/auth/google/callback',
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ 
            $or: [
              { googleId: profile.id },
              { email: profile.emails[0].value }
            ]
          });
          
          if (!user) {
            user = new User({
              googleId: profile.id,
              username: profile.displayName,
              email: profile.emails[0].value,
              role: 'user'
            });
            await user.save();
          } else if (!user.googleId) {
            // Update existing user with Google ID
            user.googleId = profile.id;
            await user.save();
          }
          done(null, user);
        } catch (err) {
          done(err, null);
        }
      }
    )
  );
  
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });
  
  // Add after other middleware
  app.use(passport.initialize());
  
  // Add new routes
 // In server.js - Keep this for verification
  app.get('/auth/google', (req, res, next) => {
    console.log('Google OAuth route triggered with params:', req.query);
    next();
  }, passport.authenticate('google', { session: false }));
  
  app.get('/auth/google/callback', 
    passport.authenticate('google', { failureRedirect: '/login', session: false }),
    (req, res) => {
      // Generate JWT token
      const token = jwt.sign(
        { 
          sub: req.user._id.toString(),
          username: req.user.username,
          email: req.user.email,
          role: req.user.role
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '1h' }
      );
  
      // Redirect to frontend with token
      const redirectUri = req.query.redirectUri || 'http://localhost:5003';
      const redirectUrl = `${redirectUri}?token=${token}`;
      res.redirect(redirectUrl);
    }
  );
  
  app.get('/google-profile', authenticateToken, (req, res) => {
    const userProfile = {
      username: req.user.username,
      email: req.user.email,
      googleId: req.user.googleId,
    };
    res.json({
      message: 'Google Account Info',
      userProfile: userProfile,
    });
  });

app.get('/', (req, res) => {
    res.send("Auth Service is Running");
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Auth Service running on port ${PORT}`)); 