const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// 👉 Servir index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// 👉 Servir CSS, JS e imágenes
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/js", express.static(path.join(__dirname, "js")));
app.use("/imagen", express.static(path.join(__dirname, "imagen")));

// 🔌 Conexión a la base de datos
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "parqueadero_misama"
});

db.connect(err => {
  if (err) {
    console.log("❌ Error de conexión: ", err);
  } else {
    console.log("✅ Conectado a la base de datos");
  }
});

// 📌 Registrar entrada
app.post("/entrada", (req, res) => {
  const { placa, tipo_vehiculo, hora_entrada } = req.body;

  const sql = `INSERT INTO registros (placa, tipo_vehiculo, hora_de_entrada) VALUES (?, ?, ?)`;

  db.query(sql, [placa, tipo_vehiculo, hora_entrada], (err, result) => {
    if (err) {
      console.error("❌ Error al guardar entrada:", err);
      res.status(500).send("Error al guardar entrada");
    } else {
      res.send("✅ Entrada registrada con éxito");
    }
  });
});

// 📌 Registrar salida
app.post("/salida", (req, res) => {
  const { placa, hora_salida } = req.body;

  // 1️⃣ Traer datos de la entrada para calcular
  const sqlSelect = `SELECT hora_de_entrada, tipo_vehiculo FROM registros WHERE placa = ? AND hora_de_salida IS NULL ORDER BY id DESC LIMIT 1`;

  db.query(sqlSelect, [placa], (err, rows) => {
    if (err) return res.status(500).send("❌ Error al buscar registro");

    if (rows.length === 0) return res.status(404).send("⚠️ No se encontró entrada activa");

    const { hora_de_entrada, tipo_vehiculo } = rows[0];

    // Calcular tiempo y valor
    const [h1, m1, s1] = hora_de_entrada.split(":").map(Number);
    const [h2, m2, s2] = hora_salida.split(":").map(Number);

    let tiempo_total = (h2 * 3600 + m2 * 60 + s2) - (h1 * 3600 + m1 * 60 + s1);
    if (tiempo_total < 0) tiempo_total += 24 * 3600;

    const tarifa = tipo_vehiculo === "carro" ? 50 : 30;
    const valor_a_pagar = tiempo_total * tarifa;

    // 2️⃣ Actualizar registro
    const sqlUpdate = `UPDATE registros 
                       SET hora_de_salida=?, tiempo_total=?, valor_a_pagar=? 
                       WHERE placa=? AND hora_de_salida IS NULL`;

    db.query(sqlUpdate, [hora_salida, tiempo_total, valor_a_pagar, placa], (err2) => {
      if (err2) {
        console.error("❌ Error al registrar salida:", err2);
        res.status(500).send("Error al registrar salida");
      } else {
        res.send("✅ Salida registrada con éxito");
      }
    });
  });
});

// 🚦 Servidor corriendo
app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
