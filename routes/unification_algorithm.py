# routes/unification_algorithm.py

from flask import Blueprint, request, jsonify
from utils.unification_algorithm import unify_expressions

unification_algorithm_bp = Blueprint("unification_algorithm", __name__)

@unification_algorithm_bp.route("/unification-algorithm", methods=["POST"])
def unification_algorithm():
    data = request.json
    formulas = data.get("formulas")

    if not formulas or len(formulas) < 2:
        return jsonify({"error": "Please provide at least two expressions."}), 400

    try:
        result = unify_expressions(formulas)

        if "error" in result:
            return jsonify(result), 400
        if "result" in result and result["result"] == "Expressions are not unifiable.":
            return jsonify(result)

        return jsonify({
            "result": result["result"],
            "mgu": result["mgu"]
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 400
