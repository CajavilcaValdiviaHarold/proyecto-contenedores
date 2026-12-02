const express = require('express');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const config = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(process.env.DB_SERVER_PUBLIC_KEY_FILE ? {
    serverPublicKey: fs.readFileSync(process.env.DB_SERVER_PUBLIC_KEY_FILE),
  } : {}),
};

let pool;

async function conectar() {
  pool = mysql.createPool(config);
  await pool.query(
    'CREATE TABLE IF NOT EXISTS tareas (id INT AUTO_INCREMENT PRIMARY KEY, titulo VARCHAR(255) NOT NULL)'
  );
}

app.get('/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok', base_de_datos: 'conectada' });
  } catch (error) { next(error); }
});

app.get('/tareas', async (req, res, next) => {
  try {
    const [filas] = await pool.query('SELECT * FROM tareas ORDER BY id DESC');
    res.json(filas);
  } catch (error) { next(error); }
});

app.post('/tareas', async (req, res, next) => {
  const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';
  if (!titulo || titulo.length > 255) {
    return res.status(400).json({ error: 'El título debe contener entre 1 y 255 caracteres.' });
  }
  try {
    const [resultado] = await pool.query('INSERT INTO tareas (titulo) VALUES (?)', [titulo]);
    res.status(201).json({ id: resultado.insertId, titulo });
  } catch (error) { next(error); }
});

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la solicitud debe ser un JSON válido.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La solicitud supera el tamaño permitido.' });
  }
  console.error('Error de solicitud:', error.code || error.message);
  res.status(503).json({ error: 'El servicio no está disponible. Intenta nuevamente.' });
});

const intentar = async () => {
  try {
    await conectar();
    app.listen(3000, () => console.log('API lista en el puerto 3000'));
  } catch (e) {
    console.log('Esperando a la base de datos...');
    setTimeout(intentar, 3000);
  }
};

intentar();