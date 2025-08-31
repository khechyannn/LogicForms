function tokenize(input) {
  const tokens = [];
  const regex = /\s*(->|~|⊕|\||↓|[A-Za-z][A-Za-z0-9]*|!|&|\(|\))\s*/g;
  let match;
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1]);
  }
  return tokens;
}

function parseExpression(tokens) {
  let pos = 0;

  function parsePrimary() {
    const token = tokens[pos];
    if (token === "!" || token === "~") {
      pos++;
      return { type: "not", child: parsePrimary() };
    } else if (token === "(") {
      pos++;
      const expr = parseExpressionInner();
      if (tokens[pos] !== ")") {
        throw new Error("Expected ')' ");
      }
      pos++;
      return expr;
    } else if (/^[A-Za-z][A-Za-z0-9]*$/.test(token)) {
      pos++;
      return { type: "var", name: token };
    } else {
      throw new Error("Unexpected token: " + token);
    }
  }

  function parseAnd() {
    let left = parsePrimary();
    while (tokens[pos] === "&") {
      pos++;
      const right = parsePrimary();
      left = { type: "and", children: [left, right] };
    }
    return left;
  }

  function parseOr() {
    let left = parseAnd();
    while (tokens[pos] === "|") {
      pos++;
      const right = parseAnd();
      left = { type: "or", children: [left, right] };
    }
    return left;
  }

  function parseNor() {
    let left = parseOr();
    while (tokens[pos] === "↓" || tokens[pos] === "|") {  
      pos++;
      const right = parseOr();
      left = { type: "not", child: { type: "or", children: [left, right] } };
    }
    return left;
  }

  function parseNand() {
    let left = parseNor();
    while (tokens[pos] === "⊕") { 
      pos++;
      const right = parseNor();
      left = { type: "not", child: { type: "and", children: [left, right] } };
    }
    return left;
  }

  function parseImplication() {
    let left = parseNand();
    while (tokens[pos] === "->") {
      pos++;
      const right = parseImplication();
      left = { type: "or", children: [{ type: "not", child: left }, right] };
    }
    return left;
  }

  function parseExpressionInner() {
    return parseImplication();
  }

  const result = parseExpressionInner();
  if (pos < tokens.length) {
    throw new Error("Избыточные токены после разбора: " + tokens.slice(pos));
  }
  return result;
}

function toNNF(expr) {
  if (expr.type === "not" && expr.child.type === "not") {
    return toNNF(expr.child.child); 
  }
  if (expr.type === "not" && expr.child.type === "and") {
    return { type: "or", children: expr.child.children.map(c => toNNF({ type: "not", child: c })) };
  }
  if (expr.type === "not" && expr.child.type === "or") {
    return { type: "and", children: expr.child.children.map(c => toNNF({ type: "not", child: c })) };
  }
  if (expr.type === "and" || expr.type === "or") {
    return { type: expr.type, children: expr.children.map(toNNF) };
  }
  return expr;
}

function distribute(expr) {
  if (expr.type === "or") {
    return { type: "or", children: expr.children.map(distribute) };
  }
  if (expr.type === "and") {
    let [first, ...rest] = expr.children.map(distribute);
    if (rest.length === 0) return first;
    let distributedRest = distribute({ type: "and", children: rest });
    if (first.type === "or") {
      return {
        type: "or",
        children: first.children.map(f => distribute({
          type: "and",
          children: [f, distributedRest]
        }))
      };
    }
    if (distributedRest.type === "or") {
      return {
        type: "or",
        children: distributedRest.children.map(r => distribute({
          type: "and",
          children: [first, r]
        }))
      };
    }
    return { type: "and", children: [first, distributedRest] };
  }
  return expr;
}

function toDNF(expr) {
  return distribute(toNNF(expr));
}

function astToString(expr) {
  switch (expr.type) {
    case "var": return expr.name;
    case "not": return "!" + astToString(expr.child);
    case "and": return "(" + expr.children.map(astToString).join(" & ") + ")";
    case "or": return "(" + expr.children.map(astToString).join(" | ") + ")";
    default: return "";
  }
}

function simplify(expr) {
  if (expr.type === "and" || expr.type === "or") {
    const simplifiedChildren = expr.children.map(simplify);

   
    const unique = [];
    const seen = new Set();
    for (const child of simplifiedChildren) {
      const key = astToString(child);
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(child);
      }
    }

    if (unique.length === 1) return unique[0];

    return { type: expr.type, children: unique };
  }

  if (expr.type === "not") {
    const child = simplify(expr.child);
    if (child.type === "not") return simplify(child.child);
    return { type: "not", child };
  }

  return expr; 
}

function processExpression(inputStr) {
  try {
    const tokens = tokenize(inputStr);
    const ast = parseExpression(tokens);
    const dnfAst = toDNF(ast);
    const simplified = simplify(dnfAst);
    return astToString(simplified);
  } catch (e) {
    return "Error: " + e.message;
  }
}


// const input = "(A | B) & C";
// console.log("Input formula:", input);
// console.log("DNF:", processExpression(input));


/////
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
