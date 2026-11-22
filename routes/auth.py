from flask import Blueprint, jsonify, request
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash

from models import db, User, ROLE_TREKKER, STATUS_ACTIVE, STATUS_BLACKLISTED

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')


def user_json(user):
    return {'id': user.id, 'name': user.full_name, 'role': user.role}


@auth_bp.route('/register', methods=['POST'])
def register():
    # Trekker signup
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    full_name = (data.get('full_name') or '').strip()

    if not email or not password or not full_name:
        return jsonify(error='Name, email and password are required.'), 400
    if User.query.filter_by(email=email).first():
        return jsonify(error='That email is already registered.'), 409

    trekker = User(
        full_name=full_name,
        email=email,
        password_hash=generate_password_hash(password),
        phone=data.get('phone'),
        role=ROLE_TREKKER,
        account_status=STATUS_ACTIVE
    )
    db.session.add(trekker)
    db.session.commit()
    return jsonify(user_json(trekker)), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password_hash, data.get('password') or ''):
        return jsonify(error='Email or password is incorrect.'), 401
    if user.account_status == STATUS_BLACKLISTED:
        return jsonify(error='This account has been deactivated. Please contact the admin.'), 403

    login_user(user)
    return jsonify(user_json(user))


@auth_bp.route('/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify(message='Logged out')


@auth_bp.route('/me')
@login_required
def me():
    return jsonify(user_json(current_user))
