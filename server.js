const express = require('express');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Serve data files
app.use('/data', express.static(path.join(__dirname, 'data')));

// Admin endpoints
app.post('/admin/save/:type', async (req, res) => {
    try {
        const { type } = req.params;
        const data = req.body;
        
        // Validate file type
        const allowedTypes = ['players', 'ports', 'ships', 'market', 'universe'];
        if (!allowedTypes.includes(type)) {
            return res.status(400).json({ error: 'Invalid data type' });
        }
        
        // Write to file
        const filePath = path.join(__dirname, 'data', `${type}.json`);
        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
        
        console.log(`Admin saved ${type} data`);
        res.json({ success: true, message: `${type} data saved successfully` });
        
    } catch (error) {
        console.error('Error saving admin data:', error);
        res.status(500).json({ error: 'Failed to save data' });
    }
});

// Basic route for the main game
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Space Game server running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard available at http://localhost:${PORT}`);
});

module.exports = app;
