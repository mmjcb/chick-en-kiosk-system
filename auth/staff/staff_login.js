/* ---------------------------------------------------------
   CHICK EN KIOSK - STAFF SYSTEM
   File: staff_login.js
   --------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("staffForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const username = document.getElementById("staffUser").value.trim();
        const password = document.getElementById("staffPass").value.trim();

        const loginBtn = form.querySelector("button");
        const originalBtnText = loginBtn ? loginBtn.innerText : "";
        if (loginBtn) {
            loginBtn.innerText = "Authenticating...";
            loginBtn.disabled = true;
        }

        try {
            const response = await fetch("../actions/login.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok) {
                throw new Error(`Server returned ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();

            if (result.success) {
                window.location.href = result.redirect || "/dashboard/dashboard.html";
                return;
            }

            alert(result.error || "Invalid username or password.");
        } catch (err) {
            console.error("Staff Login Error:", err);
            alert("Connection error. Please try again.");
        } finally {
            if (loginBtn) {
                loginBtn.innerText = originalBtnText;
                loginBtn.disabled = false;
            }
        }
    });
});
