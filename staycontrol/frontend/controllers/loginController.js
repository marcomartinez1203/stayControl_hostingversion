import { mostrarError } from "../services/avisos.js";
import { iniciarSesion } from "../services/authService.js";

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginButton = document.getElementById("loginButton");
const emailInput = document.getElementById("email");
const notice = document.getElementById("loginNotice");

for (const input of [emailInput, passwordInput]) {
    input.addEventListener("keydown", event => {
        if (event.key === "Enter") { event.preventDefault(); loginButton.click(); }
    });
}

togglePassword.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.setAttribute(
        "aria-label",
        isPassword
            ? "Ocultar contraseña"
            : "Mostrar contraseña"
    );
});

loginButton.addEventListener("click", async event => {
    event.preventDefault();
    if (loginButton.disabled) { return; }
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        mostrarError("Completa el correo y la contraseña.", "Revisa tus datos", !email ? emailInput : passwordInput, "Corregir");
        return;
    }
    if (!emailInput.reportValidity()) { return; }

    loginButton.disabled = true;
    notice.textContent = "Iniciando sesión…";
    try {
        await iniciarSesion(email, password);
        passwordInput.value = "";
        window.location.assign("/dashboard");
    } catch (error) {
        notice.textContent = "";
        if (error.codigo === "CREDENCIALES_INVALIDAS") mostrarError("Revisa los datos e inténtalo de nuevo.", "Correo o contraseña incorrectos");
        else mostrarError(error.mensaje || "Comprueba tu conexión y vuelve a intentarlo.", "No se pudo iniciar sesión");
    } finally {
        loginButton.disabled = false;
    }
});
