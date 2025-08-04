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

async function setupDatabase() {
  let pool;
  
  try {
    console.log('🔧 Setting up Space Adventure Game database...\n');
    
    // Connect to PostgreSQL
    pool = new Pool(dbConfig);
    
    console.log('1️⃣ Connecting to PostgreSQL...');
    await pool.query('SELECT NOW()');
    console.log('✅ Connected to PostgreSQL\n');
    
    // Check if database exists
    console.log('2️⃣ Checking for existing database...');
    const dbCheckResult = await pool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [gameDbName]
    );
    
    if (dbCheckResult.rows.length === 0) {
      console.log(`📦 Creating database: ${gameDbName}`);
      await pool.query(`CREATE DATABASE ${gameDbName}`);
      console.log('✅ Database created successfully\n');
    } else {
      console.log(`✅ Database ${gameDbName} already exists\n`);
    }
    
    // Close connection to default database
    await pool.end();
    
    // Connect to game database
    console.log('3️⃣ Connecting to game database...');
    const gameDbConfig = { ...dbConfig, database: gameDbName };
    pool = new Pool(gameDbConfig);
    
    // Read and execute schema
    console.log('4️⃣ Reading database schema...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    console.log('5️⃣ Executing database schema...');
    await pool.query(schema);
    console.log('✅ Database schema created successfully\n');
    
    // Verify tables were created
    console.log('6️⃣ Verifying table creation...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('📋 Created tables:');
    tablesResult.rows.forEach(row => {
      console.log(`   • ${row.table_name}`);
    });
    
    console.log('\n🎉 Database setup completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Copy .env.example to .env');
    console.log('   2. Update database credentials in .env');
    console.log('   3. Run: npm install');
    console.log('   4. Run: npm start');
    console.log(`   5. Visit: http://localhost:3000/login\n`);
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    console.log('\n🔍 Troubleshooting:');
    console.log('   • Make sure PostgreSQL is running');
    console.log('   • Check your database credentials');
    console.log('   • Ensure the database user has CREATE DATABASE permissions');
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

// Run setup if called directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;
