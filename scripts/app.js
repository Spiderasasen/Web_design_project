"use strict";

//the activity page works without adding any new backend routes
document.addEventListener("DOMContentLoaded", () => {
    const heatmap = document.getElementById("heatmap");
    if(!heatmap) return;

    const yearSelect = document.getElementById("activity-year");
    const viewSelect = document.getElementById("activity-view");
    const logButton = document.getElementById("log-activity");
    const undoButton = document.getElementById("undo-activity");
    const feedback = document.getElementById("activity-feedback");
    const currentYear = new Date().getFullYear();
    let selectedDate = today();

    function today(){
        const date = new Date();
        //using the visitor's local date instead of changing days at UTC midnight
        return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
    }

    function storageKey(){
        const account = sessionStorage.getItem("accountId");
        const source = typeof apiAddress === "string" ? apiAddress : "local";
        return "codefolio-activity:" + source + ":" + (account ? "account-" + account : "guest");
    }

    function readingActivity(){
        try{
            const saved = JSON.parse(localStorage.getItem(storageKey()) || "{}");
            const activity = {};
            if(saved && typeof saved === "object" && !Array.isArray(saved)){
                for(const date of Object.keys(saved)){
                    if(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isInteger(saved[date]) && saved[date] >= 0 && saved[date] <= 9999){
                        activity[date] = saved[date];
                    }
                }
            }
            return activity;
        }
        catch(err){
            feedback.textContent = "Browser storage could not be read. Activity can only be saved if storage is available.";
            return {};
        }
    }

    function dateKey(date){
        return date.toISOString().slice(0, 10);
    }

    function dateLabel(date){
        return new Date(date + "T00:00:00Z").toLocaleDateString(undefined, {year: "numeric", month: "short", day: "numeric", timeZone: "UTC"});
    }

    function selectDay(button){
        selectedDate = button.dataset.date;
        for(const cell of heatmap.querySelectorAll("button")){
            const selected = cell === button;
            cell.tabIndex = selected ? 0 : -1;
            cell.setAttribute("aria-pressed", String(selected));
        }
        document.getElementById("activity-details").textContent = button.getAttribute("aria-label");
    }

    function drawingHeatmap(){
        const year = Number(yearSelect.value);
        const example = viewSelect.value === "example";
        const saved = example ? {} : readingActivity();
        const first = new Date(Date.UTC(year, 0, 1));
        const daysInYear = (Date.UTC(year + 1, 0, 1) - first.getTime()) / 86400000;
        const offset = first.getUTCDay();
        const weeks = Math.ceil((daysInYear + offset) / 7);
        const fragment = document.createDocumentFragment();
        const months = document.getElementById("activity-months");
        months.replaceChildren();
        months.style.gridTemplateColumns = "repeat(" + weeks + ", var(--activity-cell))";
        let total = 0;
        let activeDays = 0;
        let streak = 0;
        let longest = 0;
        let bestCount = 0;
        let bestDate = "";
        let elapsedDays = 0;
        if(!selectedDate.startsWith(year + "-")) selectedDate = year === currentYear ? today() : year + "-01-01";

        for(let index = 0; index < weeks * 7; index++){
            const day = index - offset;
            if(day < 0 || day >= daysInYear){
                const blank = document.createElement("span");
                blank.className = "heat-blank";
                fragment.appendChild(blank);
                continue;
            }
            const date = new Date(Date.UTC(year, 0, day + 1));
            const key = dateKey(date);
            const future = key > today();
            let count = saved[key] || 0;
            if(example){
                //repeatable sample values, always separate from personal activity
                const score = (day * 37 + year * 11) % 100;
                count = score < 38 ? 1 + (day % 7) : 0;
            }
            if(future) count = 0;
            if(!future) elapsedDays++;
            total += count;
            if(count > 0){
                activeDays++;
                streak++;
                longest = Math.max(longest, streak);
            }
            else streak = 0;
            if(count > bestCount){bestCount = count; bestDate = key;}
            if(date.getUTCDate() === 1){
                const label = document.createElement("span");
                label.textContent = date.toLocaleDateString(undefined, {month: "short", timeZone: "UTC"});
                label.style.gridColumn = String(Math.floor(index / 7) + 1);
                months.appendChild(label);
            }
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "heat-cell";
            cell.dataset.date = key;
            cell.dataset.level = String(count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4);
            cell.title = dateLabel(key) + ": " + count + (example ? " sample" : "") + (count === 1 ? " activity" : " activities");
            if(future) cell.title += " (future date)";
            cell.setAttribute("aria-label", cell.title);
            cell.setAttribute("aria-pressed", String(key === selectedDate));
            cell.tabIndex = key === selectedDate ? 0 : -1;
            if(key === today()) cell.classList.add("is-today");
            fragment.appendChild(cell);
        }
        heatmap.replaceChildren(fragment);
        heatmap.setAttribute("aria-label", (example ? "Example" : "Personal") + " activity calendar for " + year);
        const selected = heatmap.querySelector('[data-date="' + selectedDate + '"]');
        if(selected) selectDay(selected);
        document.getElementById("activity-total").textContent = total;
        document.getElementById("activity-days").textContent = activeDays;
        document.getElementById("activity-streak").textContent = longest + (longest === 1 ? " day" : " days");
        const average = total / (elapsedDays || 1);
        document.getElementById("activity-average").textContent = average > 0 && average < 0.01 ? "<0.01" : average.toFixed(2);
        document.getElementById("activity-period").textContent = (example ? "Example data for " : "Browser records for ") + year;
        document.getElementById("activity-summary").textContent = total + " activities across " + activeDays + " active days. " + (example ? "Example data — switch to My activity to track your own progress." : "Log a coding session or a small win using the button below.");
        document.getElementById("activity-streak-note").textContent = longest ? longest + " consecutive active days in " + year + "." : "Log your first day to start a streak.";
        document.getElementById("activity-best-note").textContent = bestDate ? dateLabel(bestDate) + " — " + bestCount + " activities." : "No activity recorded for this year yet.";
        document.getElementById("activity-highlights-label").textContent = (example ? "Example · " : "My activity · ") + year;
        undoButton.disabled = example || !(saved[today()] > 0);
    }

    function changingToday(amount){
        const saved = readingActivity();
        const date = today();
        const count = Math.max(0, (saved[date] || 0) + amount);
        if(count > 9999){feedback.textContent = "Today's activity limit has been reached."; return;}
        if(count > 0) saved[date] = count;
        else delete saved[date];
        try{
            localStorage.setItem(storageKey(), JSON.stringify(saved));
        }
        catch(err){
            feedback.textContent = "Activity was not saved. Your browser may be blocking storage.";
            return;
        }
        viewSelect.value = "personal";
        yearSelect.value = String(new Date().getFullYear());
        selectedDate = date;
        drawingHeatmap();
        feedback.textContent = amount > 0 ? "Saved for today in this browser." : "Removed one activity from today.";
    }

    for(let year = currentYear; year >= currentYear - 2; year--){
        const option = document.createElement("option");
        option.value = String(year);
        option.textContent = year;
        yearSelect.appendChild(option);
    }
    viewSelect.value = sessionStorage.getItem("accountId") || Object.keys(readingActivity()).length > 0 ? "personal" : "example";
    heatmap.addEventListener("click", event => {
        if(event.target.matches("button.heat-cell")) selectDay(event.target);
    });
    heatmap.addEventListener("keydown", event => {
        const cells = Array.from(heatmap.querySelectorAll("button"));
        const index = cells.indexOf(event.target);
        if(index < 0) return;
        const moves = {ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1};
        let target;
        if(event.key in moves) target = Math.max(0, Math.min(cells.length - 1, index + moves[event.key]));
        else if(event.key === "Home") target = 0;
        else if(event.key === "End") target = cells.length - 1;
        else return;
        event.preventDefault();
        selectDay(cells[target]);
        cells[target].focus();
    });
    yearSelect.addEventListener("change", () => {feedback.textContent = ""; drawingHeatmap();});
    viewSelect.addEventListener("change", () => {feedback.textContent = ""; drawingHeatmap();});
    logButton.addEventListener("click", () => changingToday(1));
    undoButton.addEventListener("click", () => changingToday(-1));
    drawingHeatmap();
});
