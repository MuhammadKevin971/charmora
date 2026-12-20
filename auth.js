(() => {
  const sessionKey = "charmora-session-v1";
  const accounts = [
    {
      email: "pelanggan@charmora.com",
      password: "pelanggan123",
      name: "Pelanggan Demo",
      role: "customer"
    },
    {
      email: "admin@charmora.com",
      password: "admin123",
      name: "Admin Charmora",
      role: "admin"
    }
  ];

  function currentUser() {
    try {
      const session = JSON.parse(localStorage.getItem(sessionKey) || "null");
      const account = accounts.find((item) => item.email === session?.email);
      return account ? { email: account.email, name: account.name, role: account.role } : null;
    } catch (error) {
      console.error("Sesi Charmora gagal dimuat.", error);
      return null;
    }
  }

  window.charmoraAuth = {
    currentUser,
    login(email, password) {
      const account = accounts.find((item) =>
        item.email === email.trim().toLowerCase() && item.password === password
      );
      if (!account) return false;

      try {
        localStorage.setItem(sessionKey, JSON.stringify({
          email: account.email,
          role: account.role
        }));
        return true;
      } catch (error) {
        console.error("Sesi Charmora gagal disimpan.", error);
        throw new Error("Sesi tidak dapat disimpan di browser ini.");
      }
    },
    logout() {
      localStorage.removeItem(sessionKey);
    }
  };
})();
