import { createRouter, createWebHashHistory } from "vue-router";
import { confirmarSalida, terminarNavegacion, hayOperacion } from "./lifecycle.js";
import { refrescarSesion, usuario } from "./session.js";
import { mostrarError } from "../services/avisos.js";
import AuthView from "./views/AuthView.vue";
import DashboardView from "./views/DashboardView.vue";
import ListView from "./views/ListView.vue";
import EditorView from "./views/EditorView.vue";

const routes = [
    { path: "/", redirect: "/dashboard" },
    ...["login", "registro", "recuperar-contrasena"].map(modo => ({ path: `/${modo}`, component: AuthView, props: { modo }, meta: { publica: true } })),
    { path: "/dashboard", component: DashboardView, meta: { titulo: "Dashboard" } },
    ...["habitaciones", "reservas", "limpieza", "finanzas"].flatMap(modulo => [
        { path: `/${modulo}`, component: ListView, props: { modulo }, meta: { titulo: modulo } },
        { path: `/${modulo}/nuevo`, component: EditorView, props: { modulo }, meta: { titulo: modulo } }
    ]),
    { path: "/habitaciones/editar/:id", component: EditorView, props: { modulo: "habitaciones" }, meta: { titulo: "habitaciones" } },
    { path: "/:pathMatch(.*)*", redirect: "/dashboard" }
];
export const router = createRouter({ history: createWebHashHistory(), routes });
router.onError(() => mostrarError("Comprueba tu conexión y vuelve a abrir la vista.", "No se pudo abrir la pantalla"));
router.beforeEach(async to => {
    if (!confirmarSalida()) return false;
    if (!to.meta.publica) {
        try { await refrescarSesion(); }
        catch (error) {
            const teniaSesion = Boolean(usuario.value);
            usuario.value = null;
            if (error.status !== 401) mostrarError("Comprueba tu conexión y vuelve a intentarlo.", "No se pudo conectar al servidor");
            else if (teniaSesion) mostrarError("Vuelve a iniciar sesión para continuar.", "La sesión venció");
            return { path: "/login", query: { siguiente: to.fullPath, aviso: "Inicia sesión para continuar." } };
        }
    }
});
// Una escritura puede empezar mientras la comprobación de sesión está pendiente.
router.beforeResolve(() => !hayOperacion());
router.afterEach((to, from, failure) => { terminarNavegacion(!failure); if (!failure) document.title = `StayControl · ${to.meta.titulo || "Acceso"}`; });
