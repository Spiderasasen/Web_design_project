//getting the username and password
const username = document.getElementById("login-username");
const password = document.getElementById("login-password");
const submit = document.getElementById("submit-button");
const loginForm = document.getElementById("demo-login");
const loginNote = document.getElementById("login-note");
const accountMode = document.getElementById("account-mode");
let creatingAccount = false;

//using the same form to log in or create an account
accountMode.addEventListener("click", () => {
    creatingAccount = !creatingAccount;
    document.querySelector(".login-heading h1").textContent = creatingAccount ? "Create your account" : "Log in to Codefolio";
    submit.textContent = creatingAccount ? "Create account" : "Log in";
    accountMode.textContent = creatingAccount ? "Already have an account? Log in" : "New here? Create an account";
    password.autocomplete = creatingAccount ? "new-password" : "current-password";
    loginNote.textContent = "";
});

loginForm.addEventListener("submit", async(event) => {
    event.preventDefault();
    if(!loginForm.reportValidity() || submit.disabled){
        return;
    }
    submit.disabled = true;
    accountMode.disabled = true;
    loginNote.textContent = "Checking your account...";

    try{
        //the original backend has GET /accounts, so no /login route is needed
        const accounts = await callingBackend("/accounts");
        if(!Array.isArray(accounts)){
            throw new Error("The accounts endpoint did not return a list of accounts.");
        }

        const enteredUsername = username.value.trim();
        let foundAccount;
        for(const account of accounts){
            if(account.accountUsername.toLowerCase() === enteredUsername.toLowerCase()){
                foundAccount = account;
                break;
            }
        }

        if(creatingAccount){
            if(foundAccount){
                loginNote.textContent = "That username is already taken. Try another one.";
                return;
            }

            //new profiles start with no repositories or languages
            const newAccount = await callingBackend("/account", "POST", {
                accountUsername: enteredUsername,
                accountPassword: password.value,
                accountRepositories: [],
                accountLanguages: {}
            });
            if(!newAccount || !newAccount.accountId || !newAccount.accountUsername){
                throw new Error("The server did not return the new account information.");
            }
            foundAccount = newAccount;
        }
        else{
            //a simple browser-side check for the class project
            if(!foundAccount || foundAccount.accountPassword !== password.value){
                loginNote.textContent = "Username or password was not found. Please try again.";
                return;
            }
        }

        clearingAccount();
        savingAccount(foundAccount);
        password.value = "";
        window.location.assign("index.html");
    }
    catch(err){
        loginNote.textContent = err.message;
    }
    finally{
        submit.disabled = false;
        accountMode.disabled = false;
    }
});

//showing or hiding the password
const passwordToggle = document.getElementById("password-toggle");
passwordToggle.addEventListener("click", () => {
    const show = password.type === "password";
    password.type = show ? "text" : "password";
    passwordToggle.textContent = show ? "Hide" : "Show";
    passwordToggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    passwordToggle.setAttribute("aria-pressed", String(show));
});
