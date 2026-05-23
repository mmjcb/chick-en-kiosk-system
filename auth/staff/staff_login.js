/* ---------------------------------------------------------
   CHICK EN KIOSK - STAFF SYSTEM
--------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("staffForm");

    /* ---------------- LOGIN ---------------- */

    form?.addEventListener("submit", async (e) => {

        e.preventDefault();

        const username = document.getElementById("staffUser").value.trim();
        const password = document.getElementById("staffPass").value.trim();

        const loginBtn = form.querySelector("button");
        const originalBtnText = loginBtn.innerText;

        loginBtn.innerText = "Authenticating...";
        loginBtn.disabled = true;

        try {

            const response = await fetch("../actions/login.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    password,
                    expected_role: "staff"
                })
            });

            const result = await response.json();

            if (result.success) {

                document.getElementById("staffUser").value = "";
                document.getElementById("staffPass").value = "";

                window.location.href =
                    result.redirect || "/dashboard/dashboard.html";

            } else {

                alert(result.error || "Invalid username or password.");

            }

        } catch (err) {

            console.error("Staff Login Error:", err);
            alert("Connection error. Please try again.");

        } finally {

            loginBtn.innerText = originalBtnText;
            loginBtn.disabled = false;

        }

    });

    /* ---------------- MODAL ---------------- */

    window.openForgotModal = function () {
        document.getElementById("forgotModal").style.display = "flex";
    };

    window.closeForgotModal = function () {
        document.getElementById("forgotModal").style.display = "none";
    };

    /* ---------------- RESET PASSWORD ---------------- */

    window.resetPassword = async function () {

        const username = document.getElementById("forgotUser").value.trim();
        const masterKey = document.getElementById("masterKey").value.trim();
        const newPass = document.getElementById("newPass").value.trim();
        const confirmPass = document.getElementById("confirmPass").value.trim();

        const resetBtn = document.getElementById("resetBtn");

        if (!username || !masterKey || !newPass || !confirmPass) {
            alert("Please fill all fields.");
            return;
        }

        if (newPass !== confirmPass) {
            alert("Passwords do not match.");
            return;
        }

        if (masterKey !== "chick-en-kiosk") {
            alert("Invalid master key.");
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
                    expected_role: "staff"
                })
            });

            const result = await response.json();

            if (result.success) {

                alert("Password updated successfully!");

                document.getElementById("forgotUser").value = "";
                document.getElementById("masterKey").value = "";
                document.getElementById("newPass").value = "";
                document.getElementById("confirmPass").value = "";

                closeForgotModal();

            } else {

                alert(result.error || "Password update failed.");

            }

        } catch (error) {

            console.error(error);
            alert("Network/Server Error");

        } finally {

            resetBtn.innerText = "Update Password";
            resetBtn.disabled = false;

        }

    };

});