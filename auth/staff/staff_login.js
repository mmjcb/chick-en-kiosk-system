/* ---------------------------------------------------------
   CHICK EN KIOSK - STAFF SYSTEM
--------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("staffForm");

    /* ---------------- TOAST ALERT ---------------- */
    function showToast(message, type = "success") {

        const container =
            document.getElementById("toastContainer");

        if (!container) return;

        const toast =
            document.createElement("div");

        toast.classList.add("toast");

        if (type === "success") {
            toast.classList.add("success");
            toast.innerHTML = `
                <i class='bx bx-check-circle'></i>
                <p>${message}</p>
            `;
        } else {
            toast.classList.add("error");
            toast.innerHTML = `
                <i class='bx bx-error-circle'></i>
                <p>${message}</p>
            `;
        }

        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add("fade-out");

            setTimeout(() => {
                toast.remove();
            }, 300);

        }, 3000);
    }

    /* ---------------- LOGIN ---------------- */

    form?.addEventListener("submit", async (e) => {

        e.preventDefault();

        const username =
            document.getElementById("staffUser").value.trim();

        const password =
            document.getElementById("staffPass").value.trim();

        const loginBtn =
            form.querySelector("button");

        const originalBtnText =
            loginBtn.innerText;

        loginBtn.innerText = "Authenticating...";
        loginBtn.disabled = true;

        try {

            const response =
                await fetch("../actions/login.php", {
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

            const result =
                await response.json();

            if (result.success) {

                showToast(
                    "Login successful!",
                    "success"
                );

                document.getElementById("staffUser").value = "";
                document.getElementById("staffPass").value = "";

                setTimeout(() => {
                    window.location.href =
                        result.redirect ||
                        "/dashboard/dashboard.html";
                }, 800);

            } else {

                showToast(
                    result.error ||
                    "Invalid username or password.",
                    "error"
                );

            }

        } catch (err) {

            console.error(
                "Staff Login Error:",
                err
            );

            showToast(
                "Connection error. Please try again.",
                "error"
            );

        } finally {

            loginBtn.innerText =
                originalBtnText;

            loginBtn.disabled = false;

        }

    });

    /* ---------------- MODAL ---------------- */

    window.openForgotModal =
        function () {

            document.getElementById(
                "forgotModal"
            ).style.display = "flex";

        };

    window.closeForgotModal =
        function () {

            document.getElementById(
                "forgotModal"
            ).style.display = "none";

        };

    /* ---------------- RESET PASSWORD ---------------- */

    window.resetPassword =
        async function () {

            const username =
                document.getElementById(
                    "forgotUser"
                ).value.trim();

            const masterKey =
                document.getElementById(
                    "masterKey"
                ).value.trim();

            const newPass =
                document.getElementById(
                    "newPass"
                ).value.trim();

            const confirmPass =
                document.getElementById(
                    "confirmPass"
                ).value.trim();

            const resetBtn =
                document.getElementById(
                    "resetBtn"
                );

            if (
                !username ||
                !masterKey ||
                !newPass ||
                !confirmPass
            ) {

                showToast(
                    "Please fill all fields.",
                    "error"
                );
                return;
            }

            if (
                newPass !== confirmPass
            ) {

                showToast(
                    "Passwords do not match.",
                    "error"
                );
                return;
            }

            if (
                masterKey !==
                "chick-en-kiosk"
            ) {

                showToast(
                    "Invalid master key.",
                    "error"
                );
                return;
            }

            resetBtn.innerText =
                "Processing...";

            resetBtn.disabled =
                true;

            try {

                const response =
                    await fetch(
                        "../actions/forgot_password.php",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type":
                                    "application/json"
                            },
                            body: JSON.stringify({
                                username:
                                    username,
                                new_password:
                                    newPass,
                                expected_role:
                                    "staff"
                            })
                        }
                    );

                const result =
                    await response.json();

                if (
                    result.success
                ) {

                    showToast(
                        "Password updated successfully!",
                        "success"
                    );

                    document.getElementById(
                        "forgotUser"
                    ).value = "";

                    document.getElementById(
                        "masterKey"
                    ).value = "";

                    document.getElementById(
                        "newPass"
                    ).value = "";

                    document.getElementById(
                        "confirmPass"
                    ).value = "";

                    closeForgotModal();

                } else {

                    showToast(
                        result.error ||
                        "Password update failed.",
                        "error"
                    );

                }

            } catch (error) {

                console.error(
                    error
                );

                showToast(
                    "Network/Server Error",
                    "error"
                );

            } finally {

                resetBtn.innerText =
                    "Update Password";

                resetBtn.disabled =
                    false;

            }

        };

});