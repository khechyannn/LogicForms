from itertools import product
import re

class LogicalParser:
    def __init__(self):
        self.precedence = {
            'NOT': 4,
            'AND': 3,
            'OR': 2,
            '→': 1
        }
        
        self.operator_patterns = {
            'AND': [r'\bAND\b', '∧', '&'],
            'OR': [r'\bOR\b', '∨', r'\|'],
            'NOT': [r'\bNOT\b', '¬', '!'],
            '→': ['→', '->']
        }

    def tokenize(self, formula):
        formula = re.sub(r'([()])', r' \1 ', formula)
        
        for operator, patterns in self.operator_patterns.items():
            for pattern in patterns:
                formula = re.sub(pattern, f' {operator} ', formula)
        
        tokens = [token for token in formula.split() if token.strip()]
        return tokens

    def get_variables(self, tokens):
        return sorted(set(token for token in tokens if token.isalpha() and token not in self.precedence))

    def infix_to_postfix(self, tokens):
        output = []
        operator_stack = []
        
        for token in tokens:
            if token.isalpha() and token not in self.precedence:  
                output.append(token)
            elif token == '(':
                operator_stack.append(token)
            elif token == ')':
                while operator_stack and operator_stack[-1] != '(':
                    output.append(operator_stack.pop())
                if operator_stack and operator_stack[-1] == '(':
                    operator_stack.pop()
            else:  
                while (operator_stack and operator_stack[-1] != '(' and
                       self.precedence.get(operator_stack[-1], 0) >= self.precedence.get(token, 0)):
                    output.append(operator_stack.pop())
                operator_stack.append(token)
        
        while operator_stack:
            if operator_stack[-1] != '(':
                output.append(operator_stack.pop())
            else:
                operator_stack.pop()
            
        return output

    def evaluate_postfix(self, postfix, values):
        stack = []
        
        for token in postfix:
            if token.isalpha() and token not in self.precedence:  
                stack.append(values[token])
            else:  
                if token == 'NOT':
                    operand = stack.pop()
                    stack.append(not operand)
                else:
                    b = stack.pop()
                    a = stack.pop()
                    
                    if token == 'AND':
                        stack.append(a and b)
                    elif token == 'OR':
                        stack.append(a or b)
                    elif token == '→':
                        stack.append(not a or b)  
        
        return stack[0]

def bool_to_binary(value):
    return 1 if value else 0

def generate_truth_table(expression):
    parser = LogicalParser()
    
    try:
        tokens = parser.tokenize(expression)
        variables = parser.get_variables(tokens)
        postfix = parser.infix_to_postfix(tokens)
        combinations = list(product([True, False], repeat=len(variables)))
        
        truth_table = []
        
        for combo in combinations:
            values = dict(zip(variables, combo))
            result = parser.evaluate_postfix(postfix, values)
            row = {var: bool_to_binary(values[var]) for var in variables}
            row["Result"] = bool_to_binary(result)
            truth_table.append(row)
        
        return {"variables": variables, "truthTable": truth_table}
    
    except Exception as e:
        return {"error": f"Error evaluating formula: {str(e)}"}
