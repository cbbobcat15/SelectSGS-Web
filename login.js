    (function () {
        if (SelectSGSAuth.currentUser()) {
            window.location.replace(SelectSGSAuth.nextPage());
            return;
        }
        var form = document.getElementById("login-form");
        var error = document.getElementById("login-error");
        var submit = document.getElementById("login-submit");
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var username = document.getElementById("username").value;
            var password = document.getElementById("password").value;
            if (!username.trim() || !password) {
                error.textContent = "Enter your user name and password.";
                return;
            }
            error.textContent = "";
            submit.disabled = true;
            SelectSGSAuth.login(username, password).then(function (result) {
                if (result.ok) {
                    window.location.replace(SelectSGSAuth.nextPage());
                    return;
                }
                error.textContent = result.error;
                document.getElementById("password").value = "";
                submit.disabled = false;
            }).catch(function () {
                error.textContent = "Sign-in failed. Please try again.";
                submit.disabled = false;
            });
        });
    }());
