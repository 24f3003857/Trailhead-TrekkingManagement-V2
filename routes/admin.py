from datetime import datetime

from flask import Blueprint, jsonify, request
from flask_login import login_required
from sqlalchemy import func
from werkzeug.security import generate_password_hash

from models import (db, User, StaffProfile, Trek, Booking,
                    ROLE_STAFF, ROLE_TREKKER, STATUS_ACTIVE, STATUS_BLACKLISTED,
                    TREK_STATUSES, DIFFICULTIES)
from cache import clear
from routes import role_required

admin_bp = Blueprint('admin', __name__, url_prefix='/admin')


def name_or_id(model, name_column, term):
    # Search filter
    condition = name_column.ilike(f'%{term}%')
    if term.isdigit():
        condition = condition | (model.id == int(term))
    return condition


def trek_json(trek):
    return {
        'id': trek.id, 'title': trek.title, 'region': trek.region, 'difficulty': trek.difficulty,
        'start_date': trek.start_date.isoformat(), 'end_date': trek.end_date.isoformat(),
        'duration_days': trek.duration_days, 'total_slots': trek.total_slots,
        'available_slots': trek.available_slots, 'seats_taken': trek.seats_taken,
        'status': trek.status, 'summary': trek.summary, 'photo_url': trek.photo_url,
        'guide_id': trek.guide_id, 'guide_name': trek.guide.full_name if trek.guide else None,
    }


def user_json(user):
    data = {'id': user.id, 'full_name': user.full_name, 'email': user.email,
            'phone': user.phone, 'account_status': user.account_status}
    if user.staff_profile:
        data.update(experience_years=user.staff_profile.experience_years,
                    specialisation=user.staff_profile.specialisation,
                    base_region=user.staff_profile.base_region)
    return data


def booking_json(booking):
    return {'id': booking.id, 'trekker': booking.trekker.full_name, 'trek': booking.trek.title,
            'status': booking.status, 'payment_status': booking.payment_status,
            'booked_on': booking.booked_on.isoformat()}


def active_guides():
    return User.query.filter_by(role=ROLE_STAFF, account_status=STATUS_ACTIVE).all()


@admin_bp.route('/dashboard')
@login_required
@role_required('admin')
def dashboard():
    counts = {
        'treks': Trek.query.count(),
        'trekkers': User.query.filter_by(role=ROLE_TREKKER).count(),
        'staff': len(active_guides()),
        'bookings': Booking.query.count(),
    }
    by_status = dict(db.session.query(Booking.status, func.count(Booking.id))
                     .group_by(Booking.status).all())
    popular = (db.session.query(Trek.title, func.count(Booking.id).label('n'))
               .join(Booking).group_by(Trek.id).order_by(func.count(Booking.id).desc())
               .limit(5).all())
    recent = Booking.query.order_by(Booking.booked_on.desc()).limit(6).all()

    return jsonify(counts=counts,
                   unassigned=Trek.query.filter_by(guide_id=None).count(),
                   bookings_by_status=by_status,
                   popular_treks=[{'title': t, 'bookings': n} for t, n in popular],
                   recent_bookings=[booking_json(b) for b in recent])


# treks

@admin_bp.route('/treks')
@login_required
@role_required('admin')
def treks():
    term = request.args.get('q', '').strip()
    query = Trek.query
    if term:
        query = query.filter(name_or_id(Trek, Trek.title, term) | Trek.region.ilike(f'%{term}%'))

    return jsonify(treks=[trek_json(t) for t in query.order_by(Trek.start_date.desc()).all()],
                   guides=[{'id': g.id, 'full_name': g.full_name} for g in active_guides()],
                   difficulties=DIFFICULTIES, statuses=TREK_STATUSES)


@admin_bp.route('/treks/<int:trek_id>')
@login_required
@role_required('admin')
def get_trek(trek_id):
    return jsonify(trek_json(Trek.query.get_or_404(trek_id)))


def read_dates(data):
    try:
        start = datetime.strptime(data.get('start_date', ''), '%Y-%m-%d').date()
        end = datetime.strptime(data.get('end_date', ''), '%Y-%m-%d').date()
    except ValueError:
        return None, None, 'Valid start and end dates are required.'
    if end < start:
        return None, None, 'The end date cannot fall before the start date.'
    return start, end, None


@admin_bp.route('/treks', methods=['POST'])
@login_required
@role_required('admin')
def new_trek():
    data = request.get_json(silent=True) or {}
    start, end, error = read_dates(data)
    if error:
        return jsonify(error=error), 400

    total_slots = int(data.get('total_slots') or 0)
    trek = Trek(
        title=data.get('title'), region=data.get('region'), difficulty=data.get('difficulty'),
        start_date=start, end_date=end, duration_days=(end - start).days + 1,
        total_slots=total_slots, available_slots=total_slots,
        summary=data.get('summary'), photo_url=data.get('photo_url'), status='Pending'
    )
    db.session.add(trek)
    db.session.commit()
    clear('treks:')
    return jsonify(trek_json(trek)), 201


@admin_bp.route('/treks/<int:trek_id>', methods=['PUT'])
@login_required
@role_required('admin')
def edit_trek(trek_id):
    trek = Trek.query.get_or_404(trek_id)
    data = request.get_json(silent=True) or {}
    start, end, error = read_dates(data)
    if error:
        return jsonify(error=error), 400

    new_total = int(data.get('total_slots') or 0)
    if new_total < trek.seats_taken:
        return jsonify(error=f'{trek.seats_taken} seats are already booked - total slots cannot go lower.'), 400

    trek.title = data.get('title')
    trek.region = data.get('region')
    trek.difficulty = data.get('difficulty')
    trek.start_date = start
    trek.end_date = end
    trek.duration_days = (end - start).days + 1
    trek.total_slots = new_total
    trek.available_slots = new_total - trek.seats_taken
    trek.status = data.get('status', trek.status)
    trek.summary = data.get('summary')
    trek.photo_url = data.get('photo_url')
    db.session.commit()
    clear('treks:')
    return jsonify(trek_json(trek))


@admin_bp.route('/treks/<int:trek_id>/assign', methods=['POST'])
@login_required
@role_required('admin')
def assign_guide(trek_id):
    trek = Trek.query.get_or_404(trek_id)
    guide_id = (request.get_json(silent=True) or {}).get('guide_id')

    if not guide_id:
        trek.guide_id = None
        if trek.status in ('Approved', 'Open'):
            trek.status = 'Pending'
    else:
        User.query.filter_by(id=int(guide_id), role=ROLE_STAFF).first_or_404()
        trek.guide_id = int(guide_id)
        if trek.status == 'Pending':
            trek.status = 'Approved'

    db.session.commit()
    clear('treks:')
    return jsonify(trek_json(trek))


@admin_bp.route('/treks/<int:trek_id>', methods=['DELETE'])
@login_required
@role_required('admin')
def delete_trek(trek_id):
    trek = Trek.query.get_or_404(trek_id)
    db.session.delete(trek)
    db.session.commit()
    clear('treks:')
    return jsonify(message='Trek removed.')


# staff

@admin_bp.route('/staff')
@login_required
@role_required('admin')
def staff():
    term = request.args.get('q', '').strip()
    query = User.query.filter_by(role=ROLE_STAFF)
    if term:
        query = query.filter(name_or_id(User, User.full_name, term))
    return jsonify(staff=[user_json(u) for u in query.all()])


@admin_bp.route('/staff', methods=['POST'])
@login_required
@role_required('admin')
def add_staff():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    if not email or not data.get('password') or not data.get('full_name'):
        return jsonify(error='Name, email and password are required.'), 400
    if User.query.filter_by(email=email).first():
        return jsonify(error='That email is already registered.'), 409

    guide = User(full_name=data.get('full_name'), email=email,
                 password_hash=generate_password_hash(data.get('password')),
                 phone=data.get('phone'), role=ROLE_STAFF, account_status=STATUS_ACTIVE)
    guide.staff_profile = StaffProfile(
        experience_years=int(data.get('experience_years') or 0),
        specialisation=data.get('specialisation'),
        base_region=data.get('base_region'))
    db.session.add(guide)
    db.session.commit()
    return jsonify(user_json(guide)), 201


@admin_bp.route('/staff/<int:staff_id>/status', methods=['POST'])
@login_required
@role_required('admin')
def toggle_staff(staff_id):
    guide = User.query.filter_by(id=staff_id, role=ROLE_STAFF).first_or_404()
    guide.account_status = STATUS_ACTIVE if guide.account_status == STATUS_BLACKLISTED else STATUS_BLACKLISTED
    db.session.commit()
    return jsonify(user_json(guide))


@admin_bp.route('/staff/<int:staff_id>', methods=['DELETE'])
@login_required
@role_required('admin')
def remove_staff(staff_id):
    guide = User.query.filter_by(id=staff_id, role=ROLE_STAFF).first_or_404()
    # Unassign treks
    for trek in guide.led_treks:
        trek.guide_id = None
        if trek.status in ('Approved', 'Open'):
            trek.status = 'Pending'
    db.session.delete(guide)
    db.session.commit()
    clear('treks:')
    return jsonify(message='Staff removed.')


# trekkers

@admin_bp.route('/trekkers')
@login_required
@role_required('admin')
def trekkers():
    term = request.args.get('q', '').strip()
    query = User.query.filter_by(role=ROLE_TREKKER)
    if term:
        query = query.filter(name_or_id(User, User.full_name, term))
    return jsonify(trekkers=[user_json(u) for u in query.all()])


@admin_bp.route('/trekkers/<int:user_id>/status', methods=['POST'])
@login_required
@role_required('admin')
def toggle_trekker(user_id):
    trekker = User.query.filter_by(id=user_id, role=ROLE_TREKKER).first_or_404()
    trekker.account_status = STATUS_ACTIVE if trekker.account_status == STATUS_BLACKLISTED else STATUS_BLACKLISTED
    db.session.commit()
    return jsonify(user_json(trekker))


# records

@admin_bp.route('/bookings')
@login_required
@role_required('admin')
def bookings():
    status = request.args.get('status', '')
    query = Booking.query
    if status:
        query = query.filter_by(status=status)
    return jsonify(bookings=[booking_json(b) for b in query.order_by(Booking.booked_on.desc()).all()])


@admin_bp.route('/search')
@login_required
@role_required('admin')
def search():
    term = request.args.get('q', '').strip()
    if not term:
        return jsonify(treks=[], staff=[], trekkers=[])

    people = User.query.filter(name_or_id(User, User.full_name, term)).all()
    return jsonify(treks=[trek_json(t) for t in Trek.query.filter(name_or_id(Trek, Trek.title, term) | Trek.region.ilike(f'%{term}%')).all()],
                   staff=[user_json(p) for p in people if p.role == ROLE_STAFF],
                   trekkers=[user_json(p) for p in people if p.role == ROLE_TREKKER])
