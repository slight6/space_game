#!/usr/bin/env node

const fs = require('fs').promises;
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

// Database configuration
const dbConfig = {
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: 'postgres', // Connect to default database first
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
};

const gameDbName = process.env.DB_NAME || 'space_game';

class DatabaseMigration {
  constructor() {
    this.pool = null;
  }

  async connect(dbName = 'postgres') {
    if (this.pool) await this.pool.end();
    
    const config = { ...dbConfig, database: dbName };
    this.pool = new Pool(config);
    
    // Test connection
    await this.pool.query('SELECT NOW()');
    console.log(`✅ Connected to database: ${dbName}`);
  }

  async createDatabase() {
    console.log('🔧 Setting up Space Adventure Game database...\n');
    
    // Connect to default postgres database
    await this.connect('postgres');
    
    // Check if database exists
    console.log('📦 Checking for existing database...');
    const dbCheckResult = await this.pool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [gameDbName]
    );
    
    if (dbCheckResult.rows.length === 0) {
      console.log(`🏗️  Creating database: ${gameDbName}`);
      await this.pool.query(`CREATE DATABASE ${gameDbName}`);
      console.log('✅ Database created successfully');
    } else {
      console.log(`✅ Database ${gameDbName} already exists`);
    }
    
    // Connect to game database
    await this.connect(gameDbName);
  }

  async createSchema() {
    console.log('📋 Creating database schema...');
    
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    await this.pool.query(schema);
    console.log('✅ Database schema created successfully');
  }

  async loadJsonData(filename) {
    try {
      const filePath = path.join(__dirname, '..', 'data', filename);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.log(`⚠️  Could not load ${filename}: ${error.message}`);
      return null;
    }
  }

  async migrateSolarSystem() {
    console.log('🌌 Migrating solar system data...');
    
    const universeData = await this.loadJsonData('random_solar_system.json');
    if (!universeData) return;

    // Insert solar system
    const systemResult = await this.pool.query(`
      INSERT INTO solar_systems (name, star_name, star_type, star_mass_solar, star_luminosity)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [
      universeData.system_name,
      universeData.star.name,
      universeData.star.type,
      universeData.star.mass_solar,
      universeData.star.luminosity
    ]);

    let systemId = systemResult.rows[0]?.id;
    if (!systemId) {
      console.log('ℹ️  Solar system already exists, getting existing ID...');
      const existingSystem = await this.pool.query(
        'SELECT id FROM solar_systems WHERE name = $1',
        [universeData.system_name]
      );
      systemId = existingSystem.rows[0].id;
    }

    // Insert planets and moons
    for (const planet of universeData.planets) {
      const planetResult = await this.pool.query(`
        INSERT INTO planets (solar_system_id, name, type, distance_from_star_au, gravity, atmosphere, trade_elements)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
        RETURNING id
      `, [
        systemId,
        planet.name,
        planet.type,
        planet.distance_from_star_AU,
        planet.gravity,
        planet.atmosphere,
        planet.trade_elements
      ]);

      let planetId = planetResult.rows[0]?.id;
      if (!planetId) {
        const existingPlanet = await this.pool.query(
          'SELECT id FROM planets WHERE name = $1 AND solar_system_id = $2',
          [planet.name, systemId]
        );
        planetId = existingPlanet.rows[0]?.id;
      }

      if (!planetId) continue;

      // Insert moons
      if (planet.moons) {
        for (const moon of planet.moons) {
          const moonResult = await this.pool.query(`
            INSERT INTO moons (planet_id, name, is_port, resources)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT DO NOTHING
            RETURNING id
          `, [
            planetId,
            moon.name,
            moon.is_port || false,
            JSON.stringify(moon.resources || [])
          ]);

          // Create port if this moon is a port
          if (moon.is_port && moonResult.rows[0]?.id) {
            await this.pool.query(`
              INSERT INTO ports (moon_id, name, credits, capacity, docking_fee)
              VALUES ($1, $2, $3, $4, $5)
              ON CONFLICT DO NOTHING
            `, [
              moonResult.rows[0].id,
              `Port ${moon.name}`,
              1000, // Default credits
              100,  // Default capacity
              1     // Default docking fee
            ]);
          }
        }
      }
    }

    console.log(`✅ Migrated solar system: ${universeData.system_name}`);
    console.log(`   📍 ${universeData.planets.length} planets`);
    
    const totalMoons = universeData.planets.reduce((sum, planet) => 
      sum + (planet.moons ? planet.moons.length : 0), 0
    );
    const totalPorts = universeData.planets.reduce((sum, planet) => 
      sum + (planet.moons ? planet.moons.filter(m => m.is_port).length : 0), 0
    );
    
    console.log(`   🌙 ${totalMoons} moons`);
    console.log(`   🏢 ${totalPorts} ports`);
  }

  async migrateMarketData() {
    console.log('💰 Migrating market data...');
    
    const marketData = await this.loadJsonData('market.json');
    if (!marketData) return;

    // Get all ports from database
    const portsResult = await this.pool.query(`
      SELECT p.id, p.name, m.name as moon_name 
      FROM ports p 
      JOIN moons m ON p.moon_id = m.id
    `);

    const portsByMoonName = {};
    portsResult.rows.forEach(port => {
      // Match port names from market.json (e.g., "port_roca" matches moon "Roca")
      const moonName = port.moon_name.toLowerCase();
      portsByMoonName[moonName] = port.id;
    });

    // Insert market data for each port
    for (const [portKey, portMarket] of Object.entries(marketData.port_markets)) {
      // Extract moon name from port key (e.g., "port_roca" -> "roca")
      const moonName = portKey.replace('port_', '');
      const portId = portsByMoonName[moonName];

      if (!portId) {
        console.log(`⚠️  Could not find port for moon: ${moonName}`);
        continue;
      }

      // Insert market prices for each commodity
      for (const [commodity, price] of Object.entries(portMarket.current_prices)) {
        const basePrice = marketData.base_prices[commodity]?.base_value || price;
        const supply = portMarket.supply_demand[commodity]?.supply || 'medium';
        const demand = portMarket.supply_demand[commodity]?.demand || 'medium';
        const volume = portMarket.trade_volume[commodity] || 0;

        await this.pool.query(`
          INSERT INTO port_markets (port_id, commodity, current_price, base_price, supply_level, demand_level, trade_volume)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (port_id, commodity) DO UPDATE SET
            current_price = $3,
            base_price = $4,
            supply_level = $5,
            demand_level = $6,
            trade_volume = $7
        `, [portId, commodity, price, basePrice, supply, demand, volume]);
      }
    }

    console.log('✅ Market data migrated successfully');
  }

  async migratePlayerData() {
    console.log('👥 Migrating player data...');
    
    const playersData = await this.loadJsonData('players.json');
    if (!playersData) return;

    // This will be handled when users register through the UI
    console.log('ℹ️  Player data will be created through user registration');
  }

  async migrateShipData() {
    console.log('🚀 Migrating ship data...');
    
    const shipsData = await this.loadJsonData('ships.json');
    if (!shipsData) {
      console.log('ℹ️  Using default ship data from schema');
      return;
    }

    // Clear existing ships and insert new ones
    await this.pool.query('DELETE FROM ships');
    
    for (const ship of shipsData.ship_types) {
      await this.pool.query(`
        INSERT INTO ships (name, type, cargo_capacity, fuel_capacity, speed_level, mining_level, weapon_slots, base_price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        ship.name,
        ship.type || 'peeler',
        ship.cargo_capacity,
        ship.fuel_capacity,
        ship.speed || 1,
        ship.mining_level || 1,
        ship.weapons || 0,
        ship.base_price
      ]);
    }

    console.log(`✅ Migrated ${shipsData.ship_types.length} ship types`);
  }

  async verifyMigration() {
    console.log('🔍 Verifying migration...');
    
    const tables = [
      'solar_systems',
      'planets', 
      'moons',
      'ports',
      'ships',
      'port_markets'
    ];

    for (const table of tables) {
      const result = await this.pool.query(`SELECT COUNT(*) FROM ${table}`);
      console.log(`   📊 ${table}: ${result.rows[0].count} records`);
    }
  }

  async cleanup() {
    if (this.pool) {
      await this.pool.end();
      console.log('🔧 Database connection closed');
    }
  }
}

async function runMigration() {
  const migration = new DatabaseMigration();
  
  try {
    await migration.createDatabase();
    await migration.createSchema();
    await migration.migrateSolarSystem();
    await migration.migrateMarketData();
    await migration.migrateShipData();
    await migration.migratePlayerData();
    await migration.verifyMigration();
    
    console.log('\n🎉 Database setup and migration completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Run: npm run dev');
    console.log('   2. Visit: http://localhost:3000/login');
    console.log('   3. Create your first account');
    console.log('   4. Start playing!\n');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.log('\n🔍 Troubleshooting:');
    console.log('   • Make sure PostgreSQL is running');
    console.log('   • Check your .env database credentials');
    console.log('   • Ensure the database user has CREATE DATABASE permissions');
    process.exit(1);
  } finally {
    await migration.cleanup();
  }
}

// Run migration if called directly
if (require.main === module) {
  runMigration();
}

module.exports = runMigration;
