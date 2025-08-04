# Space Adventure Game - Database Setup

This directory contains the database configuration and setup files for the Space Adventure Game.

## Quick Start

1. **Install PostgreSQL** (if not already installed)
   ```bash
   # Ubuntu/Debian
   sudo apt update && sudo apt install postgresql postgresql-contrib
   
   # macOS (with Homebrew)
   brew install postgresql
   
   # Windows: Download from https://www.postgresql.org/download/windows/
   ```

2. **Configure Environment**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env with your database credentials
   nano .env
   ```

3. **Set up Database**
   ```bash
   # Install dependencies
   npm run install-deps
   
   # Create database and tables
   npm run setup-db
   ```

4. **Start the Game**
   ```bash
   # Development mode (with auto-restart)
   npm run dev
   
   # Production mode
   npm start
   ```

## Database Structure

### Core Tables

- **users** - User authentication and account management
- **players** - Game characters and player state
- **solar_systems** - Universe data (star systems)
- **planets** - Planet information and trade elements
- **moons** - Moon resources and port locations
- **ports** - Trading posts and docking facilities
- **ships** - Available ship types and specifications

### Game Data Tables

- **player_locations** - Current position of each player
- **player_inventory** - Player cargo and equipment
- **port_markets** - Dynamic market pricing
- **market_transactions** - Trade history
- **game_sessions** - Turn management and session tracking

## Environment Variables

Create a `.env` file with these settings:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=space_game
DB_USER=postgres
DB_PASSWORD=your_password_here

# Session Configuration
SESSION_SECRET=your_super_secret_session_key_change_this_in_production

# Server Configuration
PORT=3000
NODE_ENV=development
```

## Troubleshooting

### Database Connection Issues

1. **PostgreSQL not running**
   ```bash
   # Start PostgreSQL service
   sudo systemctl start postgresql  # Linux
   brew services start postgresql   # macOS
   ```

2. **Authentication failed**
   - Check your username and password in `.env`
   - Ensure the PostgreSQL user exists and has proper permissions

3. **Database doesn't exist**
   - Run `npm run setup-db` to create the database
   - Check that your user has CREATE DATABASE permissions

### Permission Issues

```sql
-- Connect to PostgreSQL as superuser and run:
CREATE USER your_username WITH PASSWORD 'your_password';
ALTER USER your_username CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE space_game TO your_username;
```

## Manual Database Operations

### Reset Database
```bash
# Connect to PostgreSQL
psql -U postgres

# Drop and recreate database
DROP DATABASE IF EXISTS space_game;
CREATE DATABASE space_game;
\q

# Run setup script
npm run setup-db
```

### Backup Database
```bash
pg_dump -U postgres space_game > backup.sql
```

### Restore Database
```bash
psql -U postgres -d space_game -f backup.sql
```

## Development Notes

- The database schema is in `schema.sql`
- Connection configuration is in `connection.js`
- User authentication logic is in `userAuth.js`
- Setup automation is in `setup.js`

## Next Steps

After database setup:

1. Visit `http://localhost:3000/login` to create your first account
2. Check the admin panel at `http://localhost:3000` (after login)
3. Start implementing core game mechanics from the todo list
