const formatoMoneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 });

// LÓGICA DE NAVEGACIÓN
function cambiarPantalla(idPantalla) {
    document.getElementById('pantalla-inicio').classList.add('oculto');
    document.getElementById('pantalla-calculadora').classList.add('oculto');
    document.getElementById('pantalla-gestor').classList.add('oculto');
    document.getElementById('pantalla-temporada').classList.add('oculto'); // Nueva pantalla agregada aquí
    
    document.getElementById(idPantalla).classList.remove('oculto');
}

function mostrarNotificacion(mensaje) {
    const toast = document.getElementById("notificacion");
    toast.innerText = mensaje;
    toast.classList.add("mostrar");
    setTimeout(() => toast.classList.remove("mostrar"), 3000);
}

function respaldoMaestro() {
    const datosCompletos = {
        ingredientesActuales: ingredientes,
        misPlantillas: plantillasGuardadas,
        fechaRespaldo: new Date().toLocaleDateString()
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(datosCompletos));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "respaldo_bocacielo_total.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    
    mostrarNotificacion("Copia de seguridad creada. ¡Guárdala en tu Drive!");
}

function calcular() {
    const precioKilo = document.getElementById("precioKilo").value;
    const gramos = document.getElementById("gramos").value;
    const resultado = (precioKilo * gramos) / 1000;
    document.getElementById("resultado").innerText = "Costo: " + formatoMoneda.format(resultado);
}

let ingredientes = [];
let editandoIndex = null;
let chart;

function mostrarIngredientes() {
    const contenedor = document.getElementById("lista");
    contenedor.innerHTML = "";
    let totalCosto = 0; let totalGramos = 0;

    ingredientes.forEach((ingrediente, index) => {
        const item = document.createElement("div");
        item.className = "card item-lista";
        const costo = (ingrediente.precioKilo * ingrediente.gramos) / 1000;
        totalCosto += costo; totalGramos += ingrediente.gramos;

        const texto = document.createElement("span");
        texto.innerText = `${ingrediente.nombre} - ${ingrediente.gramos}g (${formatoMoneda.format(ingrediente.precioKilo)}/kg) -> ${formatoMoneda.format(costo)}`;
        item.appendChild(texto);

        const acciones = document.createElement("div");
        const btnEditar = document.createElement("button");
        btnEditar.innerText = "✏️";
        btnEditar.onclick = () => editarIngrediente(index);
        const btnEliminar = document.createElement("button");
        btnEliminar.innerText = "❌";
        btnEliminar.onclick = () => eliminarIngrediente(index);

        acciones.appendChild(btnEditar); acciones.appendChild(btnEliminar);
        item.appendChild(acciones); contenedor.appendChild(item);
    });

    document.getElementById("total").innerText = "Total tabla: " + formatoMoneda.format(totalCosto);
    document.getElementById("totalPeso").innerText = "Peso total: " + totalGramos + " gramos";
    dibujarGrafico();
    localStorage.setItem("ingredientes", JSON.stringify(ingredientes));
}

function agregarIngrediente() {
    const nombre = document.getElementById("nombre").value;
    const gramos = Number(document.getElementById("gramosInput").value);
    const precioKilo = Number(document.getElementById("precioInput").value);

    if(nombre.trim() === "" || gramos <= 0 || precioKilo <= 0) return alert("Pepita, rellene todos los datos correctamente, por favor.");

    if(editandoIndex != null) {
        ingredientes[editandoIndex] = { nombre, gramos, precioKilo };
        editandoIndex = null;
    } else {
        ingredientes.push({ nombre, gramos, precioKilo });
    }
    document.getElementById("nombre").value = "";
    document.getElementById("gramosInput").value = "";
    document.getElementById("precioInput").value = "";
    mostrarIngredientes();
}

function eliminarIngrediente(index) {
    if(confirm("Pepita, ¿Segura de eliminar este ingrediente?")) { ingredientes.splice(index, 1); mostrarIngredientes(); }
}

function editarIngrediente(index) {
    const ing = ingredientes[index];
    document.getElementById("nombre").value = ing.nombre;
    document.getElementById("gramosInput").value = ing.gramos;
    document.getElementById("precioInput").value = ing.precioKilo;
    editandoIndex = index;
}

function limpiarTabla() {
    if(confirm("Pepita, ¿estas segura de vaciar la tabla actual?")) { ingredientes = []; mostrarIngredientes(); }
}

function dibujarGrafico() {
    const ctx = document.getElementById("grafico");
    if(chart) chart.destroy();
    chart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ingredientes.map(i => i.nombre),
            datasets: [{ label: "Precio por kilo", data: ingredientes.map(i => i.precioKilo), backgroundColor: 'rgba(91, 76, 175, 0.6)' }]
        }
    });
}

// === EXPORTAR / IMPORTAR ===
function exportarCSV() {
    let csvContent = "\uFEFFNombre;Gramos;Precio por Kilo;Costo Individual\n";
    ingredientes.forEach(ing => { csvContent += `${ing.nombre};${ing.gramos};${ing.precioKilo};${(ing.precioKilo * ing.gramos) / 1000}\n`; });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csvContent], { type: "text/csv;charset=utf-8;" }));
    link.download = "tabla_pedido.csv"; link.click();
}

function exportarDatos() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(ingredientes, null, 2)], { type: "application/json" }));
    link.download = "respaldo_tabla.json"; link.click();
}

function importarDatos(event) {
    const lector = new FileReader();
    lector.onload = function(e) {
        try {
            const contenido = JSON.parse(e.target.result);
            
            // Si el archivo tiene la estructura de "Respaldo Total"
            if (contenido.misPlantillas) {
                if (confirm("Pepita, se encontraron plantillas guardadas. ¿Quieres restaurar todo el sistema?")) {
                    plantillasGuardadas = contenido.misPlantillas;
                    ingredientes = contenido.ingredientesActuales || [];
                    
                    localStorage.setItem("misPlantillas", JSON.stringify(plantillasGuardadas));
                    localStorage.setItem("ingredientes", JSON.stringify(ingredientes));
                    
                    actualizarSelector();
                    mostrarIngredientes();
                    mostrarNotificacion("¡Sistema restaurado con éxito!");
                }
            } else {
                // Si es solo una lista de ingredientes antigua
                ingredientes = contenido;
                mostrarIngredientes();
                mostrarNotificacion("Tabla cargada correctamente");
            }
        } catch (err) {
            alert("Error al leer el archivo. Asegúrate de que sea un respaldo válido.");
        }
    };
    if(event.target.files[0]) lector.readAsText(event.target.files[0]);
}


// === LÓGICA DE PLANTILLAS Y DICCIONARIO ===
let plantillasGuardadas = {};
let ingredientesPlantilla = []; // Arreglo temporal mientras se crea la plantilla

function cargarBaseDatosPlantillas() {
    const datos = localStorage.getItem("misPlantillas");
    if(datos) {
        plantillasGuardadas = JSON.parse(datos);
    }
    actualizarSelector();
}

function actualizarSelector() {
    const selector = document.getElementById("selectorMenu");
    selector.innerHTML = '<option value="">-- Selecciona una plantilla --</option>';
    
    // Iteramos sobre las llaves del diccionario para llenar el menú desplegable
    for(const nombre in plantillasGuardadas) {
        selector.innerHTML += `<option value="${nombre}">${nombre}</option>`;
    }
}

function cargarPlantilla() {
    const seleccion = document.getElementById("selectorMenu").value;
    if (seleccion === "") return alert("Selecciona una plantilla primero, por favor.");
    if (confirm("Pepita, ¿Estas segura de cargar esta plantilla? Se reemplazará tu lista actual.")) {
        // Hacemos una copia profunda en memoria para no alterar la plantilla original
        ingredientes = JSON.parse(JSON.stringify(plantillasGuardadas[seleccion]));
        mostrarIngredientes();
        mostrarNotificacion("Plantilla cargada");
    }
}

// Funciones exclusivas para la vista de crear plantilla
function mostrarIngredientesPlantilla() {
    const contenedor = document.getElementById("listaPlantilla");
    contenedor.innerHTML = "";
    let totalCosto = 0; let totalGramos = 0;

    ingredientesPlantilla.forEach((ingrediente, index) => {
        const item = document.createElement("div");
        item.className = "card item-lista";
        item.style.padding = "10px";
        
        const costo = (ingrediente.precioKilo * ingrediente.gramos) / 1000;
        totalCosto += costo; totalGramos += ingrediente.gramos;

        const texto = document.createElement("span");
        texto.innerText = `${ingrediente.nombre} - ${ingrediente.gramos}g`;
        item.appendChild(texto);

        const btnEliminar = document.createElement("button");
        btnEliminar.innerText = "❌";
        btnEliminar.onclick = () => { ingredientesPlantilla.splice(index, 1); mostrarIngredientesPlantilla(); };
        item.appendChild(btnEliminar);
        contenedor.appendChild(item);
    });
    document.getElementById("totalPlantilla").innerText = "Costo base: " + formatoMoneda.format(totalCosto);
    document.getElementById("totalPesoPlantilla").innerText = "Peso: " + totalGramos + "g";
}

function agregarIngredientePlantilla() {
    const nombre = document.getElementById("nombreP").value;
    const gramos = Number(document.getElementById("gramosP").value);
    const precioKilo = Number(document.getElementById("precioP").value);
    if(nombre.trim() === "" || gramos <= 0 || precioKilo <= 0) return;
    
    ingredientesPlantilla.push({ nombre, gramos, precioKilo });
    document.getElementById("nombreP").value = "";
    document.getElementById("gramosP").value = "";
    document.getElementById("precioP").value = "";
    mostrarIngredientesPlantilla();
}

function guardarPlantillaFinal() {
    const nombrePlantilla = document.getElementById("nombrePlantilla").value.trim();
    if(nombrePlantilla === "") return alert("Ponle un nombre a tu plantilla por favor. (Ej: Tabla Cumpleaños)");
    if(ingredientesPlantilla.length === 0) return alert("Agrega al menos un ingrediente po, Pepita.");

    // Guardamos el arreglo en nuestro diccionario bajo la llave del nombre
    plantillasGuardadas[nombrePlantilla] = [...ingredientesPlantilla];
    localStorage.setItem("misPlantillas", JSON.stringify(plantillasGuardadas));
    
    actualizarSelector();
    mostrarNotificacion("¡Listo Pepita, plantilla Guardada!");
    
    // Limpiamos la vista para poder crear otra
    document.getElementById("nombrePlantilla").value = "";
    ingredientesPlantilla = [];
    mostrarIngredientesPlantilla();
    cambiarPantalla('pantalla-inicio'); // Devolvemos al usuario al inicio
}

// INICIALIZACIÓN
if(localStorage.getItem("ingredientes")) {
    ingredientes = JSON.parse(localStorage.getItem("ingredientes"));
}
cargarBaseDatosPlantillas();
mostrarIngredientes();