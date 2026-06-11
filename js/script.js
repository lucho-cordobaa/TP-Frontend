document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("contenedor-tarjetas-api")) {
    inicializarModuloDisponibilidad();
  }

  inicializarFormulario();

  function inicializarModuloDisponibilidad() {
    const contenedorTarjetas = document.getElementById(
      "contenedor-tarjetas-api",
    );
    const inputBusqueda = document.getElementById("input-busqueda");

    let todosLosFeriados = [];

    const nombresMeses = [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ];

    fetch("https://api.argentinadatos.com/v1/feriados/2026")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Fallo en la comunicación con la API");
        }
        return response.json();
      })
      .then((data) => {
        todosLosFeriados = data.map((feriado) => {
          const partesFecha = feriado.fecha
            ? feriado.fecha.split("-")
            : ["2026", "01", "01"];
          const dia = parseInt(partesFecha[2], 10) || 1;

          return {
            ...feriado,
            disponibilidad: dia % 2 === 0 ? "disponible" : "reservado",
          };
        });

        renderizarTarjetas(todosLosFeriados); //muestra las tarjetas

        try {
          if (typeof echarts !== "undefined") {
            inicializarGraficoBarras(todosLosFeriados);
            inicializarGraficoTorta(todosLosFeriados);
          } else {
            console.warn("ECharts no se cargó correctamente desde el CDN.");
          }
        } catch (err) {
          console.error("Error al renderizar los gráficos de ECharts:", err);
        }
      })
      .catch((error) => {
        console.error("Error en Fetch:", error);
        if (contenedorTarjetas) {
          contenedorTarjetas.innerHTML = `
                        <div class="texto-centrado p-5 text-danger w-100">
                            <i class="bi bi-exclamation-triangle-fill fs-1"></i>
                            <p class="mt-2">No se pudo obtener la información de disponibilidad en este momento. Intente más tarde.</p>
                        </div>`;
        }
      });

    function renderizarTarjetas(feriados) {
      if (!contenedorTarjetas) return;

      contenedorTarjetas.innerHTML = "";
      //si no coincide con la búsqueda, muestra este mensaje
      if (feriados.length === 0) {
        contenedorTarjetas.innerHTML = `
      <div class="col-12 text-center">
        <p class="text-muted">
          No hay fechas especiales disponibles que coincidan con la búsqueda.
        </p>
      </div>`;
        return;
      }

      feriados.forEach((feriado) => {
        const partesFecha = feriado.fecha
          ? feriado.fecha.split("-")
          : ["2026", "01", "01"];

        const diaNum = parseInt(partesFecha[2], 10) || 1;
        const mesNum = parseInt(partesFecha[1], 10) || 1;

        const nombreMes = nombresMeses[mesNum - 1] || "Enero";

        const textoBadge =
          feriado.disponibilidad === "disponible" ? "Disponible" : "Reservado";

        const colorBadge =
          feriado.disponibilidad === "disponible" ? "bg-success" : "bg-danger";

        const tarjetaHTML = `
          <div class="col-md-6 col-lg-4">

            <div class="card h-100 shadow-sm">

              <div class="card-body">

                <div class="d-flex justify-content-between align-items-center mb-3">

                  <small class="text-muted">
                    ${diaNum} de ${nombreMes}
                  </small>

                  <span class="badge ${colorBadge}">
                    ${textoBadge}
                  </span>

                </div>

                <h5 class="card-title">
                  ${feriado.nombre || "Feriado Especial"}
                </h5>

                <p class="text-secondary">
                  ${(feriado.tipo || "INAMOVIBLE").toUpperCase()}
                </p>

              </div>

              <div class="card-footer bg-white border-0">

                ${
                  feriado.disponibilidad === "disponible"
                    ? `
                      <a href="contacto.html" class="btn btn-success btn-sm">
                        Reservar
                      </a>
                    `
                    : `
                      <button class="btn btn-danger btn-sm" disabled>
                        Reservado
                      </button>
                    `
                }

              </div>

            </div>

          </div>`;

        contenedorTarjetas.insertAdjacentHTML("beforeend", tarjetaHTML); //agrega cada tarjeta al contenedor
      });
    }

    function filtrarDatos() {
      if (!inputBusqueda) return;

      const textoBusqueda = inputBusqueda.value.toLowerCase().trim();

      const feriadosFiltrados = todosLosFeriados.filter((feriado) => {
        const nombreFeriado = (feriado.nombre || "").toLowerCase();

        const partesFecha = feriado.fecha
          ? feriado.fecha.split("-")
          : ["2026", "01", "01"];

        const mesNum = parseInt(partesFecha[1], 10) || 1;
        const nombreMes = (nombresMeses[mesNum - 1] || "").toLowerCase();

        return (
          nombreFeriado.includes(textoBusqueda) ||
          nombreMes.includes(textoBusqueda)
        );
      });

      renderizarTarjetas(feriadosFiltrados);
    }

    if (inputBusqueda) inputBusqueda.addEventListener("input", filtrarDatos); //filtra a medida que se escribe

    function inicializarGraficoBarras(feriados) {
      const domGrafico = document.getElementById("grafico-barras");
      if (!domGrafico) return;
      const miGrafico = echarts.init(domGrafico);

      const conteoMeses = new Array(12).fill(0); //inicializa un array con 12 ceros para contar los feriados por mes
      feriados.forEach((feriado) => {
        const partesFecha = feriado.fecha
          ? feriado.fecha.split("-")
          : ["2026", "01", "01"];
        const mesNum = parseInt(partesFecha[1], 10) || 1;
        conteoMeses[mesNum - 1]++;
      });

      const opcion = {
        tooltip: { trigger: "axis" },
        xAxis: {
          type: "category",
          data: nombresMeses,
          axisLabel: { rotate: 45 },
        },
        yAxis: { type: "value", minInterval: 1 },
        series: [
          {
            name: "Fechas de Alta Demanda",
            data: conteoMeses,
            type: "bar",
            itemStyle: { color: "#198754" },
          },
        ],
      };

      miGrafico.setOption(opcion);
      window.addEventListener("resize", () => miGrafico.resize());
    }

    function inicializarGraficoTorta(feriados) {
      const domGrafico = document.getElementById("grafico-torta");
      if (!domGrafico) return;
      const miGrafico = echarts.init(domGrafico);

      let disponiblesContador = 0;
      let reservadosContador = 0;

      feriados.forEach((feriado) => {
        if (feriado.disponibilidad === "disponible") {
          disponiblesContador++;
        } else {
          reservadosContador++;
        }
      });

      const opcion = {
        tooltip: { trigger: "item", formatter: "{b}: {c} fechas ({d}%)" },
        legend: { top: "bottom" },
        series: [
          {
            name: "Estado de Ocupación",
            type: "pie",
            radius: ["45%", "70%"],
            avoidLabelOverlap: false,
            itemStyle: { borderRadius: 8 },
            data: [
              {
                value: disponiblesContador,
                name: "Disponibles",
                itemStyle: { color: "#198754" },
              },
              {
                value: reservadosContador,
                name: "Reservados",
                itemStyle: { color: "#dc3545" },
              },
            ],
          },
        ],
      };

      miGrafico.setOption(opcion);
      window.addEventListener("resize", () => miGrafico.resize());
    }
  }
  function inicializarFormulario() {
    const formulario = document.getElementById("form-contacto");

    if (!formulario) return;
    formulario.addEventListener("submit", (e) => {
      e.preventDefault();

      document.getElementById("error-nombre").textContent = "";
      document.getElementById("error-email").textContent = "";
      document.getElementById("error-telefono").textContent = "";
      document.getElementById("error-fechaEntrada").textContent = "";
      document.getElementById("error-fechaSalida").textContent = "";
      document.getElementById("error-evento").textContent = "";
      document.getElementById("error-personas").textContent = "";
      document.getElementById("error-mensaje").textContent = "";

      let formularioValido = true;

      const nombre = document.getElementById("nombre").value.trim();
      const email = document.getElementById("email").value.trim();
      const telefono = document.getElementById("telefono").value.trim();
      const fechaEntrada = document.getElementById("fechaEntrada").value;
      const fechaSalida = document.getElementById("fechaSalida").value;
      const evento = document.getElementById("evento").value;
      const personas = document.getElementById("personas").value;
      const mensaje = document.getElementById("mensaje").value.trim();

      if (nombre.length < 3) {
        document.getElementById("error-nombre").textContent =
          "Ingrese un nombre válido.";
        formularioValido = false;
      }

      const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; //valida formato básico de email

      if (!regexEmail.test(email)) {
        document.getElementById("error-email").textContent =
          "Ingrese un correo electrónico válido.";
        formularioValido = false;
      }

      const regexTelefono = /^[0-9]{6,15}$/; //valida formato básico de teléfono

      if (!regexTelefono.test(telefono)) {
        document.getElementById("error-telefono").textContent =
          "Ingrese un teléfono válido.";
        formularioValido = false;
      }

      if (fechaEntrada === "") {
        document.getElementById("error-fechaEntrada").textContent =
          "Seleccione una fecha de entrada.";
        formularioValido = false;
      }

      if (fechaSalida === "") {
        document.getElementById("error-fechaSalida").textContent =
          "Seleccione una fecha de salida.";
        formularioValido = false;
      }

      if (
        fechaEntrada !== "" &&
        fechaSalida !== "" &&
        fechaSalida <= fechaEntrada
      ) {
        document.getElementById("error-fechaSalida").textContent =
          "La fecha de salida debe ser posterior a la entrada.";
        formularioValido = false;
      }

      if (evento === "") {
        document.getElementById("error-evento").textContent =
          "Seleccione un tipo de evento.";
        formularioValido = false;
      }

      if (personas === "" || Number(personas) < 1) {
        document.getElementById("error-personas").textContent =
          "Ingrese una cantidad válida de personas.";
        formularioValido = false;
      }

      if (mensaje === "") {
        document.getElementById("error-mensaje").textContent =
          "Ingrese un mensaje.";
        formularioValido = false;
      }

      //resetea el formulario y muestra un mensaje de éxito si todo es válido
      if (formularioValido) {
        alert("Consulta enviada correctamente.");
        formulario.reset();
      }
    });
  }
});
