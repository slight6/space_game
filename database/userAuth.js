const bcrypt = require('bcrypt');
const { query } = require('../database/connection');

const SALT_ROUNDS = 12;

class UserAuth {
  
  // Register a new user
  static async register(username, email, password) {
    try {
      // Check if username or email already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [username, email]
      );
      
      if (existingUser.rows.length > 0) {
        throw new Error('Username or email already exists');
      }
      
      // Validate input
      if (!username || username.length < 3) {
        throw new Error('Username must be at least 3 characters long');
      }
      
      if (!email || !email.includes('@')) {
        throw new Error('Please provide a valid email address');
      }
      
      if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      
      // Create user
      const result = await query(
        `INSERT INTO users (username, email, password_hash, role, created_at) 
         VALUES ($1, $2, $3, 'player', CURRENT_TIMESTAMP) 
         RETURNING id, username, email, role, created_at`,
        [username, email, passwordHash]
      );
      
      const user = result.rows[0];
      console.log(`✅ New user registered: ${user.username} (ID: ${user.id})`);
      
      return {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          created_at: user.created_at
        }
      };
      
    } catch (error) {
      console.error('❌ Registration error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  // Login user
  static async login(username, password) {
    try {
      // Find user by username or email
      const result = await query(
        'SELECT id, username, email, password_hash, role, last_login FROM users WHERE username = $1 OR email = $1',
        [username]
      );
      
      if (result.rows.length === 0) {
        throw new Error('Invalid username or password');
      }
      
      const user = result.rows[0];
      
      // Check if user is active
      const activeCheck = await query(
        'SELECT is_active FROM users WHERE id = $1',
        [user.id]
      );
      
      if (!activeCheck.rows[0].is_active) {
        throw new Error('Account is deactivated. Please contact support.');
      }
      
      // Verify password
      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      
      if (!passwordMatch) {
        throw new Error('Invalid username or password');
      }
      
      // Update last login
      await query(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
        [user.id]
      );
      
      console.log(`✅ User logged in: ${user.username} (ID: ${user.id})`);
      
      return {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          last_login: user.last_login
        }
      };
      
    } catch (error) {
      console.error('❌ Login error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  // Get user by ID
  static async getUserById(userId) {
    try {
      const result = await query(
        'SELECT id, username, email, role, created_at, last_login FROM users WHERE id = $1 AND is_active = true',
        [userId]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error fetching user:', error.message);
      return null;
    }
  }
  
  // Update user password
  static async updatePassword(userId, currentPassword, newPassword) {
    try {
      // Get current password hash
      const result = await query(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );
      
      if (result.rows.length === 0) {
        throw new Error('User not found');
      }
      
      const currentHash = result.rows[0].password_hash;
      
      // Verify current password
      const passwordMatch = await bcrypt.compare(currentPassword, currentHash);
      
      if (!passwordMatch) {
        throw new Error('Current password is incorrect');
      }
      
      // Validate new password
      if (!newPassword || newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long');
      }
      
      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      
      // Update password
      await query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [newPasswordHash, userId]
      );
      
      console.log(`✅ Password updated for user ID: ${userId}`);
      
      return {
        success: true,
        message: 'Password updated successfully'
      };
      
    } catch (error) {
      console.error('❌ Password update error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  // Deactivate user account
  static async deactivateUser(userId) {
    try {
      await query(
        'UPDATE users SET is_active = false WHERE id = $1',
        [userId]
      );
      
      console.log(`✅ User deactivated: ID ${userId}`);
      
      return {
        success: true,
        message: 'User account deactivated'
      };
      
    } catch (error) {
      console.error('❌ User deactivation error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = UserAuth;
