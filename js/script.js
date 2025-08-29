let registros = JSON.parse(localStorage.getItem("registros")) || [];
const TARIFA_MOTO = 30;
const TARIFA_CARRO = 50;

// 👉 Función para guardar en BD
async function guardarEnBD(data, tipo) {
  try {
    const res = await fetch(`http://localhost:3000/${tipo}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const txt = await res.text();
    console.log("Servidor:", txt);
  } catch (err) {
    console.error("❌ Error al conectar con backend:", err);
  }
}

function guardarLocal() {
  localStorage.setItem("registros", JSON.stringify(registros));
}

function tiempoTranscurrido(entrada) {
  const ahora = new Date();
  const diff = ahora - entrada;
  const seg = Math.floor(diff / 1000);
  const min = Math.floor(seg / 60);
  const h = Math.floor(min / 60);
  if (h > 0) return `${h}h ${min % 60}m`;
  if (min > 0) return `${min}m ${seg % 60}s`;
  return `${seg}s`;
}
function costoAcumulado(tipo, entrada) {
  const seg = Math.floor((new Date() - entrada) / 1000);
  return seg * (tipo === "moto" ? TARIFA_MOTO : TARIFA_CARRO);
}

function actualizarResumenVehiculos() {
  let carros = 0,
    motos = 0,
    salidos = 0;
  const ul = document.getElementById("listaPlacas");
  ul.innerHTML = "";
  registros.forEach((r) => {
    if (!r.salida) {
      const ent = new Date(r.entrada);
      const li = document.createElement("li");
      li.textContent = `${r.tipo === "moto" ? "🛵 Moto" : "🚗 Carro"} ${
        r.placa
      } - hace ${tiempoTranscurrido(ent)} - 💰 $${costoAcumulado(
        r.tipo,
        ent
      ).toLocaleString()}`;
      ul.appendChild(li);
      if (r.tipo === "moto") motos++;
      else carros++;
    } else {
      salidos++;
    }
  });
  const total = carros + motos;
  document.getElementById("countCarros").textContent = carros;
  document.getElementById("countMotos").textContent = motos;
  document.getElementById("countTotal").textContent = total;
  document.getElementById("countSalidos").textContent = salidos;
  if (total === 0) ul.innerHTML = "<li>✅ No hay vehículos dentro</li>";
}
function actualizarTotal() {
  let total = 0;
  registros.forEach((r) => {
    if (r.salida) {
      const entrada = new Date(r.entrada),
        salida = new Date(r.salida);
      const seg = Math.ceil((salida - entrada) / 1000);
      total += seg * (r.tipo === "moto" ? TARIFA_MOTO : TARIFA_CARRO);
    }
  });
  document.getElementById(
    "totalBox"
  ).textContent = `💰 Total Recaudado: $${total.toLocaleString()}`;
}

// 👉 Entrada
function registrarEntrada() {
  const placa = document.getElementById("placa").value.toUpperCase().trim();
  const tipo = document.getElementById("tipo").value;
  if (!placa) return alert("Ingrese placa válida");
  if (registros.find((r) => r.placa === placa && !r.salida))
    return alert("Vehículo ya registrado");

  const entrada = new Date();
  registros.push({ placa, tipo, entrada: entrada.toISOString() });
  guardarLocal();

  // 📤 Enviar a la BD
  guardarEnBD({
    placa,
    tipo_vehiculo: tipo,
    hora_entrada: entrada.toLocaleTimeString("es-CO", { hour12: false }),
  }, "entrada");

  actualizarResumenVehiculos();
  alert(`Entrada registrada para ${placa}`);
  document.getElementById("placa").value = "";
}

// 👉 Salida
function registrarSalida() {
  const placa = document.getElementById("placa").value.toUpperCase().trim();
  const registro = registros.find((r) => r.placa === placa && !r.salida);
  if (!registro) return alert("No hay entrada activa");

  const salida = new Date();
  registro.salida = salida.toISOString();
  const entrada = new Date(registro.entrada);
  const seg = Math.ceil((salida - entrada) / 1000);
  const valor = seg * (registro.tipo === "moto" ? TARIFA_MOTO : TARIFA_CARRO);
  guardarLocal();

  // 📤 Enviar a la BD
  guardarEnBD({
    placa,
    hora_salida: salida.toLocaleTimeString("es-CO", { hour12: false }),
  }, "salida");

  // modal
  document.getElementById("modalPlaca").textContent = `Placa: ${placa}`;
  document.getElementById("modalTipo").textContent = `Tipo: ${
    registro.tipo === "moto" ? "Moto 🛵" : "Carro 🚗"
  }`;
  document.getElementById(
    "modalTiempo"
  ).textContent = `Tiempo: ${seg} segundos`;
  document.getElementById(
    "modalValor"
  ).textContent = `$${valor.toLocaleString()}`;
  document.getElementById("modalOverlay").style.display = "flex";

  // agregar fila a la tabla
  const tbody = document.querySelector("#tablaEntradas tbody");
  const fila = document.createElement("tr");
  fila.innerHTML = `<td>${placa}</td><td>${
    registro.tipo === "moto" ? "🛵 Moto" : "🚗 Carro"
  }</td><td>${entrada.toLocaleTimeString()}</td><td>${salida.toLocaleTimeString()}</td><td>${seg}s</td><td>$${valor.toLocaleString()}</td>`;
  tbody.appendChild(fila);

  actualizarResumenVehiculos();
  actualizarTotal();
  document.getElementById("placa").value = "";
}

function cerrarModal() {
  document.getElementById("modalOverlay").style.display = "none";
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModal();
});

// 👉 Exportar Excel
function exportarExcel() {
  const salidos = registros.filter((r) => r.salida);
  if (salidos.length === 0) return alert("No hay registros para exportar");
  const datos = [
    ["Placa", "Tipo", "Hora Entrada", "Hora Salida", "Segundos", "Valor"],
  ];
  let total = 0;
  salidos.forEach((r) => {
    const entrada = new Date(r.entrada),
      salida = new Date(r.salida);
    const seg = Math.ceil((salida - entrada) / 1000);
    const val = seg * (r.tipo === "moto" ? TARIFA_MOTO : TARIFA_CARRO);
    total += val;
    datos.push([
      r.placa,
      r.tipo,
      entrada.toLocaleTimeString(),
      salida.toLocaleTimeString(),
      seg,
      val,
    ]);
  });
  datos.push([]);
  datos.push(["", "", "", "TOTAL", "", total]);
  const hoja = XLSX.utils.aoa_to_sheet(datos);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "Registros");
  XLSX.writeFile(
    libro,
    `parqueadero_${new Date().toLocaleDateString().replace(/\//g, "-")}.xlsx`
  );
}

// 👉 Reiniciar registros
function reiniciarRegistros() {
  if (registros.length === 0) return alert("No hay registros para borrar");
  if (confirm("¿Hacer respaldo antes?")) exportarExcel();
  if (confirm("¿Seguro que deseas borrar todos los registros?")) {
    registros = [];
    localStorage.removeItem("registros");
    document.querySelector("#tablaEntradas tbody").innerHTML = "";
    actualizarResumenVehiculos();
    actualizarTotal();
    alert("✅ Registros eliminados");
  }
}

window.onload = () => {
  registros.forEach((r) => {
    if (r.salida) {
      const ent = new Date(r.entrada),
        sal = new Date(r.salida);
      const seg = Math.ceil((sal - ent) / 1000);
      const val = seg * (r.tipo === "moto" ? TARIFA_MOTO : TARIFA_CARRO);
      const fila = document.createElement("tr");
      fila.innerHTML = `<td>${r.placa}</td><td>${
        r.tipo === "moto" ? "🛵 Moto" : "🚗 Carro"
      }</td><td>${ent.toLocaleTimeString()}</td><td>${sal.toLocaleTimeString()}</td><td>${seg}s</td><td>$${val.toLocaleString()}</td>`;
      document.querySelector("#tablaEntradas tbody").appendChild(fila);
    }
  });
  actualizarResumenVehiculos();
  actualizarTotal();
  setInterval(actualizarResumenVehiculos, 60000);
};
