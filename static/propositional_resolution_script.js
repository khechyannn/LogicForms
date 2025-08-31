document.addEventListener("DOMContentLoaded", function () {
    const formulaCountInput = document.getElementById("formula-count");
    const generateButton = document.getElementById("generate-formulas");
    const formulasContainer = document.getElementById("formulas-container");
    const calculateButton = document.getElementById("calculate-btn");
    const outputResult = document.getElementById("output-result");

    const expandButton = document.createElement("button");
    expandButton.id = "expand-btn";
    expandButton.textContent = "Expand";
    expandButton.classList.add("hidden");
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

    outputResult.insertAdjacentElement("afterend", expandButton);

    generateButton.addEventListener("click", function () {
        const count = parseInt(formulaCountInput.value, 10);
        if (count === 1) {
            alert("Error: At least 2 formulas are required for propositional resolution.");
            return;
        }

        formulasContainer.innerHTML = "";
        if (count > 1) {
            for (let i = 0; i < count; i++) {
                const inputField = document.createElement("input");
                inputField.type = "text";
                inputField.classList.add("expression-box");
                inputField.placeholder = `Enter formula ${i + 1}`;

                // No visual replacement, preserve raw syntax
                inputField.addEventListener("input", function () {
                    if (!isValidFormula(this.value)) {
                        this.style.borderColor = "red";
                    } else {
                        this.style.borderColor = "";
                    }
                });

                formulasContainer.appendChild(inputField);
            }
            calculateButton.classList.remove("hidden");
        }
    });

    function isValidFormula(expression) {
        if (!expression) return false;
    
        // Step 1: Replace <-> with custom internal symbol (~)
        expression = expression.replace(/<->/g, '~');
    
        // Step 2: Reject invalid/malformed symbols
        if (/[^A-Z0-9\s!~>\-&|()]/.test(expression)) return false; // Disallow unknown characters
        if (/(~~|--|&&|\|\||->->|~~|~->|->~)/.test(expression)) return false; // Disallow repeated/malformed ops
    
        // Step 3: Normalize spacing around all ops
        const normalized = expression
            .replace(/~/g, ' ~ ')
            .replace(/->/g, ' -> ')
            .replace(/&/g, ' & ')
            .replace(/\|/g, ' | ')
            .replace(/\(/g, ' ( ')
            .replace(/\)/g, ' ) ')
            .replace(/!/g, ' ! ')
            .replace(/\s+/g, ' ')
            .trim();
    
        const tokens = normalized.split(' ').filter(Boolean);
        const binaryOps = ['&', '|', '->', '~'];
        const validTokens = new Set([...binaryOps, '(', ')', '!', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
    
        const stack = [];
        let last = null;
    
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
    
            if (!validTokens.has(token)) return false;
    
            if (binaryOps.includes(token) && binaryOps.includes(last)) return false;
            if ((i === 0 || i === tokens.length - 1) && binaryOps.includes(token)) return false;
            if (/^[A-Z]$/.test(last) && token === '!') return false;
            if (last === '!' && binaryOps.includes(token)) return false;
            if (/^[A-Z]$/.test(last) && /^[A-Z]$/.test(token)) return false;
    
            if (token === '(') stack.push('(');
            if (token === ')') {
                if (!stack.length) return false;
                stack.pop();
            }
    
            last = token;
        }
    
        if (stack.length !== 0) return false;
    
        return true;
    }
    

 
        

    calculateButton.addEventListener("click", function () {
        const inputFields = document.querySelectorAll(".expression-box");
        const expressions = [];
        let hasError = false;

        inputFields.forEach(input => {
            const trimmedValue = input.value.trim();
            if (!isValidFormula(trimmedValue)) {
                alert(`Invalid formula: "${trimmedValue}". Please check your input.`);
                hasError = true;
            } else {
                expressions.push(trimmedValue);
            }
        });

        if (hasError) return;

        fetch("/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clauses: expressions })
        })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    outputResult.innerHTML = `<strong>Error:</strong> ${data.error}`;
                    expandButton.classList.add("hidden");
                } else {
                    outputResult.innerHTML = data.satisfiable
                        ? `<strong>No contradiction found.</strong> The clauses are satisfiable.`
                        : `<strong>Contradiction found!</strong> The clauses are unsatisfiable.`;

                    if (data.iterations && data.iterations.length > 0) {
                        expandButton.dataset.iterations = JSON.stringify(data.iterations);
                        expandButton.classList.remove("hidden");
                    } else {
                        expandButton.classList.add("hidden");
                    }
                }
            })
            .catch(error => {
                outputResult.innerHTML = `<strong>Error:</strong> ${error.message}`;
                expandButton.classList.add("hidden");
            });
    });

    expandButton.addEventListener("click", function () {
        const iterations = JSON.parse(expandButton.dataset.iterations || "[]");
        const logContainer = document.createElement("div");
        logContainer.style.marginTop = "20px";
        logContainer.style.padding = "10px";
        logContainer.style.border = "2px solid #9e8b77";
        logContainer.style.background = "white";
        logContainer.style.borderRadius = "8px";
        logContainer.style.boxShadow = "0 4px 8px rgba(0, 0, 0, 0.1)";
        logContainer.style.fontSize = "16px";
        logContainer.style.color = "#333";

        let logContent = "<h3>Resolution Steps</h3>";
        iterations.forEach((step, index) => {
            logContent += `<p><strong>Iteration ${index + 1}:</strong><br>${step}</p>`;
        });

        logContainer.innerHTML = logContent;
        outputResult.insertAdjacentElement("afterend", logContainer);
        expandButton.classList.add("hidden");
    });
});



/*
        if (!validChars.test(expression)) return false; // Contains invalid characters
        if (expression.includes("!!")) return false; // Double negation check
        if (expression.includes("||")) return false; // Double disjunction check
        if (expression.includes("&&")) return false; // Double conjunction check
        if (expression.includes("→→")) return false; // Double implicatioin check
        if (expression.includes("↔↔")) return false; // Double biconditional check
        if (/[A-Z]![A-Z]/.test(expression)) return false; // No direct adjacent literals like A!B
        if (/[A-Z]!→/.test(expression)) return false; // Disallow A!→B
        if (/[A-Z]\s*[A-Z]/.test(expression)) return false; // Disallow AB (missing operator)
        if (/![|&↔→]/.test(expression)) return false; // Disallow ! before an operator
        if (/[!|&↔→]$/.test(expression)) return false; // Disallow operator at the end
        if (/^[|&↔→]/.test(expression)) return false; // Disallow operator at the beginning
        if (/[A-Z][|&↔→][|&↔→][A-Z]/.test(expression)) return false; // No direct adjacent literals like A!B
*/