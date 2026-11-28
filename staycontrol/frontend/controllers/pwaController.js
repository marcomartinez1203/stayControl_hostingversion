import { mostrarError } from "../services/avisos.js";
// Mejora progresiva, independiente de los controladores de negocio y de la SPA.
const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const panel = document.createElement("details"); panel.className = "pwa-tools";
const summary = document.createElement("summary"); summary.textContent = "Aplicación";
const contenido = document.createElement("div"); contenido.className = "pwa-panel";
const ayuda = document.createElement("p");
ayuda.textContent = instalado() ? "StayControl está abierta como aplicación."
    : "Puedes instalar StayControl desde el menú del navegador. En iPhone/iPad: Compartir → Añadir a pantalla de inicio.";
const instalar = document.createElement("button"); instalar.type = "button";
instalar.textContent = "Instalar StayControl"; instalar.hidden = true;
const estado = document.createElement("p"); estado.setAttribute("role", "status"); estado.setAttribute("aria-live", "polite");
const actualizacion = document.createElement("p"); actualizacion.setAttribute("role", "status");
contenido.append(ayuda, instalar, estado, actualizacion); panel.append(summary, contenido);
const shell = document.querySelector(".app, .dashboard");
const destino = shell || document.querySelector(".bottom-area") || document.querySelector("main");
if (shell) {
    shell.insertBefore(panel, shell.querySelector(".bottom-nav"));
} else { destino?.append(panel); }

function mostrarConexion() {
    if (!navigator.onLine) mostrarError("Revisa tu Wi-Fi o tus datos móviles.", "Sin conexión");
}
window.addEventListener("online", mostrarConexion);
window.addEventListener("offline", mostrarConexion);
mostrarConexion();

let invitacion = null;
window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); invitacion = event;
    instalar.hidden = instalado(); summary.textContent = instalado() ? "Aplicación" : "Instalar aplicación";
});
instalar.addEventListener("click", async () => {
    if (!invitacion) return;
    const solicitud = invitacion; invitacion = null; instalar.disabled = true;
    try {
        await solicitud.prompt();
        const decision = await solicitud.userChoice;
        estado.textContent = decision.outcome === "accepted" ? "Instalación solicitada al navegador." : "Puedes instalarla más adelante desde el navegador.";
    } catch { mostrarError("Usa el menú del navegador.", "No se pudo abrir la instalación"); }
    finally { instalar.hidden = true; instalar.disabled = false; }
});
window.addEventListener("appinstalled", () => {
    invitacion = null; instalar.hidden = true; summary.textContent = "Aplicación";
    ayuda.textContent = "StayControl instalada. Ábrela desde su icono."; estado.textContent = "";
});

if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(registro => {
        const avisar = () => {
            if (registro.waiting) actualizacion.textContent = "Actualización disponible. Guarda tus cambios, cierra todas las ventanas de StayControl y vuelve a abrirla.";
        };
        avisar();
        registro.addEventListener("updatefound", () => {
            const worker = registro.installing;
            worker?.addEventListener("statechange", () => { if (worker.state === "installed") avisar(); });
        });
    }).catch(() => {
        mostrarError("Puedes seguir usando la aplicación en línea.", "No se pudo preparar el modo sin conexión");
    });
} else {
    estado.textContent = "Para habilitar la PWA abre StayControl por HTTPS o en localhost con un navegador compatible.";
}
