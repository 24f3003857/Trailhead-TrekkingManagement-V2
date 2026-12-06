from flask import Flask, jsonify, render_template
from flask_login import LoginManager

from config import Config
from models import db, User
from seed import setup_database
from routes.auth import auth_bp
from routes.admin import admin_bp
from routes.staff import staff_bp
from routes.trekker import trekker_bp

login_manager = LoginManager()


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


@login_manager.unauthorized_handler
def unauthorized():
    return jsonify(error='Login required'), 401


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    login_manager.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(staff_bp)
    app.register_blueprint(trekker_bp)

    @app.route('/')
    def index():
        return render_template('index.html')

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify(error='Forbidden'), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify(error='Not found'), 404

    with app.app_context():
        setup_database()

    return app

app = create_app()
if __name__ == '__main__':
    app.run(debug=True)
