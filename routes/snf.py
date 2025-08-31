from flask import Blueprint, request, jsonify, render_template
from utils.snf import prenex_to_skolem

snf_bp = Blueprint('snf', __name__)

@snf_bp.route('/skolem_normal_form', methods=['GET', 'POST'])
def skolem_normal_form():
    if request.method == 'GET':
        return render_template('snf.html')
    
    elif request.method == 'POST':
        try:
            data = request.get_json()
            formula = data.get("formula", "").strip()

            if not formula:
                return jsonify({"error": "No formula provided."}), 400

            result = prenex_to_skolem(formula)
            return jsonify({"snf_result": result})
        except Exception as e:
            return jsonify({"error": str(e)}), 500
