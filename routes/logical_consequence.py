from flask import Blueprint, render_template, request, jsonify
from utils.logical_consequence import create_truth_table

logical_consequence_bp = Blueprint('logical_consequence', __name__)

@logical_consequence_bp.route('/logical_consequence', methods=['GET', 'POST'])
def logical_consequence():
    if request.method == 'GET':
        return render_template('logical_consequence.html')

    elif request.method == 'POST':
        try:
            data = request.get_json()
            all_formulas = data.get("formulas", [])
            if len(all_formulas) < 2:
                return jsonify({"error": "At least two formulas are required."}), 400

            formulas = all_formulas[:-1]  # premises
            formula_C = all_formulas[-1]  # conclusion

            truth_table, is_tautology, compound_formula = create_truth_table(formulas, formula_C)

            table_header = list(truth_table[0]['values'].keys()) + [compound_formula]
            table_rows = []
            for row in truth_table:
                values = ['1' if row['values'][var] else '0' for var in table_header[:-1]]
                result = '1' if row['result'] else '0'
                table_rows.append(values + [result])

            return jsonify({
                "truth_table": {
                    "header": table_header,
                    "rows": table_rows
                },
                "is_tautology": is_tautology,
                "compound_formula": compound_formula
            })
        except Exception as e:
            return jsonify({"error": str(e)}), 500
