from flask import Blueprint, render_template, request, jsonify
from utils.propositional_resolution import process_clauses

propositional_resolution_bp = Blueprint('propositional_resolution', __name__)

@propositional_resolution_bp.route('/resolve', methods=['GET', 'POST'])
def logical_consequence():
        if request.method == 'GET':
            return render_template('propositional_resolution.html')
    
    
        try:
            data = request.get_json()
            input_clauses = data.get("clauses", [])

            if not input_clauses:
                return jsonify({"error": "No clauses provided"}), 400

            result = process_clauses(input_clauses)
            return jsonify(result)

        except Exception as e:
            return jsonify({"error": str(e)}), 500
