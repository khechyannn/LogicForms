from flask import Flask, render_template
from routes.truth_table import truth_table_bp
from routes.logical_consequence import logical_consequence_bp
from routes.snf import snf_bp
from routes.propositional_resolution import propositional_resolution_bp
from routes.unification_algorithm import unification_algorithm_bp
from routes.fol import fol_bp 
from routes.equational_unification import equational_unification_bp

app = Flask(__name__)

# Register Blueprints
app.register_blueprint(truth_table_bp)
app.register_blueprint(logical_consequence_bp)
app.register_blueprint(snf_bp)
app.register_blueprint(propositional_resolution_bp)
app.register_blueprint(unification_algorithm_bp)
app.register_blueprint(fol_bp)
app.register_blueprint(equational_unification_bp)


@app.route('/')
def home():
    return render_template('index.html') 


@app.route('/dnf')
def dnf():
    return render_template('dnf.html') 

@app.route('/cnf')
def cnf():
    return render_template('cnf.html')

@app.route('/pnf')
def pnf():
    return render_template('pnf.html')

@app.route('/universum')
def universum():
    return render_template('universum.html')

###############################################


@app.route('/logical_consequence')
def logical_consequence():
    return render_template('logical_consequence.html') 

@app.route('/snf')
def snf():
    return render_template('snf.html')

@app.route('/truth_table')
def truth_table():
    return render_template('truth_table.html')

###############################################

@app.route('/propositional_resolution')
def propositional_resolution():
    return render_template('propositional_resolution.html')


@app.route('/unification_algorithm')
def unification_algorithm():
    return render_template('unification_algorithm.html')

@app.route('/fol')
def fol():
    return render_template('fol.html') 

@app.route('/equational_unification')
def equational_unification():
    return render_template('equational_unification.html')




if __name__ == '__main__':
    app.run(debug=True)
