-- Space Adventure Game Database Schema
-- Run this script to create the initial database structure

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS game_sessions CASCADE;
DROP TABLE IF EXISTS player_inventory CASCADE;
DROP TABLE IF EXISTS market_transactions CASCADE;
DROP TABLE IF EXISTS port_markets CASCADE;
DROP TABLE IF EXISTS player_locations CASCADE;
DROP TABLE IF EXISTS players CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS ships CASCADE;
DROP TABLE IF EXISTS ports CASCADE;
DROP TABLE IF EXISTS moons CASCADE;
DROP TABLE IF EXISTS planets CASCADE;
DROP TABLE IF EXISTS solar_systems CASCADE;

-- Create enum types
CREATE TYPE user_role AS ENUM ('player', 'admin');
CREATE TYPE player_faction AS ENUM ('government', 'companies', 'factions');
CREATE TYPE ship_type AS ENUM ('peeler', 'trader', 'combat', 'explorer');
CREATE TYPE planet_type AS ENUM ('Desert', 'Habitable', 'Ocean World', 'Gas Giant', 'Rocky', 'Volcanic');
CREATE TYPE supply_demand_level AS ENUM ('low', 'medium', 'high');

-- Users table (authentication)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'player',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Solar systems table
CREATE TABLE solar_systems (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    star_name VARCHAR(100) NOT NULL,
    star_type VARCHAR(50) NOT NULL,
    star_mass_solar DECIMAL(5,2) NOT NULL,
    star_luminosity DECIMAL(5,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Planets table
CREATE TABLE planets (
    id SERIAL PRIMARY KEY,
    solar_system_id INTEGER REFERENCES solar_systems(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type planet_type NOT NULL,
    distance_from_star_au DECIMAL(8,2) NOT NULL,
    gravity DECIMAL(4,2) NOT NULL,
    atmosphere TEXT[], -- Array of atmospheric components
    trade_elements TEXT[] -- Array of tradeable elements
);

-- Moons table
CREATE TABLE moons (
    id SERIAL PRIMARY KEY,
    planet_id INTEGER REFERENCES planets(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    is_port BOOLEAN DEFAULT false,
    resources JSONB -- Store resources as JSON: [{"element": "Iron", "quantity_tons": 1000}]
);

-- Ports table (only for moons with is_port = true)
CREATE TABLE ports (
    id SERIAL PRIMARY KEY,
    moon_id INTEGER REFERENCES moons(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    credits INTEGER DEFAULT 1000,
    capacity INTEGER DEFAULT 100,
    upgrade_level INTEGER DEFAULT 1,
    docking_fee INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(moon_id) -- One port per moon
);

-- Ships table
CREATE TABLE ships (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ship_type NOT NULL,
    cargo_capacity INTEGER NOT NULL,
    fuel_capacity INTEGER NOT NULL,
    speed_level INTEGER DEFAULT 1 CHECK (speed_level >= 1 AND speed_level <= 10),
    mining_level INTEGER DEFAULT 1,
    weapon_slots INTEGER DEFAULT 0,
    base_price INTEGER NOT NULL
);

-- Players table (game characters)
CREATE TABLE players (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    character_name VARCHAR(50) NOT NULL,
    faction player_faction NOT NULL,
    ship_id INTEGER REFERENCES ships(id) ON DELETE RESTRICT,
    credits INTEGER DEFAULT 1000,
    karma INTEGER DEFAULT 0,
    total_mining_time INTEGER DEFAULT 0, -- in seconds
    awareness_points INTEGER DEFAULT 100,
    last_awareness_update TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    current_task VARCHAR(100),
    task_end_time TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Player locations table
CREATE TABLE player_locations (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    solar_system_id INTEGER REFERENCES solar_systems(id) ON DELETE CASCADE,
    planet_id INTEGER REFERENCES planets(id) ON DELETE SET NULL,
    moon_id INTEGER REFERENCES moons(id) ON DELETE SET NULL,
    port_id INTEGER REFERENCES ports(id) ON DELETE SET NULL,
    fuel_remaining INTEGER NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player_id) -- One location per player
);

-- Player inventory table
CREATE TABLE player_inventory (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    item_type VARCHAR(50) NOT NULL, -- 'resource', 'equipment', 'weapon', etc.
    item_name VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player_id, item_type, item_name)
);

-- Port markets table (dynamic pricing)
CREATE TABLE port_markets (
    id SERIAL PRIMARY KEY,
    port_id INTEGER REFERENCES ports(id) ON DELETE CASCADE,
    commodity VARCHAR(50) NOT NULL,
    current_price INTEGER NOT NULL,
    base_price INTEGER NOT NULL,
    supply_level supply_demand_level NOT NULL,
    demand_level supply_demand_level NOT NULL,
    trade_volume INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(port_id, commodity)
);

-- Market transactions table (trade history)
CREATE TABLE market_transactions (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    port_id INTEGER REFERENCES ports(id) ON DELETE CASCADE,
    commodity VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL,
    price_per_unit INTEGER NOT NULL,
    total_cost INTEGER NOT NULL,
    transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('buy', 'sell')),
    transaction_fee INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Game sessions table (for turn management)
CREATE TABLE game_sessions (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    last_turn_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    turns_remaining INTEGER DEFAULT 10,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT true
);

-- Create indexes for better performance
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_players_user_id ON players(user_id);
CREATE INDEX idx_players_character_name ON players(character_name);
CREATE INDEX idx_player_locations_player_id ON player_locations(player_id);
CREATE INDEX idx_player_inventory_player_id ON player_inventory(player_id);
CREATE INDEX idx_market_transactions_player_id ON market_transactions(player_id);
CREATE INDEX idx_market_transactions_port_id ON market_transactions(port_id);
CREATE INDEX idx_game_sessions_player_id ON game_sessions(player_id);
CREATE INDEX idx_game_sessions_token ON game_sessions(session_token);

-- Insert default ship types
INSERT INTO ships (name, type, cargo_capacity, fuel_capacity, speed_level, mining_level, weapon_slots, base_price) VALUES
('Basic Peeler', 'peeler', 50, 100, 1, 1, 0, 5000),
('Upgraded Peeler', 'peeler', 75, 150, 2, 2, 0, 8000),
('Advanced Peeler', 'peeler', 100, 200, 3, 3, 1, 12000),
('Trader Vessel', 'trader', 200, 80, 2, 1, 0, 10000),
('Combat Ship', 'combat', 30, 120, 4, 1, 3, 15000),
('Explorer', 'explorer', 75, 300, 3, 2, 1, 18000);

-- Add some sample data (optional - remove if you want to start fresh)
-- This will be replaced by your JSON data migration

COMMENT ON TABLE users IS 'User authentication and account management';
COMMENT ON TABLE players IS 'Player characters and game state';
COMMENT ON TABLE solar_systems IS 'Solar system data from universe JSON';
COMMENT ON TABLE planets IS 'Planet data with atmosphere and trade elements';
COMMENT ON TABLE moons IS 'Moon data with resources and port status';
COMMENT ON TABLE ports IS 'Trading ports on moons';
COMMENT ON TABLE ships IS 'Available ship types and specifications';
COMMENT ON TABLE player_locations IS 'Current location of each player';
COMMENT ON TABLE player_inventory IS 'Player cargo and equipment';
COMMENT ON TABLE port_markets IS 'Dynamic market pricing at each port';
COMMENT ON TABLE market_transactions IS 'Historical trading data';
COMMENT ON TABLE game_sessions IS 'Active game sessions and turn management';
