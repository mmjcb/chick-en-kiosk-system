/* ---------------------------------------------------------
   CHICK EN KIOSK - ADMIN SYSTEM
   File: admin_login.js
   --------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {

    /* ---------------- ELEMENTS ---------------- */
    const loginForm = document.getElementById('adminLoginForm');
    const verifyDeleteBtn = document.getElementById('verifyDeleteBtn');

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

            loginBtn.innerText = "Authenticating...";
            loginBtn.disabled = true;

            try {
                // FIXED PATH: Ensure this matches your folder structure
                const response = await fetch("../actions/login.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password, expected_role: "admin" })
                });

                if (!response.ok) {
                    throw new Error(`Server returned ${response.status}: ${response.statusText}`);
                }

                const result = await response.json();

                if (result.success) {
                    showToast(`Welcome back, ${result.username}!`, "success");
                    document.getElementById('adminUser').value = "";
                    document.getElementById('adminPass').value = "";
                    setTimeout(() => {
                        window.location.href = result.redirect;
                    }, 800);
                } else {
                    showToast(result.error || "Invalid Credentials", "warning");
                    loginBtn.innerText = originalBtnText;
                    loginBtn.disabled = false;
                }
            } catch (error) {
                console.error("Detailed Login Error:", error);
                showToast("Connection Error. Check console (F12) for details.", "warning");
                loginBtn.innerText = originalBtnText;
                loginBtn.disabled = false;
            }
        });
    }

    async function ensureAdminSession() {
        try {
            const res = await fetch("../actions/session_check.php", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            const role = String(data.role || "").toLowerCase();
            if (!res.ok || !data.success || role !== "admin") return false;
            return true;
        } catch {
            return false;
        }
    }

    /* ---------------- MODAL CONTROLS ---------------- */
    window.openModal = function (id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.style.display = "flex";
            if (id === "viewModal") renderUserList();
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
            const response = await fetch("../actions/create_user.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: name, role: role })
            });

            const result = await response.json().catch(() => ({}));
            if (result.success) {
                showToast(`User "${name}" created`, "success");
                nameInput.value = "";
                closeModal('addModal');
                renderUserList();
            } else {
                showToast(result.error || "Create user request failed", "warning");
            }
        } catch (error) {
            showToast("Create user request failed", "warning");
        }
    };

    /* ---------------- RENDER USER LIST ---------------- */
    async function renderUserList() {
        const tbody = document.getElementById('userTableBody');
        if (!tbody) return;

        tbody.innerHTML = "<tr><td colspan='3'>Loading...</td></tr>";

        try {
            const res = await fetch("../actions/get_users.php");
            const users = await res.json().catch(() => null);
            if (!res.ok) {
                const msg = (users && (users.error || users.message)) ? (users.error || users.message) : "Could not fetch users";
                throw new Error(msg);
            }

            if (!users || users.length === 0) {
                tbody.innerHTML = "<tr><td colspan='3'>No users found</td></tr>";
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
            tbody.innerHTML = "<tr><td colspan='3'>Error loading database</td></tr>";
        }
    }

    /* ---------------- DELETE USER ---------------- */
    let pendingDelete = null; // { id, name }

    function openAdminVerifyModal(targetName) {
        const target = document.getElementById('adminVerifyTarget');
        const userEl = document.getElementById('verifyAdminUser');
        const passEl = document.getElementById('verifyAdminPass');

        if (target) target.innerText = `Enter admin credentials to delete: ${targetName}`;
        if (userEl) userEl.value = "";
        if (passEl) passEl.value = "";

        openModal('adminVerifyModal');
        setTimeout(() => userEl?.focus(), 0);
    }

    async function performDeleteUser(id, name, adminUsername = "", adminPassword = "") {
        const res = await fetch("../actions/delete_user.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                user_id: id,
                admin_username: adminUsername,
                admin_password: adminPassword
            })
        });
        const result = await res.json().catch(() => ({}));

        if (result.success) {
            showToast(`${name} removed`, "warning");
            renderUserList();
        } else {
            showToast(result.error || "Delete failed", "warning");
        }
    }

    window.deleteUser = function (id, name) {
        pendingDelete = { id, name };
        openAdminVerifyModal(name);
    };

    async function verifyAdminAndDelete() {
        if (!pendingDelete) return;

        const userEl = document.getElementById('verifyAdminUser');
        const passEl = document.getElementById('verifyAdminPass');
        const username = userEl?.value.trim() || "";
        const password = passEl?.value || "";

        if (!username || !password) {
            showToast("Admin username and password required", "warning");
            return;
        }

        const originalText = verifyDeleteBtn ? verifyDeleteBtn.innerText : "";
        if (verifyDeleteBtn) {
            verifyDeleteBtn.innerText = "Verifying...";
            verifyDeleteBtn.disabled = true;
        }

        try {
            const res = await fetch("../actions/verify_admin.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });
            const result = await res.json();

            if (!result.success) {
                showToast(result.error || "Invalid admin credentials", "warning");
                return;
            }

            // Delete using the same admin credentials that were verified
            closeModal('adminVerifyModal');
            await performDeleteUser(pendingDelete.id, pendingDelete.name, username, password);
            pendingDelete = null;

        } catch (e) {
            showToast("Verification failed", "warning");
        } finally {
            if (verifyDeleteBtn) {
                verifyDeleteBtn.innerText = originalText;
                verifyDeleteBtn.disabled = false;
            }
        }
    }

    verifyDeleteBtn?.addEventListener('click', verifyAdminAndDelete);
    document.getElementById('verifyAdminPass')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') verifyAdminAndDelete();
    });

    /* ---------------- RESET PASSWORD LOGIC ---------------- */
    window.resetPassword = async function () {

        const username = document.getElementById('forgotUser').value.trim();
        const masterKey = document.getElementById('defaultPass').value.trim();
        const newPass = document.getElementById('newPass').value.trim();
        const confirmPass = document.getElementById('confirmNewPass').value.trim();
        const resetBtn = document.getElementById('resetPassBtn');

        if (!username || !masterKey || !newPass || !confirmPass) {
            showToast("Please fill all fields", "warning");
            return;
        }

        if (newPass !== confirmPass) {
            showToast("Passwords do not match", "warning");
            return;
        }

        // MASTER KEY CHECK
        if (masterKey !== "chick-en-kiosk") {
            showToast("Invalid Master Key", "warning");
            return;
        }

        resetBtn.innerText = "Processing...";
        resetBtn.disabled = true;

        try {

            const response = await fetch("../actions/forgot_password.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username,
                    new_password: newPass,
                    expected_role: "admin"
                })
            });

            const result = await response.json();

            if (result.success) {

                showToast("Password updated successfully!", "success");

                // CLEAR FIELDS
                document.getElementById('forgotUser').value = "";
                document.getElementById('defaultPass').value = "";
                document.getElementById('newPass').value = "";
                document.getElementById('confirmNewPass').value = "";

                closeModal('forgotModal');

            } else {
                showToast(result.error || "Password update failed", "warning");
            }

        } catch (error) {

            console.error(error);
            showToast("Network/server error", "warning");

        } finally {

            resetBtn.innerText = "Update Password";
            resetBtn.disabled = false;

        }
    };
});
