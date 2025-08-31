from flask import Blueprint, render_template, request, jsonify
from utils import fol

fol_bp = Blueprint('fol_bp', __name__, template_folder='../templates')

@fol_bp.route('/fol')
def fol_index():
    return render_template('fol.html')

@fol_bp.route('/fol/resolve', methods=['POST'])
def fol_resolve():
    try:
        data = request.get_json()
        clauses = data.get('clauses', [])
        result, steps = fol.fol_resolution(clauses)
        return jsonify({
            'result': 'UNSAT (Contradiction found)' if not result else 'SAT (No contradiction)',
            'log': steps
        })
    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500
