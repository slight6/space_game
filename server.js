const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const { testConnection, pool } = require('./database/connection');
const authRoutes = require('./routes/auth');
const { isLoggedIn, requireAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Static files
app.use('/public', express.static('public'));

// Routes
app.use('/auth', authRoutes);

// API Routes
app.get('/api/player/current', requireAuth, async (req, res) => {
    try {
        console.log('API: Getting current player for user:', req.session.userId);
        
        const result = await pool.query(`
            SELECT p.*, u.username 
            FROM players p 
            JOIN users u ON p.user_id = u.id 
            WHERE p.user_id = $1
        `, [req.session.userId]);
        
        if (result.rows.length === 0) {
            console.log('API: No player found for user:', req.session.userId);
            return res.status(404).json({ error: 'Player not found' });
        }
        
        const player = result.rows[0];
        console.log('API: Found player:', player);
        
        // Convert to expected format
        const playerData = {
            id: player.id,
            username: player.character_name || player.username,
            ship_name: "Star Scraper",
            ship_type: "Peeler",
            credits: player.credits,
            turns: 2000,
            max_turns: 2000,
            awareness: player.awareness_points || 100,
            max_awareness: 100,
            karma: player.karma,
            faction: player.faction,
            cargo_used: 0,
            cargo_max: 50,
            crew_current: 3,
            crew_max: 8,
            fuel_current: 100,
            fuel_max: 100,
            last_login: player.created_at,
            created_at: player.created_at
        };
        
        console.log('API: Returning player data:', playerData);
        res.json(playerData);
    } catch (error) {
        console.error('API Error getting current player:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/player/location', requireAuth, async (req, res) => {
    try {
        console.log('API: Getting location for user:', req.session.userId);
        
        const playerResult = await pool.query('SELECT id FROM players WHERE user_id = $1', [req.session.userId]);
        if (playerResult.rows.length === 0) {
            console.log('API: No player found for location request');
            return res.status(404).json({ error: 'Player not found' });
        }
        
        const playerId = playerResult.rows[0].id;
        console.log('API: Getting location for player ID:', playerId);
        
        // Get player location
        const locationResult = await pool.query(`
            SELECT * FROM player_locations WHERE player_id = $1
        `, [playerId]);
        
        let location = null;
        if (locationResult.rows.length > 0) {
            location = locationResult.rows[0];
            console.log('API: Found location:', location);
        } else {
            console.log('API: No location found, creating default...');
            // Create default location
            const habitablePlanets = ['Xesice', 'Yimiwe', 'Xakobu'];
            const randomPlanet = habitablePlanets[Math.floor(Math.random() * habitablePlanets.length)];
            
            await pool.query(`
                INSERT INTO player_locations (player_id, solar_system, planet, last_movement, created_at, updated_at)
                VALUES ($1, 'Zepiyu', $2, NOW(), NOW(), NOW())
            `, [playerId, randomPlanet]);
            
            const newLocationResult = await pool.query(`
                SELECT * FROM player_locations WHERE player_id = $1
            `, [playerId]);
            location = newLocationResult.rows[0];
            console.log('API: Created new location:', location);
        }
        
        // Get destinations from universe data
        let destinations = [];
        
        try {
            const universeData = JSON.parse(
                await fs.readFile('./data/random_solar_system.json', 'utf8')
            );
            
            console.log('API: Loaded universe data, planets:', universeData.planets.length);
            
            // Add planets as destinations
            universeData.planets.forEach(planet => {
                destinations.push({
                    type: 'planet',
                    solar_system: universeData.system_name,
                    planet: planet.name,
                    moon: null,
                    port: null,
                    display_name: `Planet ${planet.name}`,
                    description: `${planet.type} world at ${planet.distance_from_star_AU} AU`
                });
                
                // Add moons
                if (planet.moons) {
                    planet.moons.forEach(moon => {
                        destinations.push({
                            type: 'moon',
                            solar_system: universeData.system_name,
                            planet: planet.name,
                            moon: moon.name,
                            port: null,
                            display_name: `${moon.name} (${planet.name})`,
                            description: `Moon orbiting ${planet.name}`
                        });
                        
                        if (moon.port) {
                            destinations.push({
                                type: 'port',
                                solar_system: universeData.system_name,
                                planet: planet.name,
                                moon: moon.name,
                                port: moon.port,
                                display_name: `Port ${moon.port}`,
                                description: `Space station on ${moon.name}`
                            });
                        }
                    });
                }
            });
            
            console.log('API: Generated destinations:', destinations.length);
        } catch (error) {
            console.error('API: Error loading universe data:', error);
        }
        
        // Get nearby players (simplified for now)
        const nearbyResult = await pool.query(`
            SELECT pl.*, p.character_name as username
            FROM player_locations pl
            JOIN players p ON pl.player_id = p.id
            WHERE pl.player_id != $1 
            AND pl.solar_system = $2
            ORDER BY pl.last_movement DESC
        `, [playerId, location?.solar_system || 'Zepiyu']);
        
        const nearbyPlayers = {
            direct: [],
            nearby: nearbyResult.rows.map(p => ({
                ...p,
                travel_time: '5-15 minutes',
                threat_level: 'moderate',
                location_description: p.planet
            })),
            distant: []
        };

        const responseData = {
            location,
            nearbyPlayers,
            destinations
        };
        
        console.log('API: Returning location data with', destinations.length, 'destinations');
        res.json(responseData);
        
    } catch (error) {
        console.error('API: Error getting location data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/player/move', requireAuth, async (req, res) => {
    try {
        console.log('API: Move request for user:', req.session.userId);
        
        const playerResult = await pool.query('SELECT id FROM players WHERE user_id = $1', [req.session.userId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        
        const playerId = playerResult.rows[0].id;
        const destination = req.body.destination;
        
        console.log('API: Moving player', playerId, 'to:', destination);
        
        // Update player location
        await pool.query(`
            UPDATE player_locations 
            SET solar_system = $2, planet = $3, moon = $4, port = $5, 
                last_movement = NOW(), updated_at = NOW()
            WHERE player_id = $1
        `, [
            playerId, 
            destination.solar_system, 
            destination.planet, 
            destination.moon, 
            destination.port
        ]);
        
        console.log('API: Movement successful');
        res.json({ success: true, message: `Moved to ${destination.display_name}` });
        
    } catch (error) {
        console.error('API: Error moving player:', error);
        res.status(500).json({ error: 'Movement failed: ' + error.message });
    }
});

// Test route
app.get('/test', requireAuth, (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>API Test</title>
        </head>
        <body>
            <h1>API Test Page</h1>
            <button onclick="testPlayerAPI()">Test Player API</button>
            <button onclick="testLocationAPI()">Test Location API</button>
            <div id="results"></div>

            <script>
                async function testPlayerAPI() {
                    const results = document.getElementById('results');
                    results.innerHTML += '<br>Testing /api/player/current...<br>';
                    
                    try {
                        const response = await fetch('/api/player/current');
                        results.innerHTML += \`Status: \${response.status}<br>\`;
                        
                        if (response.ok) {
                            const data = await response.json();
                            results.innerHTML += \`<pre>\${JSON.stringify(data, null, 2)}</pre><br>\`;
                        } else {
                            const error = await response.text();
                            results.innerHTML += \`Error: \${error}<br>\`;
                        }
                    } catch (error) {
                        results.innerHTML += \`Exception: \${error.message}<br>\`;
                    }
                }

                async function testLocationAPI() {
                    const results = document.getElementById('results');
                    results.innerHTML += '<br>Testing /api/player/location...<br>';
                    
                    try {
                        const response = await fetch('/api/player/location');
                        results.innerHTML += \`Status: \${response.status}<br>\`;
                        
                        if (response.ok) {
                            const data = await response.json();
                            results.innerHTML += \`<pre>\${JSON.stringify(data, null, 2)}</pre><br>\`;
                        } else {
                            const error = await response.text();
                            results.innerHTML += \`Error: \${error}<br>\`;
                        }
                    } catch (error) {
                        results.innerHTML += \`Exception: \${error.message}<br>\`;
                    }
                }
            </script>
        </body>
        </html>
    `);
});

// Protected main game route
app.get('/', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Login page (redirect if already logged in)
app.get('/login', isLoggedIn, (req, res) => {
    if (req.session.userId) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Admin data routes
app.get('/data/:filename', requireAuth, async (req, res) => {
    try {
        const filename = req.params.filename;
        const allowedFiles = ['random_solar_system.json', 'players.json', 'ships.json', 'market.json', 'ports.json'];
        
        if (!allowedFiles.includes(filename)) {
            return res.status(404).json({ error: 'File not found' });
        }
        
        const data = await fs.readFile(path.join(__dirname, 'data', filename), 'utf8');
        res.json(JSON.parse(data));
    } catch (error) {
        res.status(500).json({ error: 'Error reading file' });
    }
});

app.post('/admin/save/:type', requireAuth, async (req, res) => {
    try {
        const type = req.params.type;
        const data = req.body.data;
        
        const fileMap = {
            'universe': 'random_solar_system.json',
            'players': 'players.json',
            'ships': 'ships.json',
            'market': 'market.json',
            'ports': 'ports.json'
        };
        
        const filename = fileMap[type];
        if (!filename) {
            return res.status(400).json({ error: 'Invalid data type' });
        }
        
        // Validate JSON
        JSON.parse(data);
        
        await fs.writeFile(path.join(__dirname, 'data', filename), data, 'utf8');
        res.json({ success: true, message: `${type} data saved successfully` });
        
    } catch (error) {
        res.status(400).json({ error: 'Invalid JSON data' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Space Game server running on http://localhost:${PORT}`);
    
    // Test database connection
    testConnection().then(() => {
        console.log('✅ Database connection verified');
    }).catch(err => {
        console.error('❌ Database connection failed:', err.message);
    });
});