const express = require("express");
const os = require("os");
const mysql = require("mysql2/promise");

const app = express();

const serverName = process.env.SERVER_NAME || "Unknown";
const hostname = os.hostname();

let db;

async function initDB() {
  let connected = false;

  while (!connected) {
    try {
      db = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10
      });

      await db.query(`
        CREATE TABLE IF NOT EXISTS counter (
          id INT PRIMARY KEY,
          jumlah INT
        )
      `);

      await db.query(`
        INSERT INTO counter (id, jumlah)
        VALUES (1, 0)
        ON DUPLICATE KEY UPDATE id = id
      `);

      connected = true;
      console.log("Database connected");
    } catch (err) {
      console.log("Menunggu database siap...");
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

app.get("/", async (req, res) => {
  try {
    await db.query("UPDATE counter SET jumlah = jumlah + 1 WHERE id = 1");
    const [rows] = await db.query("SELECT jumlah FROM counter WHERE id = 1");
    const count = rows[0].jumlah;

    res.send(`
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Sistem Terdistribusi</title>
  <style>
    * { box-sizing: border-box; font-family: Arial, sans-serif; }
    body {
      margin: 0; min-height: 100vh;
      background: linear-gradient(135deg, #0f172a, #1e3a8a);
      color: white; display: flex; align-items: center; justify-content: center;
    }
    .container {
      width: 90%; max-width: 900px;
      background: rgba(255,255,255,0.1);
      border-radius: 24px; padding: 40px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.3);
      text-align: center;
    }
    .badge {
      display: inline-block; background: #22c55e; color: #052e16;
      padding: 8px 16px; border-radius: 999px; font-weight: bold;
      margin-bottom: 20px;
    }
    h1 { font-size: 42px; margin-bottom: 10px; }
    .subtitle { color: #dbeafe; font-size: 18px; margin-bottom: 35px; }
    .server-box {
      margin-top: 35px; padding: 24px; background: white;
      color: #0f172a; border-radius: 18px;
    }
    .server-name { font-size: 34px; font-weight: bold; color: #2563eb; }
    .counter { font-size: 28px; margin-top: 15px; color: #22c55e; font-weight: bold; }
    .card-wrapper {
      display: grid; grid-template-columns: repeat(3, 1fr);
      gap: 20px; margin-top: 30px;
    }
    .card {
      background: rgba(255,255,255,0.14);
      padding: 24px; border-radius: 18px;
      border: 1px solid rgba(255,255,255,0.2);
    }
    .card h3 { color: #93c5fd; font-size: 16px; }
    .card p { font-size: 22px; font-weight: bold; }
    button {
      margin-top: 25px; padding: 12px 24px; border: none;
      border-radius: 12px; background: #2563eb; color: white;
      font-size: 16px; cursor: pointer;
    }
    .footer { margin-top: 30px; font-size: 14px; color: #bfdbfe; }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">SYSTEM ONLINE</div>
    <h1>Sistem Terdistribusi</h1>
    <p class="subtitle">Load balancing + fault tolerance + shared database</p>

    <div class="server-box">
      <p>Dilayani oleh:</p>
      <div class="server-name">${serverName}</div>
      <div>Hostname: ${hostname}</div>
      <div class="counter">Total Request: ${count}</div>
    </div>

    <div class="card-wrapper">
      <div class="card"><h3>Load Balancer</h3><p>Nginx</p></div>
      <div class="card"><h3>Jumlah Node</h3><p>4 Node</p></div>
      <div class="card"><h3>Database</h3><p>MySQL</p></div>
    </div>

    <button onclick="location.reload()">Refresh</button>

    <div class="footer">
      Counter disimpan di database dan digunakan bersama oleh semua server.
    </div>
  </div>
</body>
</html>
    `);
  } catch (err) {
    res.status(500).send("Database belum siap, refresh beberapa detik lagi.");
  }
});

initDB().then(() => {
  app.listen(3000, () => {
    console.log(serverName + " jalan");
  });
});