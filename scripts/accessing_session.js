//class element that is being used to check if the user did login
class AurthManager {
    //the class is here for if the user did logged in and is checking the session storage
    isUserLoggedIn(){
        return !!sessionStorage.getItem("accountId") && !!sessionStorage.getItem("username");
    }
    userLangauges(){
        if(this.isUserLoggedIn()){
            try{
                //changing the saved text back into the language array
                const savedLanguages = sessionStorage.getItem("language");
                const languages = JSON.parse(savedLanguages);

                if(Array.isArray(languages) && languages.length > 0){
                    //getting the names from the first object, not the percentages
                    return Object.keys(languages[0]);
                }
            }
            catch(err){
                console.log("failed to read languages, please log in again: ", err);
            }
            return [];
        }
        else{
            return ["Python", "JavaScript", "HTML", "CSS", "TypeScript", "Shell"];
        }
    }
    userRepository(){
        if(this.isUserLoggedIn()){
            try{
                const repo = JSON.parse(sessionStorage.getItem("repository"));
                if(Array.isArray(repo)){
                    return repo;
                }
            }
            catch(err){
                console.log("failed to read repositories: ", err);
            }
            return [];
        }
        return ["Web_design_project", "Robotics_with_python", "Testing_library", "Algorithm_notes", "Portfolio", "Python_test"];
    }
}

const auth = new AurthManager();

//getting the username
function gettingUserInfo() {
    if(auth.isUserLoggedIn()){
        console.log("logged in");
        const button = document.getElementById("login-button");
        if(button){
            button.textContent = "Log out";
        }
        return sessionStorage.getItem("username");
    }
    else{
        console.log("No login detected");
        return "guest_account";
    }
}

//getting the langauges
function gettingLangauges(){
    const langauge = auth.userLangauges();
    console.log(langauge);
    return langauge;
}

//getting the repositories
function gettingRepo(){
    const repo = auth.userRepository();
    console.log(repo);
    return repo;
}

function firstLetter(){
    //checking if the user logedin
    let username = gettingUserInfo();
    console.log(username);

    //making the username only have the first letter
    username = username.toUpperCase();
    console.log(username);

    username = username[0];
    console.log(username);

    return username;
}

function changing_header_logo(){
    const logo = document.getElementById("avatar");
    console.log(logo.textContent);

    logo.textContent = firstLetter();
}

//closing the account only clears this tab; no backend login is used
function logging_out(){
    const logoutButton = document.getElementById("login-button");
    if(!logoutButton){
        return;
    }
    logoutButton.addEventListener("click", (event) => {
        if(!auth.isUserLoggedIn()){
            return;
        }
        event.preventDefault();
        clearingAccount();
        window.location.assign("index.html");
    });
}
