from flask import Blueprint, render_template, request, jsonify
from utils.truth_table import LogicalParser, bool_to_binary
from itertools import product

truth_table_bp = Blueprint('truth_table', __name__)

def generate_truth_table(expression):
    parser = LogicalParser()
    
    try:
        # Tokenize the input expression (handle &, |, →, !, etc.)
        tokens = parser.tokenize(expression)

        # Get variable names (A, B, P, Q, etc.)
        variables = parser.get_variables(tokens)

        # Convert infix notation to postfix (RPN) for evaluation
        postfix = parser.infix_to_postfix(tokens)

        # Generate all combinations of True/False values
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

@truth_table_bp.route('/truth_table')
def truth_table():
    return render_template('truth_table.html')

@truth_table_bp.route('/evaluate', methods=['POST'])
def evaluate():
    data = request.json
    expression = data.get("expression")
    if not expression:
        return jsonify({"error": "No expression provided."})
    
    result = generate_truth_table(expression)
    return jsonify(result)
