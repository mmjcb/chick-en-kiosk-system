/* ---------------- WAIT FOR DOM ---------------- */
document.addEventListener("DOMContentLoaded", () => {

    /* ---------------- DATABASE INIT ---------------- */
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify([
            { username: 'admin', password: '123', role: 'Admin' }
        ]));
    }

    /* ---------------- ELEMENTS ---------------- */
    const loginForm = document.getElementById('adminLoginForm');

    /* ---------------- TOAST SYSTEM ---------------- */
    function showToast(message, type = "default") {
        const container = document.getElementById('toastContainer');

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

    /* ---------------- LOGIN ---------------- */
    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const username = document.getElementById('adminUser').value.trim();
        const password = document.getElementById('adminPass').value.trim();

        const users = JSON.parse(localStorage.getItem('users'));

        const match = users.find(u =>
            u.username.toLowerCase() === username.toLowerCase() &&
            u.password === password
        );

        if (!match) {
            showToast("Invalid credentials", "warning");
            return;
        }

        showToast(`Welcome, ${match.username}`, "success");

        setTimeout(() => {
            window.location.href = "../dashboard/dashboard.html";
        }, 800);
    });

    /* ---------------- MODALS ---------------- */
    window.openModal = function (id) {
        document.getElementById(id).style.display = "flex";

        if (id === "viewModal") {
            renderUserList();
        }
    };

    window.closeModal = function (id) {
        document.getElementById(id).style.display = "none";
    };

    /* ---------------- CREATE USER ---------------- */
    window.saveUser = function () {
        const name = document.getElementById('newUsername').value.trim();
        const role = document.getElementById('newRole').value;

        if (!name) {
            showToast("Username required", "warning");
            return;
        }

        let users = JSON.parse(localStorage.getItem('users'));

        const exists = users.some(u =>
            u.username.toLowerCase() === name.toLowerCase()
        );

        if (exists) {
            showToast("User already exists", "warning");
            return;
        }

        users.push({
            username: name,
            password: "123",
            role: role
        });

        localStorage.setItem('users', JSON.stringify(users));

        document.getElementById('newUsername').value = "";

        closeModal('addModal');

        showToast(`User "${name}" created`, "success");
    };

    /* ---------------- RENDER USERS ---------------- */
    function renderUserList() {
        const users = JSON.parse(localStorage.getItem('users'));
        const tbody = document.getElementById('userTableBody');

        tbody.innerHTML = users.map(u => `
            <tr>
                <td><strong>${u.username}</strong></td>
                <td>${u.role}</td>
                <td>
                    ${
                        u.username.toLowerCase() !== "admin"
                        ? `<button class="del-btn" onclick="deleteUser('${u.username}')">Remove</button>`
                        : "🔒"
                    }
                </td>
            </tr>
        `).join('');
    }

    /* ---------------- DELETE USER ---------------- */
    window.deleteUser = function (name) {
        let users = JSON.parse(localStorage.getItem('users'));

        users = users.filter(u => u.username !== name);
        localStorage.setItem('users', JSON.stringify(users));

        renderUserList();

        showToast(`${name} removed`, "warning");
    };

});