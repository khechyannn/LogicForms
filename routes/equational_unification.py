from flask import Blueprint, request, jsonify
from utils.equational_unification import unify_terms

equational_unification_bp = Blueprint("equational_unification", __name__)

@equational_unification_bp.route("/equational-unification", methods=["POST"])
def equational_unification():
    data = request.get_json()
    terms = data.get("terms", [])

    if not terms or len(terms) < 2:
        return jsonify({"error": "At least two terms required."}), 400

    try:
        result = unify_terms(terms)

        if result is None:
            return jsonify({"result": "Not unifiable"})

        intermediate_subs, unified_expr = result
        return jsonify({
            "result": "Unification successful!",
            "mgu": [{"var": v, "term": unified_expr["mgu"][v]} for v in unified_expr["mgu"]],
            "unified": unified_expr["unified"]
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500
