const express = require('express');
const UserAuth = require('../database/userAuth');
const router = express.Router();

// Registration endpoint
router.post('/register', async (req, res) => {
  const { username, email, password, confirmPassword } = req.body;
  
  // Validate input
  if (!username || !email || !password || !confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'All fields are required'
    });
  }
  
  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'Passwords do not match'
    });
  }
  
  const result = await UserAuth.register(username, email, password);
  
  if (result.success) {
    // Set session
    req.session.userId = result.user.id;
    req.session.username = result.user.username;
    req.session.role = result.user.role;
    
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: result.user
    });
  } else {
    res.status(400).json(result);
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({
      success: false,
      error: 'Username and password are required'
    });
  }
  
  const result = await UserAuth.login(username, password);
  
  if (result.success) {
    // Set session
    req.session.userId = result.user.id;
    req.session.username = result.user.username;
    req.session.role = result.user.role;
    
    res.json({
      success: true,
      message: 'Login successful',
      user: result.user
    });
  } else {
    res.status(401).json(result);
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        error: 'Could not log out'
      });
    }
    
    res.clearCookie('connect.sid'); // Clear session cookie
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  });
});

// Check authentication status
router.get('/status', async (req, res) => {
  if (!req.session.userId) {
    return res.json({
      authenticated: false
    });
  }
  
  const user = await UserAuth.getUserById(req.session.userId);
  
  if (!user) {
    // User not found, clear session
    req.session.destroy();
    return res.json({
      authenticated: false
    });
  }
  
  res.json({
    authenticated: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  });
});

// Update password endpoint
router.post('/update-password', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({
      success: false,
      error: 'Not authenticated'
    });
  }
  
  const { currentPassword, newPassword, confirmPassword } = req.body;
  
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'All fields are required'
    });
  }
  
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'New passwords do not match'
    });
  }
  
  const result = await UserAuth.updatePassword(req.session.userId, currentPassword, newPassword);
  
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

module.exports = router;
