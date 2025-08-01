const tablero = document.getElementById("tablero");
const preguntaDiv = document.getElementById("pregunta");
const opcionesDiv = document.getElementById("opciones");
const mensajeDiv = document.getElementById("mensaje");

const numCasillas = 10;
const maxTurnos = 30;
let jugadores = JSON.parse(localStorage.getItem("jugadores")) || [];
let dificultad = localStorage.getItem("dificultad") || "facil";

let turno = 0;
let turnoActual = 1;
let preguntasDisponibles = [];
let historial = [];
let tiempoLimite = 15;
let temporizador = null;
let preguntaActual = null;

if (!jugadores.length) {
  mensajeDiv.textContent = "⚠️ No se han definido jugadores. Redirigiendo a la selección...";
  setTimeout(() => window.location.href = "seleccion.html", 2500);
} else {
  cargarPreguntas();
}

async function cargarPreguntas() {
  try {
    const res = await fetch("preguntas.json");
    const todasLasPreguntas = await res.json();
    preguntasDisponibles = todasLasPreguntas.filter(p => p.nivel === dificultad);
    iniciarJuego();
  } catch (error) {
    mensajeDiv.textContent = "❌ Error al cargar las preguntas.";
    console.error(error);
  }
}

function iniciarJuego() {
  jugadores.forEach(j => {
    j.posicion = 0;
    j.aciertos = 0;
    j.fallos = 0;
  });

  turno = 0;
  turnoActual = 1;
  historial = [];
  dibujarTablero();
  mostrarPregunta();
}

function dibujarTablero() {
  tablero.innerHTML = "";
  tablero.classList.add("tablero-grid");

  for (let i = 0; i <= numCasillas; i++) {
    const casilla = document.createElement("div");
    casilla.classList.add("casilla");
    casilla.classList.add("casilla-neutra");
    casilla.setAttribute("id", `casilla-${i}`); // ✅ ID dinámico requerido para el CSS

    const num = document.createElement("span");
    num.textContent = i;
    num.classList.add("numero-casilla");
    casilla.appendChild(num);

    jugadores.forEach(jugador => {
      if (jugador.posicion === i) {
        const ficha = document.createElement("div");
        ficha.classList.add("jugador");
        ficha.textContent = jugador.emoji;
        casilla.appendChild(ficha);
      }
    });

    tablero.appendChild(casilla);
  }
}

function mostrarPregunta() {
  if (preguntasDisponibles.length === 0) {
    mensajeDiv.textContent = "🛑 Ya no quedan más preguntas.";
    opcionesDiv.innerHTML = "";
    return;
  }

  if (turnoActual > maxTurnos) return terminarJuegoPorTurnos();

  const index = Math.floor(Math.random() * preguntasDisponibles.length);
  preguntaActual = preguntasDisponibles.splice(index, 1)[0];

  preguntaDiv.textContent = `Turno ${turnoActual} - ${jugadores[turno].nombre}: ${preguntaActual.pregunta}`;
  opcionesDiv.innerHTML = "";

  preguntaActual.opciones.forEach(opcion => {
    const btn = document.createElement("button");
    btn.textContent = opcion;
    btn.onclick = () => verificarRespuesta(opcion, preguntaActual.respuesta);
    opcionesDiv.appendChild(btn);
  });

  iniciarTemporizador();
}

function verificarRespuesta(respuesta, correcta) {
  detenerTemporizador();
  const jugador = jugadores[turno];
  const esCorrecta = respuesta === correcta;

  if (esCorrecta) {
    jugador.posicion++;
    jugador.aciertos++;
    mensajeDiv.textContent = `✅ ${jugador.nombre} respondió bien y avanza.`;
  } else {
    jugador.posicion = Math.max(0, jugador.posicion - 1);
    jugador.fallos++;
    mensajeDiv.textContent = `❌ ${jugador.nombre} se equivocó y retrocede.`;
  }

  historial.push({
    turno: turnoActual,
    jugador: jugador.nombre,
    pregunta: preguntaActual.pregunta,
    respuesta: respuesta,
    correcta: correcta,
    acierto: esCorrecta
  });

  if (jugador.posicion >= numCasillas) {
    mensajeDiv.textContent = `🎉 ${jugador.nombre} ha ganado la Carrera de la Fe`;
    opcionesDiv.innerHTML = "";
    dibujarTablero();
    mostrarResumenFinal();
    return;
  }

  turno = (turno + 1) % jugadores.length;
  turnoActual++;
  dibujarTablero();
  setTimeout(mostrarPregunta, 1000);
}

function iniciarTemporizador() {
  let segundosRestantes = tiempoLimite;
  mensajeDiv.textContent = `⏳ ${jugadores[turno].nombre}, responde en ${segundosRestantes} segundos...`;

  temporizador = setInterval(() => {
    segundosRestantes--;
    mensajeDiv.textContent = `⏳ ${jugadores[turno].nombre}, responde en ${segundosRestantes} segundos...`;

    if (segundosRestantes <= 0) {
      clearInterval(temporizador);
      mensajeDiv.textContent = `⏰ Tiempo agotado. ${jugadores[turno].nombre} retrocede una casilla.`;
      jugadores[turno].posicion = Math.max(0, jugadores[turno].posicion - 1);
      jugadores[turno].fallos++;

      historial.push({
        turno: turnoActual,
        jugador: jugadores[turno].nombre,
        pregunta: preguntaActual.pregunta,
        respuesta: "(no respondió)",
        correcta: preguntaActual.respuesta,
        acierto: false
      });

      turno = (turno + 1) % jugadores.length;
      turnoActual++;
      dibujarTablero();
      setTimeout(mostrarPregunta, 1000);
    }
  }, 1000);
}

function detenerTemporizador() {
  if (temporizador) {
    clearInterval(temporizador);
    temporizador = null;
  }
}

function terminarJuegoPorTurnos() {
  opcionesDiv.innerHTML = "";
  const ganador = jugadores.reduce((max, jugador) =>
    jugador.posicion > max.posicion ? jugador : max, jugadores[0]);

  mensajeDiv.textContent = `🏁 Fin del juego. ${ganador.nombre} avanzó más casillas.`;
  mostrarResumenFinal();
}

function mostrarResumenFinal() {
  const resumen = document.createElement("div");
  resumen.innerHTML = "<h3>📊 Resumen del Juego</h3>";

  jugadores.forEach(j => {
    resumen.innerHTML += `<p>${j.nombre}: ${j.aciertos} aciertos, ${j.fallos} fallos, posición final: ${j.posicion}</p>`;
  });

  resumen.innerHTML += "<h4>📜 Historial de Turnos:</h4><ul>";
  historial.forEach(entry => {
    resumen.innerHTML += `<li>Ronda ${entry.turno} - ${entry.jugador}: \"${entry.pregunta}\" → Respondió: \"${entry.respuesta}\" (${entry.acierto ? "✅" : "❌"})</li>`;
  });
  resumen.innerHTML += "</ul>";

  const reiniciarBtn = document.createElement("button");
  reiniciarBtn.textContent = "🔁 Jugar de nuevo";
  reiniciarBtn.onclick = () => window.location.href = "bienvenida.html";
  resumen.appendChild(reiniciarBtn);

  opcionesDiv.appendChild(resumen);
}