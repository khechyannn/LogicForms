//  const input = 'P(f(x), a, g(f(x)))';
//  const maxDepth = 3; 

function isVariable(char) {
  return ['x', 'y', 'z'].includes(char);
}

function extractTerms(input) {
  const regex = /P\((.*)\)/;
  const match = input.match(regex);
  if (!match) return [];
  const args = match[1];
  return splitArguments(args);
}

function splitArguments(args) {
  const result = [];
  let depth = 0;
  let current = '';
  for (let char of args) {
    if (char === ',' && depth === 0) {
      result.push(current.trim());
      current = '';
    } else {
      if (char === '(') depth++;
      if (char === ')') depth--;
      current += char;
    }
  }
  if (current) result.push(current.trim());
  return result;
}

function getVariablesAndConstants(terms) {
  const variables = new Set();
  const constants = new Set();
  const functors = {};

  function recurse(term) {
    if (/^[a-z]$/.test(term)) {
      if (isVariable(term)) {
        variables.add(term);
      } else {
        constants.add(term);
      }
    } else if (term.includes('(')) {
      const name = term.substring(0, term.indexOf('('));
      const args = term.substring(term.indexOf('(') + 1, term.lastIndexOf(')'));
      const subterms = splitArguments(args);
      functors[name] = subterms.length;
      subterms.forEach(sub => recurse(sub));
    }
  }

  terms.forEach(recurse);
  return {
    variables: Array.from(variables),
    constants: Array.from(constants),
    functors
  };
}

function cartesianProduct(arrays) {
  return arrays.reduce((acc, curr) =>
    acc.flatMap(d => curr.map(e => [...d, e])), [[]]);
}

function generateUniversum(constants, functors, maxDepth) {
  let allTerms = [...constants];
  const termsByDepth = { 1: [...constants] };

  for (let depth = 2; depth <= maxDepth; depth++) {
    termsByDepth[depth] = [];

    for (const [functor, arity] of Object.entries(functors)) {
      const product = cartesianProduct(Array(arity).fill(allTerms));
      for (const args of product) {
        const term = `${functor}(${args.join(',')})`;
        termsByDepth[depth].push(term);
        allTerms.push(term);
      }
    }
  }

  return [...new Set(allTerms)];
}

// const terms = extractTerms(input);
// const { variables, constants, functors } = getVariablesAndConstants(terms);

// console.log("Elements:");
// console.log("Variables:", variables);
// console.log("Constants:", constants);
// console.log("Functions:", functors);

// const universum = generateUniversum(constants, functors, maxDepth);

// let a = "H"+(maxDepth-1)+`={ ${universum.join(', ')} }`;
// console.log(a);


document.addEventListener("DOMContentLoaded", function () {
  const inputExpression = document.getElementById("input-expression");
  const buttons = document.querySelectorAll(".logic-btn");
  const backspaceButton = document.querySelector(".backspace-btn");
  const dellButton = document.querySelector(".del-all-btn");

  // Insert symbol into input expression (via buttons)
  buttons.forEach(button => {
      button.addEventListener("click", function () {
          if (!this.classList.contains("backspace-btn")) {
              inputExpression.value += this.textContent;
          }
      });
  });

  // Backspace functionality
  backspaceButton.addEventListener("click", function () {
      inputExpression.value = inputExpression.value.slice(0, -1);
  });

  // Delete all functionality (clear the entire expression)
  dellButton.addEventListener("click", function () {
      inputExpression.value = ""; // Set input value to an empty string
  });

  // Allow manual input in the input box and handle custom symbol replacements
  inputExpression.addEventListener("input", function () {
      // Replace "E." with "∃" (Existential Quantifier)
      let expression = inputExpression.value.replace(/E\./g, '∃');
      
      // Replace "A." with "∀" (Universal Quantifier)
      expression = expression.replace(/A\./g, '∀');
      
      // Update the input field value with the modified expression
      inputExpression.value = expression;
  });
});
