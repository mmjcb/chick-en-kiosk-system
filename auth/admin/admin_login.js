/* ---------------------------------------------------------
   CHICK EN KIOSK - ADMIN SYSTEM
   File: admin_login.js
   --------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {

    /* ---------------- ELEMENTS ---------------- */
    const loginForm = document.getElementById('adminLoginForm');

    /* ---------------- TOAST SYSTEM ---------------- */
    function showToast(message, type = "default") {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.classList.add('toast');

        if (type === "success") toast.classList.add('success');
        if (type === "warning") toast.classList.add('warning');

        toast.innerHTML = `<p>${message}</p>`;
        container.appendChild(toast);

        // Auto-remove toast
        setTimeout(() => {
            toast.style.animation = "fadeOut 0.3s ease forwards";
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /* ---------------- LOGIN LOGIC ---------------- */
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const username = document.getElementById('adminUser').value.trim();
            const password = document.getElementById('adminPass').value.trim();

            const loginBtn = loginForm.querySelector('button');
            const originalBtnText = loginBtn.innerText;

            // Loading State
            loginBtn.innerText = "Authenticating...";
            loginBtn.disabled = true;

            try {
                const response = await fetch("actions/login.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password })
                });

                // Check if the file even exists/responded
                if (!response.ok) {
                    throw new Error(`HTTP Error ${response.status}`);
                }

                const result = await response.json();

                if (result.success) {
                    showToast(`Welcome back, ${result.username}!`, "success");
                    setTimeout(() => {
                        window.location.href = "../dashboard/dashboard.html";
                    }, 800);
                } else {
                    showToast(result.error || "Invalid Credentials", "warning");
                    loginBtn.innerText = originalBtnText;
                    loginBtn.disabled = false;
                }
            } catch (error) {
                console.error("Login Fetch Error:", error);
                showToast("Server Connection Error. Check console (F12).", "warning");
                loginBtn.innerText = originalBtnText;
                loginBtn.disabled = false;
            }
        });
    }

    /* ---------------- MODAL CONTROLS ---------------- */
    window.openModal = function (id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = "flex";
            // If opening the view modal, refresh the list
            if (id === "viewModal") {
                renderUserList();
            }
        }
    };

    window.closeModal = function (id) {
        const modal = document.getElementById(id);
        if (modal) modal.style.display = "none";
    };

    /* ---------------- CREATE NEW USER ---------------- */
    window.saveUser = async function () {
        const nameInput = document.getElementById('newUsername');
        const roleInput = document.getElementById('newRole');
        const name = nameInput.value.trim();
        const role = roleInput.value;

        if (!name) {
            showToast("Username is required", "warning");
            return;
        }

        try {
            const response = await fetch("actions/create_user.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: name, role: role })
            });

            const result = await response.json();

            if (result.success) {
                showToast(`User "${name}" created successfully`, "success");
                nameInput.value = "";
                closeModal('addModal');
                renderUserList(); // Refresh list if open
            } else {
                showToast(result.error, "warning");
            }
        } catch (error) {
            showToast("Failed to connect to create_user.php", "warning");
        }
    };

    /* ---------------- RENDER USER LIST ---------------- */
    async function renderUserList() {
        const tbody = document.getElementById('userTableBody');
        if (!tbody) return;

        tbody.innerHTML = "<tr><td colspan='3'>Loading database...</td></tr>";

        try {
            const res = await fetch("actions/get_users.php");
            const users = await res.json();

            if (!users || users.length === 0) {
                tbody.innerHTML = "<tr><td colspan='3'>No users found in 'user' table</td></tr>";
                return;
            }

            tbody.innerHTML = users.map(u => `
                <tr>
                    <td><strong>${u.username}</strong></td>
                    <td>${u.role}</td>
                    <td>
                        ${u.username.toLowerCase() !== "admin"
                ? `<button class="del-btn" onclick="deleteUser(${u.user_id}, '${u.username}')">Remove</button>`
                : "🔒"}
                    </td>
                </tr>
            `).join('');
        } catch (e) {
            console.error("List Fetch Error:", e);
            tbody.innerHTML = "<tr><td colspan='3'>Error connecting to database</td></tr>";
        }
    }

    /* ---------------- DELETE USER ---------------- */
    window.deleteUser = async function (id, name) {
        if (!confirm(`Are you sure you want to remove ${name}?`)) return;

        try {
            const res = await fetch("actions/delete_user.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_id: id })
            });
            const result = await res.json();

            if (result.success) {
                showToast(`${name} removed`, "warning");
                renderUserList();
            } else {
                showToast(result.error, "warning");
            }
        } catch (e) {
            showToast("Delete request failed", "warning");
        }
    };

});