const pendientes = [];
let dialogo;

function presentar() {
    if (!pendientes.length || document.getElementById("app")?.inert) return;
    if (!dialogo) {
        dialogo = document.createElement("dialog");
        dialogo.className = "error-dialog";
        dialogo.setAttribute("aria-labelledby", "error-titulo");
        dialogo.setAttribute("aria-describedby", "error-mensaje");
        const titulo = document.createElement("h2");
        titulo.id = "error-titulo";
        const mensaje = document.createElement("p");
        mensaje.id = "error-mensaje";
        const boton = document.createElement("button");
        boton.type = "button";
        boton.autofocus = true;
        boton.addEventListener("click", () => cerrar(true));
        dialogo.addEventListener("cancel", event => { event.preventDefault(); cerrar(false); });
        dialogo.append(titulo, mensaje, boton);
        document.body.append(dialogo);
    }
    if (dialogo.open) return;
    const aviso = pendientes[0];
    dialogo.querySelector("h2").textContent = aviso.titulo;
    dialogo.querySelector("p").textContent = aviso.mensaje;
    dialogo.querySelector("button").textContent = aviso.boton;
    dialogo.showModal();
}

function cerrar(aceptado) {
    const aviso = pendientes.shift();
    dialogo.close();
    if (aviso.campo?.isConnected) aviso.campo.focus();
    if (aceptado) aviso.alAceptar?.();
    presentar();
}

export function mostrarError(mensaje, titulo = "Revisa la operación", campo = null, boton = "Entendido", alAceptar) {
    if (pendientes.some(aviso => aviso.titulo === titulo && aviso.mensaje === mensaje)) return;
    pendientes.push({ titulo, mensaje, campo, boton, alAceptar });
    presentar();
}

document.addEventListener("invalid", event => {
    event.preventDefault();
    if (pendientes.length) return;
    const campo = event.target;
    const etiqueta = campo.labels?.[0]?.firstChild?.textContent?.trim();
    mostrarError(campo.validationMessage, etiqueta ? `Revisa el campo «${etiqueta}»` : "Revisa este campo", campo, "Corregir");
}, true);
window.addEventListener("staycontrol:visible", presentar);
