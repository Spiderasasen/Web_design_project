//creating page elements with textContent so account names stay plain text
function pageElement(tag, className, text){
    const element = document.createElement(tag);
    element.className = className;
    if(text !== undefined){
        element.textContent = text;
    }
    return element;
}

function changingText(selector, text){
    const element = document.querySelector(selector);
    if(element){
        element.textContent = text;
    }
}

function showingMessage(message){
    const notice = pageElement("p", "session-notice", message);
    notice.setAttribute("role", "status");
    document.querySelector("main").prepend(notice);
}

function repositoryDetails(repository){
    if(typeof repository === "string"){
        return {name: repository, description: "", languages: []};
    }
    return repository;
}

function showingRepositories(repositories){
    const list = document.getElementById("repo-list");
    if(!list) return;
    list.replaceChildren();
    const languageNames = new Map();
    for(const savedRepository of repositories){
        const repository = repositoryDetails(savedRepository);
        const row = pageElement("article", "repo-row");
        row.dataset.search = (repository.name + " " + repository.description + " " + repository.languages.join(" ")).toLowerCase();
        row.dataset.languages = JSON.stringify(repository.languages.map(language => language.toLowerCase()));
        const details = pageElement("div", "");
        details.appendChild(pageElement("h2", "", repository.name));
        details.appendChild(pageElement("p", "muted", repository.description || "No description added yet."));
        const tags = pageElement("div", "repository-tags");
        for(const language of repository.languages){
            tags.appendChild(pageElement("span", "", language));
            languageNames.set(language.toLowerCase(), language);
        }
        if(repository.languages.length === 0) tags.appendChild(pageElement("span", "", "No languages linked yet"));
        details.appendChild(tags);
        row.appendChild(details);
        if(repository.repositoryId){
            const edit = pageElement("button", "button secondary edit-repository", "Edit languages / details");
            edit.type = "button";
            edit.addEventListener("click", () => editingRepository(repository));
            row.appendChild(edit);
        }
        list.appendChild(row);
    }
    changingText(".repository-panel .panel-header h2", "Your repositories");
    const languageFilter = document.getElementById("language-filter");
    const all = pageElement("option", "", "All languages");
    all.value = "all";
    languageFilter.replaceChildren(all);
    for(const [value, name] of languageNames){
        const option = pageElement("option", "", name);
        option.value = value;
        languageFilter.appendChild(option);
    }
    languageFilter.disabled = false;
    changingText("#repo + small", repositories.length + " repositories below");
    changingText(".stats-grid .stat:nth-child(2) strong", "—");
    changingText(".stats-grid .stat:nth-child(2) small", "Not provided by the backend");
}

function filteringRepositories(){
    const search = document.getElementById("repo-search");
    const language = document.getElementById("language-filter");
    if(!search || !language){
        return;
    }
    function filtering(){
        const query = search.value.trim().toLowerCase();
        let visible = 0;
        for(const row of document.querySelectorAll(".repo-row")){
            const matches = row.dataset.search.includes(query) &&
                (language.value === "all" || (row.dataset.languages ? JSON.parse(row.dataset.languages).includes(language.value) : row.dataset.language === language.value));
            row.hidden = !matches;
            if(matches){
                visible++;
            }
        }
        changingText("#result-count", visible + (visible === 1 ? " project" : " projects"));
        document.getElementById("empty-results").hidden = visible !== 0;
    }
    document.getElementById("result-count").setAttribute("aria-live", "polite");
    search.addEventListener("input", filtering);
    language.addEventListener("change", filtering);
    filtering();
}

function showingLanguages(languages, repositories, counts){
    const grid = document.querySelector(".language-grid");
    if(!grid){
        return;
    }
    grid.replaceChildren();
    for(const language of Object.keys(languages)){
        const amount = languages[language];
        const card = pageElement("article", "panel language-card");
        const top = pageElement("div", "language-card-top");
        top.appendChild(pageElement("span", "language-icon blue", language.slice(0, 2)));
        top.appendChild(pageElement("span", "language-percentage", amount + "%"));
        card.appendChild(top);
        card.appendChild(pageElement("h2", "", language));
        const linked = repositories.map(repositoryDetails).filter(repository => repository.languages.includes(language));
        card.appendChild(pageElement("p", "muted", linked.length + (linked.length === 1 ? " linked repository" : " linked repositories")));
        card.appendChild(pageElement("h3", "", "Projects using this language"));
        card.appendChild(pageElement("p", "project-names", linked.length ? linked.map(repository => repository.name).join(" · ") : "Link this language to a repository to list it here."));
        const progress = pageElement("div", "progress");
        const bar = pageElement("span", "blue");
        bar.style.width = amount + "%";
        progress.appendChild(bar);
        card.appendChild(progress);
        grid.appendChild(card);
    }
    if(Object.keys(languages).length === 0){
        grid.appendChild(pageElement("p", "muted", "Your account has no languages yet."));
    }
    const hasLinks = repositories.map(repositoryDetails).some(repository => repository.languages.length > 0);
    changingText(".section-title .muted", hasLinks ? "Share of language links across your repositories" : "Imported account percentages");
    const highest = gettingHighestLanguage();
    changingText("#Most_used + small", Object.keys(languages).length ? languages[highest] + (hasLinks ? "% of language links" : "% of account usage") : "No language data yet");
    changingText("#repo + small", "Repositories in your account");
}

async function loadingPage(){
    logging_out();
    let account;
    try{
        account = await loadingAccount();
    }
    catch(err){
        showingMessage(err.message);
        //do not show another account's cached counts when loading fails
        for(const id of ["repo", "language", "lang", "Most_used"]){
            changingText("#" + id, "—");
        }
        const repoList = document.getElementById("repo-list");
        if(repoList) repoList.replaceChildren();
        const languageGrid = document.querySelector(".language-grid");
        if(languageGrid) languageGrid.replaceChildren();
        changingText("#result-count", "Could not load projects");
        return;
    }

    changing_header_logo();
    const username = gettingUserInfo();
    changingText("#main_logo", firstLetter());
    changingText("#username", "@" + username);
    changingText("#username-readme", username);
    changingText("#repo", gettingRepo().length);
    changingText("#language", gettingLangauges().length);
    changingText("#lang", gettingLangauges().length);
    changingText("#Most_used", account ? gettingHighestLanguage() : "Python");

    if(account){
        changingText(".demo-badge", "@" + username);
        changingText(".sample-label", "Your account");
        changingText("footer > span:last-child", "Account data from your backend · Activity is sample data");
        showingRepositories(account.accountRepositories);
        showingLanguages(account.accountLanguages, account.accountRepositories, account.accountLanguageCounts);
        settingRepositoryForm();
        const chips = document.querySelector(".chips");
        if(chips){
            chips.replaceChildren();
            for(const language of Object.keys(account.accountLanguages)){
                chips.appendChild(pageElement("span", "", language));
            }
            if(Object.keys(account.accountLanguages).length === 0){
                chips.appendChild(pageElement("span", "", "No languages yet"));
            }
        }
        changingText(".readme-stats > div:last-child > span", "sample active days");
        if(document.querySelector("#heatmap")){
            changingText(".sample-label", "Activity tracker");
            changingText("footer > span:last-child", "Browser activity tracker · Example view uses sample data");
        }
    }
    filteringRepositories();
    if(account && new URLSearchParams(window.location.search).has("saved")){
        showingMessage("Repository saved. Your languages and totals are updated.");
    }
}

let editingRepositoryId = null;

function editingRepository(repository){
    editingRepositoryId = repository.repositoryId;
    document.getElementById("repository-name").value = repository.name;
    document.getElementById("repository-description").value = repository.description;
    document.getElementById("repository-languages").value = repository.languages.join(", ");
    changingText("#editor-title", "Edit repository");
    changingText("#save-repository", "Save changes");
    changingText("#repository-message", "");
    document.getElementById("cancel-repository").hidden = false;
    document.getElementById("repo-editor").scrollIntoView({behavior: "smooth"});
    document.getElementById("repository-languages").focus({preventScroll: true});
}

function settingRepositoryForm(){
    const form = document.getElementById("repository-form");
    if(!form) return;
    document.getElementById("repo-editor").hidden = false;
    document.getElementById("cancel-repository").addEventListener("click", () => {
        editingRepositoryId = null;
        form.reset();
        changingText("#editor-title", "Add a repository");
        changingText("#save-repository", "Add repository");
        changingText("#repository-message", "");
        document.getElementById("cancel-repository").hidden = true;
    });
    form.addEventListener("submit", async(event) => {
        event.preventDefault();
        const button = document.getElementById("save-repository");
        if(!form.reportValidity() || button.disabled) return;
        const languages = document.getElementById("repository-languages").value.split(",").map(language => language.trim()).filter(language => language.length > 0);
        if(languages.length === 0){
            changingText("#repository-message", "Enter at least one language.");
            return;
        }
        button.disabled = true;
        changingText("#repository-message", "Saving repository...");
        try{
            const account = await savingRepositoryRequest(editingRepositoryId, {
                name: document.getElementById("repository-name").value.trim(),
                description: document.getElementById("repository-description").value.trim(),
                languages: languages
            });
            savingAccount(account);
            window.location.assign("repositories.html?saved=1");
        }
        catch(err){
            changingText("#repository-message", err.message);
            button.disabled = false;
        }
    });
}

document.addEventListener("DOMContentLoaded", loadingPage);
