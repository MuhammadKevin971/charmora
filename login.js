const loginForm = document.querySelector("#login-form");
const loginFeedback = document.querySelector("#login-feedback");
const activeSession = document.querySelector("#active-session");
const sessionMessage = document.querySelector("#session-message");
const continueLink = document.querySelector("#continue-link");

function getNextPage() {
  const requested = new URLSearchParams(window.location.search).get("next") || "shop.html";
  return /^(index|shop|custom)\.html(?:\?checkout=1)?$/.test(requested) ? requested : "shop.html";
}

function showSession() {
  const user = window.charmoraAuth.currentUser();
  if (!user) {
    activeSession.hidden = true;
    loginForm.hidden = false;
    return;
  }

  loginForm.hidden = true;
  activeSession.hidden = false;
  sessionMessage.textContent = `Kamu masuk sebagai ${user.name} (${user.role === "admin" ? "Admin" : "Pelanggan"}).`;
  continueLink.href = user.role === "admin" ? "admin.html" : getNextPage();
  continueLink.textContent = user.role === "admin" ? "Buka panel admin" : "Lanjutkan belanja";
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  try {
    if (!window.charmoraAuth.login(formData.get("email"), formData.get("password"))) {
      loginFeedback.textContent = "Email atau password tidak sesuai dengan akun demo.";
      return;
    }
    const user = window.charmoraAuth.currentUser();
    window.location.href = user.role === "admin" ? "admin.html" : getNextPage();
  } catch (error) {
    loginFeedback.textContent = error.message;
  }
});

document.querySelector("#logout-button").addEventListener("click", () => {
  window.charmoraAuth.logout();
  loginFeedback.textContent = "Kamu sudah keluar dari akun.";
  showSession();
});

showSession();
