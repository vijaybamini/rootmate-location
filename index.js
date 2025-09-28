const express = require('express');
const cors = require('cors'); 
const path = require('path');
const { open } = require("sqlite");
const sqlite3 = require("sqlite3");

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // <-- Needed for req.body to work!

const dbPath = path.join(__dirname, "buslocation.db");

let db = null;

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    app.listen(3000, () => {
      console.log("Server Running at http://localhost:3000/");
    });
  } catch (e) {
    console.log(`DB Error: ${e.message}`);
    process.exit(1);
  }
};

// ------------------- ROUTES ------------------- //

// Get all bus status
app.get("/busstatus/", async (request, response) => {
  const getlocationQuery = `SELECT * FROM busstatus`;
  const locationsArray = await db.all(getlocationQuery);
  response.send(locationsArray);
});  

// Start location update
app.post('/sendlocation/start/:busnumber', async (req, res) => {
  try {
    const { busnumber } = req.params;
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: 'Latitude and Longitude required' });
    }

    await db.run(
      `UPDATE busstatus
       SET LATITUDE = ?, LONGITUDE = ?, STATUS = 1
       WHERE BUSNUMBER = ?`,
      [latitude, longitude, busnumber]
    );

    res.json({ message: 'Location updated and bus started' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Stop location update
app.post('/sendlocation/stop/:busnumber', async (req, res) => {
  try {
    const { busnumber } = req.params;
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: 'Latitude and Longitude required' });
    }

    await db.run(
      `UPDATE busstatus
       SET LATITUDE = ?, LONGITUDE = ?, STATUS = 0
       WHERE BUSNUMBER = ?`,
      [latitude, longitude, busnumber]
    );

    res.json({ message: 'Location updated and bus stopped' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get single bus location by busnumber
app.get("/busstatus/:busnumber", async (request, response) => { 
  try {
    const { busnumber } = request.params;

    const getlocationQuery = `
      SELECT *
      FROM busstatus 
      WHERE BUSNUMBER = ?;
    `;

    const busData = await db.get(getlocationQuery, [busnumber]);

    if (!busData) {
      return response.status(404).json({ error: "Bus not found" });
    }

    response.json(busData);
  } catch (err) {
    console.error(err);
    response.status(500).json({ error: 'Database error' });
  }
});

initializeDBAndServer();
