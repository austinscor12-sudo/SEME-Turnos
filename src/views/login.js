import { html, mount, $ } from '../utils/dom.js';
import { APP_NAME } from '../config/constants.js';
import { login, logout, recuperarClave } from '../services/auth.js';
import { getSession, refrescarSesion } from '../core/session.js';
import { navigate } from '../core/router.js';
import { mensajeError } from '../utils/errores.js';
import { validarEmail } from '../utils/validators.js';
import { toast } from '../components/toast.js';

const destino = (s) => (s.negocioId ? '/panel' : s.isAdmin ? '/admin' : null);

export default function loginView({ outlet }) {
  document.title = `Ingresar · ${APP_NAME}`;
  const s = getSession();
  if (s.user && destino(s)) { navigate(destino(s), { replace: true }); return; }

  mount(outlet, html`
    <main class="auth">
      <div class="auth-card">
        <h1>Ingresar</h1>
        <p>${s.user ? 'Tu cuenta todavía no tiene un negocio asignado. Escribinos para activarla.' : 'Entrá a tu panel para ver y gestionar tus turnos.'}</p>
        ${s.user
          ? html`<button class="btn btn-secondary btn-block" id="salir" type="button">Cerrar sesión</button>`
          : html`
          <form id="form" novalidate>
            <div class="field"><label for="email">Email</label><input class="input" id="email" type="email" autocomplete="username" required /></div>
            <div class="field"><label for="clave">Contraseña</label><input class="input" id="clave" type="password" autocomplete="current-password" required /></div>
            <p class="form-error" id="error" role="alert" style="padding:0 0 12px"></p>
            <button class="btn btn-primary btn-block" id="enviar" type="submit">Ingresar</button>
            <p style="margin-top:14px;text-align:center"><button class="btn btn-ghost btn-sm" id="olvide" type="button">Olvidé mi contraseña</button></p>
          </form>`}
      </div>
    </main>`);

  $('#salir')?.addEventListener('click', async () => { await logout(); await refrescarSesion(); navigate('/login', { replace: true }); });

  const form = $('#form');
  if (!form) return;
  const err = $('#error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const email = $('#email').value;
    const clave = $('#clave').value;
    const mal = validarEmail(email);
    if (mal) { err.textContent = mal; return; }
    if (!clave) { err.textContent = 'Ingresá tu contraseña'; return; }
    const btn = $('#enviar');
    btn.disabled = true;
    try {
      await login(email, clave);
      const ses = await refrescarSesion();
      const dest = destino(ses);
      if (dest) navigate(dest, { replace: true });
      else navigate('/login', { replace: true });
    } catch (er) {
      err.textContent = mensajeError(er);
    } finally {
      btn.disabled = false;
    }
  });

  $('#olvide').addEventListener('click', async () => {
    const mal = validarEmail($('#email').value);
    if (mal) { err.textContent = 'Escribí tu email arriba y volvé a tocar "Olvidé mi contraseña"'; return; }
    try {
      await recuperarClave($('#email').value);
      toast('Te enviamos un email para restablecer la contraseña');
    } catch (er) {
      err.textContent = mensajeError(er);
    }
  });
}
