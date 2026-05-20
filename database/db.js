const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'portfolio.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      icon TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'all',
      tags TEXT NOT NULL,
      featured INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS experience (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      company TEXT NOT NULL,
      date_range TEXT NOT NULL,
      points TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      icon TEXT NOT NULL,
      name TEXT NOT NULL,
      issuer_date TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_stats (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function seedIfEmpty() {
  const projectCount = db.prepare('SELECT COUNT(*) AS c FROM projects').get().c;
  if (projectCount > 0) return;

  const insertProject = db.prepare(`
    INSERT INTO projects (icon, title, description, category, tags, featured, sort_order)
    VALUES (@icon, @title, @description, @category, @tags, @featured, @sort_order)
  `);

  const projects = [
    {
      icon: '🔍',
      title: 'OCR Based Parking System',
      description:
        'An interactive dashboard that detects and reads vehicle license plates using Python and OpenCV. Optical Character Recognition extracts the plate text and all data is stored in a MySQL database.',
      category: 'data',
      tags: JSON.stringify(['Python', 'OpenCV', 'MySQL', 'HTML/CSS/JS']),
      featured: 1,
      sort_order: 1,
    },
    {
      icon: '🏠',
      title: 'Airbnb Clone',
      description:
        'A fully functional accommodation platform clone with property listings, search, reservations, and booking flows. Built on MVC architecture with authentication and responsive UI using the MERN stack.',
      category: 'fullstack',
      tags: JSON.stringify(['Node.js', 'Express.js', 'MongoDB', 'EJS', 'Bootstrap']),
      featured: 1,
      sort_order: 2,
    },
    {
      icon: '🅿️',
      title: 'Arduino Parking System',
      description:
        'An intelligent hardware-software parking system using Arduino UNO, servo motors and proximity sensors. Integrates a live webpage to display available spaces and automatically denies access when full.',
      category: 'hardware',
      tags: JSON.stringify(['Arduino IDE', 'HTML', 'CSS', 'JavaScript']),
      featured: 0,
      sort_order: 3,
    },
    {
      icon: '🌤️',
      title: 'Weather Monitoring App',
      description:
        'A React-based weather monitoring application that visualizes live weather conditions for any city worldwide by integrating the OpenWeatherMap API with a clean, responsive UI.',
      category: 'frontend',
      tags: JSON.stringify(['ReactJs', 'Weather API', 'JavaScript', 'CSS']),
      featured: 0,
      sort_order: 4,
    },
    {
      icon: '🎵',
      title: 'Spotify Clone',
      description:
        'A pixel-faithful clone of the Spotify web interface, implementing key UI components, music player controls, and responsive styling with HTML, CSS and Bootstrap.',
      category: 'frontend',
      tags: JSON.stringify(['HTML', 'CSS', 'Bootstrap']),
      featured: 0,
      sort_order: 5,
    },
  ];

  const tx = db.transaction((rows) => {
    rows.forEach((row) => insertProject.run(row));
  });
  tx(projects);

  const insertExp = db.prepare(`
    INSERT INTO experience (role, company, date_range, points, sort_order)
    VALUES (@role, @company, @date_range, @points, @sort_order)
  `);

  const experiences = [
    {
      role: 'Cybersecurity Consultant Intern',
      company: '@ ZAHF Technologies',
      date_range: 'Sep 2025 – Oct 2025',
      points: JSON.stringify([
        'Installed and deployed DLP solution via ORACLE VirtualBox environment.',
        'In-depth deployment of the GTB Technologies DLP product suite.',
        'Resolved client queries on data loss prevention configuration and usage.',
      ]),
      sort_order: 1,
    },
    {
      role: 'Technical Staff (Full Time)',
      company: '@ AWTL, Riyadh',
      date_range: 'Jan 2025 – Sep 2025',
      points: JSON.stringify([
        'Managed ERP solution — data management on Excel and IoT device configuration.',
        'Maintained and enhanced the company website using web development skills.',
        'Designed a structured MySQL database for advanced vehicle tracking and efficiency.',
        'Leveraged React to improve performance and functionality of the work webpage.',
      ]),
      sort_order: 2,
    },
    {
      role: 'Database Manager Intern',
      company: '@ WeDo Solutions',
      date_range: 'Jun 2024 – Jul 2024',
      points: JSON.stringify([
        'Applied data management skills to contribute to organizational workflows.',
        'Enhanced and maintained data pipelines using MySQL and MS Excel.',
      ]),
      sort_order: 3,
    },
  ];

  const expTx = db.transaction((rows) => {
    rows.forEach((row) => insertExp.run(row));
  });
  expTx(experiences);

  const insertCert = db.prepare(`
    INSERT INTO certifications (icon, name, issuer_date, sort_order)
    VALUES (@icon, @name, @issuer_date, @sort_order)
  `);

  const certs = [
    { icon: '🐍', name: 'Python Beginner Certification', issuer_date: 'W2Schools · May 2023', sort_order: 1 },
    { icon: '🌐', name: 'Apna College DSA in Java Certification', issuer_date: 'Apna College · Aug 2024', sort_order: 2 },
    { icon: '🛡️', name: 'Apna College Full Stack Development Certification', issuer_date: 'Apna College · Sep 2024', sort_order: 3 },
  ];

  const certTx = db.transaction((rows) => {
    rows.forEach((row) => insertCert.run(row));
  });
  certTx(certs);

  db.prepare(`INSERT OR IGNORE INTO site_stats (key, value) VALUES ('page_views', 0)`).run();
}

initSchema();
seedIfEmpty();

module.exports = db;
