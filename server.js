const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/api/projects', (req, res) => {
  const { category } = req.query;
  let rows;
  if (category && category !== 'all') {
    rows = db
      .prepare(
        `SELECT id, icon, title, description, category, tags, featured
         FROM projects WHERE category = ? ORDER BY sort_order ASC`
      )
      .all(category);
  } else {
    rows = db
      .prepare(
        `SELECT id, icon, title, description, category, tags, featured
         FROM projects ORDER BY sort_order ASC`
      )
      .all();
  }
  res.json(
    rows.map((r) => ({
      ...r,
      tags: JSON.parse(r.tags),
      featured: Boolean(r.featured),
    }))
  );
});

app.get('/api/experience', (_req, res) => {
  const rows = db
    .prepare(`SELECT id, role, company, date_range, points FROM experience ORDER BY sort_order ASC`)
    .all();
  res.json(rows.map((r) => ({ ...r, points: JSON.parse(r.points) })));
});

app.get('/api/certifications', (_req, res) => {
  const rows = db
    .prepare(`SELECT id, icon, name, issuer_date FROM certifications ORDER BY sort_order ASC`)
    .all();
  res.json(rows);
});

app.get('/api/stats', (_req, res) => {
  const views = db.prepare(`SELECT value FROM site_stats WHERE key = 'page_views'`).get();
  const messages = db.prepare(`SELECT COUNT(*) AS c FROM contact_messages`).get();
  const projects = db.prepare(`SELECT COUNT(*) AS c FROM projects`).get();
  res.json({
    pageViews: views?.value ?? 0,
    messageCount: messages.c,
    projectCount: projects.c,
  });
});

app.post('/api/stats/view', (_req, res) => {
  db.prepare(`UPDATE site_stats SET value = value + 1 WHERE key = 'page_views'`).run();
  const views = db.prepare(`SELECT value FROM site_stats WHERE key = 'page_views'`).get();
  res.json({ pageViews: views.value });
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const result = db
    .prepare(`INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)`)
    .run(name.trim(), email.trim(), message.trim());

  res.status(201).json({
    success: true,
    id: result.lastInsertRowid,
    message: 'Message saved to database. I will get back to you soon!',
  });
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'ziyadkhan.html'));
});

app.listen(PORT, () => {
  console.log(`Portfolio running at http://localhost:${PORT}`);
});
