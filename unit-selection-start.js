try {
    const unitNumber = Number(new URLSearchParams(window.location.search).get("unit"));
    if (Number.isInteger(unitNumber) && unitNumber >= 1 && unitNumber <= 100) {
        const unitRows = JSON.parse(sessionStorage.getItem("selectsgs-unit-rows") || "[]");
        const unit = unitRows[unitNumber - 1] || {};
        const target = document.getElementById("unit-selection-target");
        target.textContent = `Selecting equipment for unit ${unitNumber}${unit.location ? ` — ${unit.location}` : ""}${unit.tag ? ` (${unit.tag})` : ""}.`;
        target.hidden = false;
    }

    const savedProject = sessionStorage.getItem("selectsgs-project");
    if (savedProject) {
        const project = JSON.parse(savedProject);
        const details = document.getElementById("project-details");
        const labels = {
            customer: "Customer",
            projectName: "Project Name",
            contact: "Contact",
            quoteNumber: "Quote #",
            preparedBy: "Prepared by",
            projectType: "New/Replacement",
            salesTerritory: "Sales Territory",
            expectedClose: "Expected Close",
            probability: "Probability",
            probabilityComment: "Probability comment",
            bidStatus: "Bid Status",
            bidStatusComment: "Bid Status comment"
        };

        for (const [key, label] of Object.entries(labels)) {
            if (!project[key]) continue;

            const term = document.createElement("dt");
            term.textContent = label;
            const description = document.createElement("dd");
            description.textContent = key === "expectedClose"
                ? new Date(`${project[key]}T00:00:00`).toLocaleDateString()
                : key === "probability" ? `${project[key]}%` : project[key];
            details.append(term, description);
        }

        document.getElementById("project-summary").hidden = false;
    }
} catch (error) {
    const summary = document.getElementById("project-summary");
    const message = document.createElement("p");
    message.textContent = "Project information could not be loaded from this browser. Return to the project information page and try again.";
    summary.append(message);
    summary.hidden = false;
    console.error("Could not read saved project information.", error);
}
