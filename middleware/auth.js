// Authentication middleware

// Require authentication
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  next();
};

// Require admin role
const requireAdmin = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  
  if (req.session.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
  }
  
  next();
};

// Optional authentication (sets user info if logged in)
const optionalAuth = (req, res, next) => {
  req.user = null;
  
  if (req.session.userId) {
    req.user = {
      id: req.session.userId,
      username: req.session.username,
      role: req.session.role
    };
  }
  
  next();
};

// Check if user is logged in (for serving different pages)
const isLoggedIn = (req, res, next) => {
  req.isAuthenticated = !!req.session.userId;
  next();
};

module.exports = {
  requireAuth,
  requireAdmin,
  optionalAuth,
  isLoggedIn
};
