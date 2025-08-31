document.addEventListener("DOMContentLoaded", function () {
    const formulaCountInput = document.getElementById("formula-count");
    const generateButton = document.getElementById("generate-formulas");
    const formulasContainer = document.getElementById("formulas-container");
    const calculateButton = document.getElementById("calculate-btn");
    const outputResult = document.getElementById("result");
    const logDisplay = document.getElementById("log");
    logDisplay.classList.add("hidden"); // Hidden initially
  
    // Expand Button
    const expandButton = document.createElement("button");
    expandButton.textContent = "Expand";
    expandButton.style.marginTop = "10px";
    expandButton.style.background = "#b0976d";
    expandButton.style.border = "none";
    expandButton.style.color = "white";
    expandButton.style.padding = "10px 15px";
    expandButton.style.cursor = "pointer";
    expandButton.style.fontSize = "16px";
    expandButton.style.borderRadius = "5px";
    expandButton.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.2)";
    expandButton.style.fontWeight = "bold";
    expandButton.classList.add("hidden");
    outputResult.insertAdjacentElement("afterend", expandButton);
  
    generateButton.addEventListener("click", function () {
      const count = parseInt(formulaCountInput.value, 10);
      if (isNaN(count) || count < 2) {
        alert("Please enter at least 2 clauses.");
        return;
      }
  
      formulasContainer.innerHTML = "";
      for (let i = 0; i < count; i++) {
        const inputField = document.createElement("input");
        inputField.type = "text";
        inputField.classList.add("expression-box");
        inputField.placeholder = `Enter clause ${i + 1}`;
        formulasContainer.appendChild(inputField);
      }
      calculateButton.classList.remove("hidden");
    });
  
    calculateButton.addEventListener("click", function () {
      const inputs = formulasContainer.querySelectorAll(".expression-box");
      const clauses = [];
      inputs.forEach(input => {
        const value = input.value.trim();
        if (value) clauses.push(value);
      });
  
      if (clauses.length < 2) {
        alert("Please enter at least 2 valid clauses.");
        return;
      }
  
      fetch("/fol/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clauses })
      })
        .then(res => res.json())
        .then(data => {
          outputResult.innerText = data.result;
          logDisplay.innerText = "";
          logDisplay.classList.add("hidden");
          expandButton.dataset.steps = JSON.stringify(data.log);
          expandButton.classList.remove("hidden");
        })
        .catch(err => {
          outputResult.innerText = "An error occurred.";
          logDisplay.innerText = err.toString();
          expandButton.classList.add("hidden");
        });
    });
  
    expandButton.addEventListener("click", function () {
      const steps = JSON.parse(expandButton.dataset.steps || "[]");
      logDisplay.innerText = steps.join("\n" + "-".repeat(60) + "\n");
      logDisplay.classList.remove("hidden");
      expandButton.classList.add("hidden");
    });
  });
  