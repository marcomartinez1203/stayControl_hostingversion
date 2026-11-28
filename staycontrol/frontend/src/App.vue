<script setup>
import { computed, ref, reactive, watch } from "vue";
import { useRoute, useRouter, RouterView, RouterLink } from "vue-router";
import { usuario } from "./session.js";
import { cerrarSesion, actualizarHotel } from "../services/authService.js";
import { useBorrador, useProteccionVentana, confirmarSalida, autorizarSalidaDocumento, errorTexto, hayOperacion } from "./lifecycle.js";
import Icon from "./components/Icon.vue";
import PwaControls from "./components/PwaControls.vue";
import { mostrarError } from "../services/avisos.js";
const route = useRoute(), router = useRouter();
const publica = computed(() => route.meta.publica);
const seccion = computed(() => route.path.split("/")[1]);
const etiquetas = { dashboard: "Inicio", habitaciones: "Habitaciones", reservas: "Reservas", finanzas: "Finanzas", limpieza: "Limpieza" };
const cuenta = reactive({ nombreHotel: "" });
const claveTema = "staycontrol.tema";
const modoOscuro = ref(false);
try { modoOscuro.value = localStorage.getItem(claveTema) === "oscuro"; } catch { /* Almacenamiento restringido. */ }
watch(modoOscuro, activo => {
    document.documentElement.dataset.tema = activo ? "oscuro" : "claro";
}, { immediate: true, flush: "sync" });
function alternarTema() {
    modoOscuro.value = !modoOscuro.value;
    try { localStorage.setItem(claveTema, document.documentElement.dataset.tema); } catch { /* Se mantiene durante la sesión. */ }
}
const ocupado = ref(false), mensaje = ref("");
const borrador = useBorrador(cuenta, ocupado);
watch(() => usuario.value?.email, () => { cuenta.nombreHotel = usuario.value?.nombreHotel || ""; borrador.guardado(); mensaje.value = ""; }, { immediate: true });
useProteccionVentana();
async function guardarHotel() {
    if (hayOperacion()) return;
    ocupado.value = true; borrador.enviado(); mensaje.value = "Guardando…";
    try {
        const resultado = await actualizarHotel(cuenta.nombreHotel.trim());
        cuenta.nombreHotel = resultado.nombreHotel; usuario.value.nombreHotel = resultado.nombreHotel;
        borrador.guardado(); mensaje.value = "Nombre actualizado.";
    } catch (e) { mensaje.value = ""; mostrarError(errorTexto(e), "No se pudo guardar el hotel"); }
    finally { ocupado.value = false; }
}
async function salir() {
    if (!confirmarSalida()) return;
    ocupado.value = true;
    try {
        await cerrarSesion(); usuario.value = null;
        // Un documento nuevo elimina también datos/borradores que permanezcan en memoria.
        autorizarSalidaDocumento(); location.replace("/index.html#/login");
    } catch (e) { mensaje.value = ""; mostrarError(errorTexto(e), "No se pudo cerrar sesión"); }
    finally { ocupado.value = false; }
}
</script>
<template>
  <div :class="publica ? 'vue-auth-shell' : 'app dashboard vue-shell'">
    <header v-if="!publica" class="header">
      <div><p v-if="seccion === 'dashboard'" class="hello">Bienvenido</p><h1>{{ seccion === 'dashboard' ? usuario?.nombreHotel || 'Mi hotel' : etiquetas[seccion] }}</h1></div>
      <details class="api-menu"><summary><Icon nombre="usuario"/>Cuenta</summary><div class="api-cuenta-panel">
        <div class="api-identidad">
          <Icon nombre="usuario"/>
          <div><span>Correo de la cuenta</span><p>{{ usuario?.email }}</p></div>
        </div>
        <form class="api-hotel-form" @submit.prevent="guardarHotel" :aria-busy="ocupado">
          <label>Nombre del hotel<input v-model="cuenta.nombreHotel" autocomplete="organization" required maxlength="120" :disabled="ocupado"></label>
          <button :disabled="ocupado">Guardar cambios</button>
          <p class="api-hotel-mensaje" role="status">{{ mensaje }}</p>
        </form>
        <button type="button" class="tema-control" role="switch" :aria-checked="modoOscuro" @click="alternarTema">
          Modo oscuro<span class="tema-interruptor" aria-hidden="true"></span>
        </button>
        <button type="button" class="api-salir" :disabled="ocupado" @click="salir">Cerrar sesión</button>
      </div></details>
    </header>
    <main :class="publica ? 'vue-auth-content' : 'content vue-main'">
      <RouterView v-slot="{ Component }"><component :is="Component" :key="route.path" /></RouterView>
    </main>
    <PwaControls />
    <nav v-if="!publica" class="bottom-nav" aria-label="Navegación principal">
      <RouterLink v-for="(etiqueta, ruta) in etiquetas" :key="ruta" :to="`/${ruta}`" class="nav-item" :class="{ active: seccion === ruta }" :aria-current="seccion === ruta ? 'page' : undefined">
        <Icon :nombre="ruta === 'dashboard' ? 'inicio' : ruta"/><span>{{ etiqueta }}</span>
      </RouterLink>
    </nav>
  </div>
</template>
